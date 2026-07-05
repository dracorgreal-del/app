# --------------------------------------------------------------------------- #
"""JARVIS-OS Scientific Calculator — FastAPI backend.

Provides:
 - Safe math expression compute (basic + scientific) via AST-sandboxed parser
 - SymPy-powered algebra engine (solve/simplify/expand/factor/diff/integrate/limit)
 - Graphing point generator (canvas-friendly JSON)
 - Statistics + number-theory helpers
 - MongoDB-backed history & favorites
"""
# --------------------------------------------------------------------------- #
from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import math
import logging
import re
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone

import sympy as sp
import httpx
from simpleeval import SimpleEval, InvalidExpression, NameNotDefined, FunctionNotDefined

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="JARVIS-OS Calculator API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger("jarvis-calc")


# --------------------------------------------------------------------------- #
# Safe evaluator
# --------------------------------------------------------------------------- #
SAFE_NAMES: Dict[str, Any] = {
    # Trig
    "sin": math.sin, "cos": math.cos, "tan": math.tan,
    "asin": math.asin, "acos": math.acos, "atan": math.atan,
    "sinh": math.sinh, "cosh": math.cosh, "tanh": math.tanh,
    # Powers / roots
    "sqrt": math.sqrt, "cbrt": lambda x: math.copysign(abs(x) ** (1 / 3), x),
    "exp": math.exp, "pow": math.pow,
    # Logs
    "log": math.log, "log10": math.log10, "log2": math.log2, "ln": math.log,
    # Rounding
    "abs": abs, "ceil": math.ceil, "floor": math.floor, "trunc": math.trunc,
    "round": round,
    # Combinatorics
    "factorial": math.factorial, "gamma": math.gamma,
    "gcd": math.gcd, "lcm": getattr(math, "lcm", lambda a, b: abs(a * b) // math.gcd(a, b) if a and b else 0),
    # Constants
    "pi": math.pi, "e": math.e, "tau": math.tau, "inf": math.inf,
}

# Reject anything containing dunder / suspicious tokens (defense in depth).
_UNSAFE_TOKENS = re.compile(r"(__|import|open|exec|compile|globals|locals|getattr|setattr|lambda|:=|eval)")


def _build_math_parser(angle_mode: str) -> SimpleEval:
    """Return a sandboxed SimpleEval configured with math functions."""
    fns = dict(SAFE_NAMES)
    if angle_mode == "deg":
        fns.update({
            "sin": lambda x: math.sin(math.radians(x)),
            "cos": lambda x: math.cos(math.radians(x)),
            "tan": lambda x: math.tan(math.radians(x)),
            "asin": lambda x: math.degrees(math.asin(x)),
            "acos": lambda x: math.degrees(math.acos(x)),
            "atan": lambda x: math.degrees(math.atan(x)),
        })
    consts = {k: v for k, v in fns.items() if not callable(v)}
    funcs = {k: v for k, v in fns.items() if callable(v)}
    return SimpleEval(functions=funcs, names=consts)


def _validate_expr(expression: str) -> None:
    if not expression or not expression.strip():
        raise ValueError("Empty expression")
    if len(expression) > 500:
        raise ValueError("Expression too long")
    if _UNSAFE_TOKENS.search(expression):
        raise ValueError("Illegal token in expression")


def _normalize_expr(expression: str) -> str:
    expr = expression.replace("^", "**")
    expr = re.sub(r"(\d+(?:\.\d+)?)%", r"(\1/100)", expr)
    return expr


def _coerce_result(result):
    if isinstance(result, bool):
        raise ValueError("Boolean result not supported")
    if isinstance(result, (int, float)):
        if math.isnan(result) or math.isinf(result):
            raise ValueError("Result is not a finite number")
        return result
    if isinstance(result, complex):
        raise ValueError("Complex result not supported here")
    raise ValueError("Unsupported result type")


def safe_compute(expression: str, angle_mode: str = "rad") -> float:
    """Compute an arithmetic expression using an AST-sandboxed parser.

    Uses `simpleeval` (a purpose-built AST walker with a whitelist of
    functions/constants). Built-in Python execution is never invoked;
    unknown names raise before any code runs.
    """
    _validate_expr(expression)
    expr = _normalize_expr(expression)
    parser = _build_math_parser(angle_mode)
    try:
        result = parser.eval(expr)  # nosec B307 - AST-sandboxed simpleeval, not builtins
    except ZeroDivisionError:
        raise ValueError("Division by zero")
    except (NameNotDefined, FunctionNotDefined) as exc:
        raise ValueError(f"Unknown symbol: {exc}") from exc
    except (InvalidExpression, SyntaxError, TypeError, ValueError) as exc:
        raise ValueError(f"Invalid expression: {exc}") from exc
    return _coerce_result(result)


# --------------------------------------------------------------------------- #
# Pydantic Models
# --------------------------------------------------------------------------- #
class EvalIn(BaseModel):
    expression: str
    angle_mode: str = "rad"


class AlgebraIn(BaseModel):
    expression: str
    variable: str = "x"
    operation: str  # solve | simplify | expand | factor | differentiate | integrate | limit
    point: Optional[float] = None  # for limit


class GraphFn(BaseModel):
    expression: str
    color: Optional[str] = None
    label: Optional[str] = None


class GraphIn(BaseModel):
    functions: List[GraphFn]
    x_min: float = -10
    x_max: float = 10
    samples: int = 400


class StatsIn(BaseModel):
    numbers: List[float]


class BaseConvIn(BaseModel):
    value: str
    from_base: int  # 2, 8, 10, 16
    to_base: int


class NumberTheoryIn(BaseModel):
    operation: str  # is_prime | primes_up_to | gcd | lcm | fibonacci | is_perfect
    a: Optional[int] = None
    b: Optional[int] = None
    n: Optional[int] = None


class HistoryItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    kind: str  # eval | algebra | graph | stat ...
    expression: str
    result: str
    favorite: bool = False
    pinned: bool = False
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class HistoryCreate(BaseModel):
    session_id: str
    kind: str
    expression: str
    result: str


class HistoryUpdate(BaseModel):
    favorite: Optional[bool] = None
    pinned: Optional[bool] = None


# --------------------------------------------------------------------------- #
# Routes
# --------------------------------------------------------------------------- #
@api_router.get("/")
async def root():
    return {"message": "J.A.R.V.I.S. OS online", "status": "ok"}


@api_router.post("/calc/evaluate")
async def calc_evaluate(payload: EvalIn):
    try:
        value = safe_compute(payload.expression, payload.angle_mode)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    # Prefer int display when integral
    if isinstance(value, float) and value.is_integer():
        value_out: Any = int(value)
    else:
        value_out = value
    return {"expression": payload.expression, "result": value_out}


def _algebra_solve(expression: str, var) -> dict:
    if "=" in expression:
        lhs, rhs = expression.split("=", 1)
        expr = sp.sympify(lhs) - sp.sympify(rhs)
    else:
        expr = sp.sympify(expression)
    solutions = sp.solve(expr, var, dict=False)
    result = [str(s) for s in solutions] if solutions else []
    return {"operation": "solve", "result": result, "latex": sp.latex(expr) + " = 0"}


_ALG_OPS = {
    "simplify": lambda expr, var, pt: sp.simplify(expr),
    "expand": lambda expr, var, pt: sp.expand(expr),
    "factor": lambda expr, var, pt: sp.factor(expr),
    "differentiate": lambda expr, var, pt: sp.diff(expr, var),
    "integrate": lambda expr, var, pt: sp.integrate(expr, var),
    "limit": lambda expr, var, pt: sp.limit(expr, var, pt if pt is not None else 0),
}


@api_router.post("/calc/algebra")
async def calc_algebra(payload: AlgebraIn):
    try:
        var = sp.symbols(payload.variable)
        if payload.operation == "solve":
            return _algebra_solve(payload.expression, var)
        op = _ALG_OPS.get(payload.operation)
        if op is None:
            raise ValueError(f"Unknown operation: {payload.operation}")
        expr = sp.sympify(payload.expression)
        out = op(expr, var, payload.point)
        return {
            "operation": payload.operation,
            "result": str(out),
            "latex": sp.latex(out),
            "pretty": sp.pretty(out, use_unicode=True),
        }
    except HTTPException:
        raise
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=400, detail=f"Algebra error: {e}")


def _eval_series(fn: GraphFn, xs, x) -> dict:
    """Evaluate one function over the sample grid; skip non-finite points."""
    try:
        expr = sp.sympify(fn.expression.replace("^", "**"))
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=400, detail=f"Bad function '{fn.expression}': {e}")
    f = sp.lambdify(x, expr, "math")
    points = []
    for xv in xs:
        try:
            yv = f(xv)
        except Exception:  # noqa: BLE001
            continue
        if isinstance(yv, complex):
            continue
        if not isinstance(yv, (int, float)) or math.isnan(yv) or math.isinf(yv):
            continue
        points.append({"x": xv, "y": float(yv)})
    return {
        "expression": fn.expression,
        "label": fn.label or fn.expression,
        "color": fn.color,
        "points": points,
    }


@api_router.post("/calc/graph")
async def calc_graph(payload: GraphIn):
    if payload.samples < 10 or payload.samples > 2000:
        raise HTTPException(status_code=400, detail="samples must be 10..2000")
    x = sp.symbols("x")
    step = (payload.x_max - payload.x_min) / (payload.samples - 1)
    xs = [payload.x_min + i * step for i in range(payload.samples)]
    series = [_eval_series(fn, xs, x) for fn in payload.functions]
    return {"x_min": payload.x_min, "x_max": payload.x_max, "series": series}


@api_router.post("/calc/stats")
async def calc_stats(payload: StatsIn):
    import statistics as st
    nums = payload.numbers
    if not nums:
        raise HTTPException(status_code=400, detail="numbers must be non-empty")
    try:
        mode_val = st.mode(nums)
    except st.StatisticsError:
        mode_val = None
    variance = st.pvariance(nums) if len(nums) > 1 else 0
    stdev = st.pstdev(nums) if len(nums) > 1 else 0
    return {
        "count": len(nums),
        "sum": sum(nums),
        "mean": st.mean(nums),
        "median": st.median(nums),
        "mode": mode_val,
        "variance": variance,
        "stdev": stdev,
        "min": min(nums),
        "max": max(nums),
    }


_BASE_ENCODERS = {
    2: lambda n: bin(n)[2:],
    8: lambda n: oct(n)[2:],
    10: str,
    16: lambda n: hex(n)[2:].upper(),
}


@api_router.post("/calc/base")
async def calc_base(payload: BaseConvIn):
    n: int = 0
    try:
        n = int(payload.value.strip(), payload.from_base)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Invalid input for source base")
    encoder = _BASE_ENCODERS.get(payload.to_base)
    if encoder is None:
        raise HTTPException(status_code=400, detail="Unsupported base")
    return {"value": encoder(n), "decimal": n}


# --- Number-theory sub-operations (kept small & individually testable) --- #
def _nt_is_prime(n: int) -> dict:
    return {"n": n, "is_prime": bool(sp.isprime(n))}


def _nt_primes_up_to(n: int) -> dict:
    if n > 10000:
        raise HTTPException(status_code=400, detail="Limit too high (max 10000)")
    return {"primes": list(sp.primerange(2, n + 1))}


def _nt_gcd(a: int, b: int) -> dict:
    return {"gcd": math.gcd(a, b)}


def _nt_lcm(a: int, b: int) -> dict:
    val = abs(a * b) // math.gcd(a, b) if a and b else 0
    return {"lcm": val}


def _nt_fibonacci(n: int) -> dict:
    if n < 0 or n > 500:
        raise HTTPException(status_code=400, detail="n must be 0..500")
    return {"fibonacci": int(sp.fibonacci(n))}


def _nt_is_perfect(n: int) -> dict:
    if n < 1:
        return {"n": n, "is_perfect": False}
    total = sum(i for i in range(1, n) if n % i == 0)
    return {"n": n, "is_perfect": total == n}


_NT_HANDLERS = {
    "is_prime": ("n", _nt_is_prime),
    "primes_up_to": ("n", _nt_primes_up_to),
    "gcd": ("ab", _nt_gcd),
    "lcm": ("ab", _nt_lcm),
    "fibonacci": ("n", _nt_fibonacci),
    "is_perfect": ("n", _nt_is_perfect),
}


@api_router.post("/calc/number-theory")
async def calc_number_theory(payload: NumberTheoryIn):
    handler = _NT_HANDLERS.get(payload.operation)
    if handler is None:
        raise HTTPException(status_code=400, detail="Unknown operation")
    kind, fn = handler
    if kind == "n":
        return fn(int(payload.n or 0))
    return fn(int(payload.a or 0), int(payload.b or 0))


# --------- Currency (live rates via Frankfurter — ECB, no API key) ---------
_RATES_CACHE = {"ts": 0, "base": "USD", "rates": {}}

# Static USD-base fallback (approximate, used only if provider unreachable)
_FALLBACK_USD = {
    "USD": 1.0, "EUR": 0.92, "GBP": 0.78, "INR": 83.2, "JPY": 149.0,
    "AUD": 1.51, "CAD": 1.36, "CHF": 0.88, "CNY": 7.24, "SGD": 1.34,
    "HKD": 7.82, "NZD": 1.63, "SEK": 10.4, "NOK": 10.6, "DKK": 6.85,
    "KRW": 1340.0, "BRL": 4.95, "MXN": 17.1, "ZAR": 18.4, "TRY": 32.1,
    "PLN": 3.95, "CZK": 22.9, "HUF": 355.0, "IDR": 15700.0, "THB": 35.5,
    "MYR": 4.68, "PHP": 55.9, "ILS": 3.72, "AED": 3.67, "SAR": 3.75,
    "RUB": 92.0, "RON": 4.57,
}


def _rebased(rates_usd, base):
    """Return rates_usd rebased to `base` currency."""
    if base == "USD":
        return dict(rates_usd)
    if base not in rates_usd:
        return {}
    b = rates_usd[base]
    return {k: v / b for k, v in rates_usd.items()}


@api_router.get("/currency/rates")
async def currency_rates(base: str = "USD"):
    """Return latest FX rates. Cached 6h. Falls back to static rates if provider unreachable."""
    import time
    base = base.upper()
    now = time.time()
    if _RATES_CACHE["base"] == base and now - _RATES_CACHE["ts"] < 21600 and _RATES_CACHE["rates"]:
        return {"base": base, "rates": _RATES_CACHE["rates"], "cached": True, "source": "live"}
    try:
        async with httpx.AsyncClient(timeout=8, follow_redirects=True) as c:
            r = await c.get(f"https://api.frankfurter.dev/v1/latest?base={base}")
            if r.status_code != 200:
                raise RuntimeError(f"provider status {r.status_code}")
            data = r.json()
        rates = data.get("rates", {})
        rates[base] = 1.0
        _RATES_CACHE.update({"ts": now, "base": base, "rates": rates})
        return {"base": base, "rates": rates, "date": data.get("date"), "cached": False, "source": "live"}
    except Exception as e:  # noqa: BLE001
        logger.warning("Live FX unreachable (%s) — using fallback", e)
        rates = _rebased(_FALLBACK_USD, base)
        if not rates:
            raise HTTPException(status_code=400, detail=f"Unsupported base '{base}' in fallback")
        return {"base": base, "rates": rates, "cached": False, "source": "fallback"}


# --------- History ---------
@api_router.post("/history", response_model=HistoryItem)
async def history_add(item: HistoryCreate):
    obj = HistoryItem(**item.model_dump())
    doc = obj.model_dump()
    await db.calc_history.insert_one(doc)
    return obj


@api_router.get("/history/{session_id}")
async def history_get(session_id: str, limit: int = 100):
    docs = await db.calc_history.find(
        {"session_id": session_id}, {"_id": 0}
    ).sort("timestamp", -1).to_list(limit)
    return docs


@api_router.patch("/history/{item_id}")
async def history_update(item_id: str, update: HistoryUpdate):
    patch = {k: v for k, v in update.model_dump().items() if v is not None}
    if not patch:
        return {"updated": 0}
    res = await db.calc_history.update_one({"id": item_id}, {"$set": patch})
    return {"updated": res.modified_count}


@api_router.delete("/history/{item_id}")
async def history_delete(item_id: str):
    res = await db.calc_history.delete_one({"id": item_id})
    return {"deleted": res.deleted_count}


@api_router.delete("/history/session/{session_id}")
async def history_clear(session_id: str):
    res = await db.calc_history.delete_many({"session_id": session_id})
    return {"deleted": res.deleted_count}


# --------------------------------------------------------------------------- #
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
