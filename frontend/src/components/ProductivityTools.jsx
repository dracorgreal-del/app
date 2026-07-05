import React, { useEffect, useMemo, useState } from "react";
import { stats, baseConvert, numberTheory, fetchRates } from "../lib/api";
import { toast } from "sonner";

// Multi-tool drawer: unit, currency (offline fixed rates), BMI, EMI, loan, interest,
// %, GST, date-diff, stopwatch, timer, world-clock, stats, base-convert, number theory.

const TOOLS = [
  { key: "unit", label: "UNIT" },
  { key: "bmi", label: "BMI" },
  { key: "emi", label: "EMI / LOAN" },
  { key: "interest", label: "INTEREST" },
  { key: "percent", label: "% / GST / DISCOUNT" },
  { key: "date", label: "DATE DIFF" },
  { key: "stopwatch", label: "STOPWATCH" },
  { key: "timer", label: "TIMER" },
  { key: "clock", label: "WORLD CLOCK" },
  { key: "stats", label: "STATISTICS" },
  { key: "base", label: "BASE CONV" },
  { key: "num", label: "NUMBER THEORY" },
  { key: "currency", label: "CURRENCY" },
];

export default function ProductivityTools() {
  const [tab, setTab] = useState("unit");
  return (
    <div className="hud-panel p-5 space-y-4" data-testid="prod-tools">
      <div className="text-xs uppercase tracking-[0.25em] text-cyan-300/80">
        Sub-System · Productivity Modules
      </div>
      <div className="flex gap-1.5 flex-wrap">
        {TOOLS.map((t) => (
          <button
            key={t.key}
            data-testid={`tool-tab-${t.key}`}
            onClick={() => setTab(t.key)}
            className={`btn-hud px-2.5 py-1 text-[10px] ${tab === t.key ? "btn-cyan neon-border" : ""}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="border-t border-cyan-500/15 pt-4">
        {tab === "unit" && <UnitConverter />}
        {tab === "bmi" && <BMICalc />}
        {tab === "emi" && <EMICalc />}
        {tab === "interest" && <InterestCalc />}
        {tab === "percent" && <PercentCalc />}
        {tab === "date" && <DateDiff />}
        {tab === "stopwatch" && <Stopwatch />}
        {tab === "timer" && <Timer />}
        {tab === "clock" && <WorldClock />}
        {tab === "stats" && <StatsTool />}
        {tab === "base" && <BaseTool />}
        {tab === "num" && <NumberTool />}
        {tab === "currency" && <CurrencyTool />}
      </div>
    </div>
  );
}

const Input = (p) => (
  <input
    {...p}
    className={`bg-black/40 border border-cyan-500/30 px-3 py-2 rounded font-mono-num text-cyan-100 focus:border-cyan-400 outline-none ${p.className || ""}`}
  />
);

const Result = ({ label, value, testid }) => (
  <div className="flex justify-between items-center border-t border-cyan-500/15 pt-3 mt-3">
    <span className="text-xs uppercase tracking-widest text-cyan-300/70">{label}</span>
    <span data-testid={testid} className="font-mono-num text-2xl neon-text">
      {value}
    </span>
  </div>
);

/* --------- Unit Converter --------- */
const UNIT_GROUPS = {
  length: {
    m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254,
  },
  mass: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.4535924, oz: 0.02834952 },
  temperature: {}, // handled specially
  time: { s: 1, min: 60, hr: 3600, day: 86400 },
  area: { m2: 1, km2: 1e6, ft2: 0.092903, acre: 4046.86 },
  volume: { L: 1, mL: 0.001, m3: 1000, gal: 3.78541 },
};
function convertUnit(group, from, to, v) {
  if (group === "temperature") {
    let k = v;
    if (from === "C") k = v + 273.15;
    if (from === "F") k = ((v - 32) * 5) / 9 + 273.15;
    if (to === "C") return k - 273.15;
    if (to === "F") return ((k - 273.15) * 9) / 5 + 32;
    return k;
  }
  return (v * UNIT_GROUPS[group][from]) / UNIT_GROUPS[group][to];
}

function UnitConverter() {
  const [group, setGroup] = useState("length");
  const units =
    group === "temperature" ? ["C", "F", "K"] : Object.keys(UNIT_GROUPS[group] || {});
  const [from, setFrom] = useState(units[0]);
  const [to, setTo] = useState(units[1] || units[0]);
  const [v, setV] = useState("1");
  useEffect(() => {
    const u = group === "temperature" ? ["C", "F", "K"] : Object.keys(UNIT_GROUPS[group]);
    setFrom(u[0]);
    setTo(u[1] || u[0]);
  }, [group]);
  const out = useMemo(() => {
    const num = Number(v);
    if (Number.isNaN(num)) return "—";
    const r = convertUnit(group, from, to, num);
    return Number.isFinite(r) ? r.toFixed(6).replace(/\.?0+$/, "") : "—";
  }, [group, from, to, v]);
  const showUnits = group === "temperature" ? ["C", "F", "K"] : Object.keys(UNIT_GROUPS[group]);
  return (
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap">
        {Object.keys(UNIT_GROUPS).map((g) => (
          <button
            key={g}
            onClick={() => setGroup(g)}
            data-testid={`unit-group-${g}`}
            className={`btn-hud px-2 py-1 text-[10px] uppercase ${group === g ? "btn-purple" : ""}`}
          >
            {g}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Input data-testid="unit-value" value={v} onChange={(e) => setV(e.target.value)} />
        <select data-testid="unit-from" value={from} onChange={(e) => setFrom(e.target.value)} className="bg-black/40 border border-cyan-500/30 rounded px-2 py-2 text-cyan-100 font-mono-num">
          {showUnits.map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
        <select data-testid="unit-to" value={to} onChange={(e) => setTo(e.target.value)} className="bg-black/40 border border-cyan-500/30 rounded px-2 py-2 text-cyan-100 font-mono-num">
          {showUnits.map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
      </div>
      <Result label="Result" value={out} testid="unit-result" />
    </div>
  );
}

function BMICalc() {
  const [wt, setWt] = useState("70");
  const [ht, setHt] = useState("175");
  const bmi = useMemo(() => {
    const w = Number(wt);
    const h = Number(ht) / 100;
    if (!w || !h) return null;
    return w / (h * h);
  }, [wt, ht]);
  const cat = bmi ? (bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese") : "";
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-cyan-300/70">Weight (kg)<Input data-testid="bmi-weight" value={wt} onChange={(e) => setWt(e.target.value)} /></label>
        <label className="text-xs text-cyan-300/70">Height (cm)<Input data-testid="bmi-height" value={ht} onChange={(e) => setHt(e.target.value)} /></label>
      </div>
      <Result label={`BMI · ${cat}`} value={bmi ? bmi.toFixed(2) : "—"} testid="bmi-result" />
    </div>
  );
}

function EMICalc() {
  const [P, setP] = useState("500000");
  const [R, setR] = useState("8.5");
  const [N, setN] = useState("60");
  const emi = useMemo(() => {
    const p = Number(P);
    const r = Number(R) / 12 / 100;
    const n = Number(N);
    if (!p || !r || !n) return null;
    return (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  }, [P, R, N]);
  const total = emi ? emi * Number(N) : null;
  const interest = total ? total - Number(P) : null;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <label className="text-xs text-cyan-300/70">Principal<Input data-testid="emi-principal" value={P} onChange={(e) => setP(e.target.value)} /></label>
        <label className="text-xs text-cyan-300/70">Rate % (annual)<Input data-testid="emi-rate" value={R} onChange={(e) => setR(e.target.value)} /></label>
        <label className="text-xs text-cyan-300/70">Months<Input data-testid="emi-months" value={N} onChange={(e) => setN(e.target.value)} /></label>
      </div>
      <Result label="Monthly EMI" value={emi ? emi.toFixed(2) : "—"} testid="emi-result" />
      <Result label="Total Interest" value={interest ? interest.toFixed(2) : "—"} testid="emi-interest" />
      <Result label="Total Payment" value={total ? total.toFixed(2) : "—"} testid="emi-total" />
    </div>
  );
}

function InterestCalc() {
  const [type, setType] = useState("simple");
  const [P, setP] = useState("10000");
  const [R, setR] = useState("6");
  const [T, setT] = useState("5");
  const val = useMemo(() => {
    const p = Number(P), r = Number(R) / 100, t = Number(T);
    if (type === "simple") return { i: p * r * t, a: p + p * r * t };
    const a = p * Math.pow(1 + r, t);
    return { i: a - p, a };
  }, [type, P, R, T]);
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {["simple", "compound"].map((t) => (
          <button key={t} onClick={() => setType(t)} data-testid={`interest-type-${t}`}
            className={`btn-hud px-2 py-1 text-[10px] ${type === t ? "btn-cyan" : ""}`}>
            {t.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <label className="text-xs text-cyan-300/70">Principal<Input data-testid="int-p" value={P} onChange={(e) => setP(e.target.value)} /></label>
        <label className="text-xs text-cyan-300/70">Rate %<Input data-testid="int-r" value={R} onChange={(e) => setR(e.target.value)} /></label>
        <label className="text-xs text-cyan-300/70">Years<Input data-testid="int-t" value={T} onChange={(e) => setT(e.target.value)} /></label>
      </div>
      <Result label="Interest" value={val.i.toFixed(2)} testid="int-i" />
      <Result label="Total" value={val.a.toFixed(2)} testid="int-a" />
    </div>
  );
}

function PercentCalc() {
  const [x, setX] = useState("200");
  const [p, setP] = useState("15");
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-cyan-300/70">Amount<Input data-testid="pct-x" value={x} onChange={(e) => setX(e.target.value)} /></label>
        <label className="text-xs text-cyan-300/70">Percent<Input data-testid="pct-p" value={p} onChange={(e) => setP(e.target.value)} /></label>
      </div>
      <Result label={`${p}% of ${x}`} value={(Number(x) * Number(p) / 100).toFixed(2)} testid="pct-of" />
      <Result label={`After +${p}% (GST)`} value={(Number(x) * (1 + Number(p) / 100)).toFixed(2)} testid="pct-gst" />
      <Result label={`After -${p}% (Discount)`} value={(Number(x) * (1 - Number(p) / 100)).toFixed(2)} testid="pct-disc" />
    </div>
  );
}

function DateDiff() {
  const [a, setA] = useState(new Date().toISOString().slice(0, 10));
  const [b, setB] = useState(new Date().toISOString().slice(0, 10));
  const diffDays = Math.round((new Date(b) - new Date(a)) / 86400000);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-cyan-300/70">From<Input data-testid="date-a" type="date" value={a} onChange={(e) => setA(e.target.value)} /></label>
        <label className="text-xs text-cyan-300/70">To<Input data-testid="date-b" type="date" value={b} onChange={(e) => setB(e.target.value)} /></label>
      </div>
      <Result label="Days" value={String(diffDays)} testid="date-diff" />
      <Result label="Weeks" value={(diffDays / 7).toFixed(2)} testid="date-weeks" />
      <Result label="Years" value={(diffDays / 365.25).toFixed(3)} testid="date-years" />
    </div>
  );
}

function Stopwatch() {
  const [ms, setMs] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const start = Date.now() - ms;
    const id = setInterval(() => setMs(Date.now() - start), 33);
    return () => clearInterval(id);
  }, [running]); // eslint-disable-line
  const fmt = (m) => {
    const s = Math.floor(m / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}.${String(Math.floor((m % 1000) / 10)).padStart(2, "0")}`;
  };
  return (
    <div className="space-y-3">
      <div className="font-mono-num neon-text text-5xl text-center" data-testid="stopwatch-display">{fmt(ms)}</div>
      <div className="flex gap-2 justify-center">
        <button data-testid="stopwatch-toggle" onClick={() => setRunning(!running)} className={`btn-hud ${running ? "btn-danger" : "btn-green"} px-4 py-2`}>{running ? "STOP" : "START"}</button>
        <button data-testid="stopwatch-reset" onClick={() => { setRunning(false); setMs(0); }} className="btn-hud btn-purple px-4 py-2">RESET</button>
      </div>
    </div>
  );
}

function Timer() {
  const [target, setTarget] = useState(60);
  const [left, setLeft] = useState(60);
  const [running, setRunning] = useState(false);
  useEffect(() => setLeft(target), [target]);
  useEffect(() => {
    if (!running) return;
    if (left <= 0) { setRunning(false); toast.success("Timer done"); return; }
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, [running, left]);
  const m = Math.floor(left / 60), s = left % 60;
  return (
    <div className="space-y-3">
      <div className="flex gap-2 justify-center items-center">
        <Input data-testid="timer-input" type="number" value={target} onChange={(e) => setTarget(Number(e.target.value))} className="w-24 text-center" />
        <span className="text-xs text-cyan-300/70">seconds</span>
      </div>
      <div className="font-mono-num neon-text text-5xl text-center" data-testid="timer-display">{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}</div>
      <div className="flex gap-2 justify-center">
        <button data-testid="timer-toggle" onClick={() => setRunning(!running)} className={`btn-hud ${running ? "btn-danger" : "btn-green"} px-4 py-2`}>{running ? "PAUSE" : "START"}</button>
        <button data-testid="timer-reset" onClick={() => { setRunning(false); setLeft(target); }} className="btn-hud btn-purple px-4 py-2">RESET</button>
      </div>
    </div>
  );
}

function WorldClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const zones = ["UTC", "America/New_York", "Europe/London", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney"];
  return (
    <div className="grid grid-cols-2 gap-2" data-testid="world-clock">
      {zones.map((z) => (
        <div key={z} className="border border-cyan-500/20 bg-black/30 rounded px-3 py-2">
          <div className="text-[10px] uppercase tracking-widest text-cyan-300/70">{z}</div>
          <div className="font-mono-num text-cyan-100 text-lg">
            {new Intl.DateTimeFormat("en-GB", { timeZone: z, hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(now)}
          </div>
        </div>
      ))}
    </div>
  );
}

function StatsTool() {
  const [nums, setNums] = useState("1, 2, 3, 4, 5, 6");
  const [out, setOut] = useState(null);
  const run = async () => {
    try {
      const arr = nums.split(",").map((s) => Number(s.trim())).filter((n) => !Number.isNaN(n));
      const r = await stats(arr);
      setOut(r);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Stats failed");
    }
  };
  return (
    <div className="space-y-3">
      <Input data-testid="stats-input" value={nums} onChange={(e) => setNums(e.target.value)} placeholder="Comma separated numbers" />
      <button data-testid="stats-run" onClick={run} className="btn-hud btn-cyan px-3 py-1.5">COMPUTE</button>
      {out && (
        <div className="grid grid-cols-2 gap-2 font-mono-num text-sm text-cyan-100" data-testid="stats-out">
          {Object.entries(out).map(([k, v]) => (
            <div key={k} className="border-t border-cyan-500/10 pt-1 flex justify-between">
              <span className="text-cyan-300/70">{k}</span><span>{String(v)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BaseTool() {
  const [value, setValue] = useState("255");
  const [from, setFrom] = useState(10);
  const [out, setOut] = useState(null);
  const run = async () => {
    try {
      const results = {};
      for (const b of [2, 8, 10, 16]) results[b] = (await baseConvert(value, from, b)).value;
      setOut(results);
    } catch (e) { toast.error(e?.response?.data?.detail || "Convert failed"); }
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Input data-testid="base-value" value={value} onChange={(e) => setValue(e.target.value)} />
        <select data-testid="base-from" value={from} onChange={(e) => setFrom(Number(e.target.value))} className="bg-black/40 border border-cyan-500/30 rounded px-2 text-cyan-100 font-mono-num">
          {[2, 8, 10, 16].map((b) => <option key={b} value={b}>Base {b}</option>)}
        </select>
      </div>
      <button data-testid="base-run" onClick={run} className="btn-hud btn-cyan px-3 py-1.5">CONVERT</button>
      {out && (
        <div className="grid grid-cols-2 gap-2 font-mono-num text-sm text-cyan-100" data-testid="base-out">
          {Object.entries(out).map(([k, v]) => (
            <div key={k} className="border-t border-cyan-500/10 pt-1 flex justify-between">
              <span className="text-cyan-300/70">Base {k}</span><span>{v}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NumberTool() {
  const [op, setOp] = useState("is_prime");
  const [n, setN] = useState("29");
  const [a, setA] = useState("12");
  const [b, setB] = useState("18");
  const [out, setOut] = useState(null);
  const run = async () => {
    try {
      const payload = { operation: op };
      if (["is_prime", "primes_up_to", "fibonacci", "is_perfect"].includes(op)) payload.n = Number(n);
      if (["gcd", "lcm"].includes(op)) { payload.a = Number(a); payload.b = Number(b); }
      const r = await numberTheory(payload);
      setOut(r);
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); }
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {["is_prime", "primes_up_to", "gcd", "lcm", "fibonacci", "is_perfect"].map((o) => (
          <button key={o} data-testid={`num-op-${o}`} onClick={() => setOp(o)}
            className={`btn-hud px-2 py-1 text-[10px] uppercase ${op === o ? "btn-purple" : ""}`}>{o.replace("_", " ")}</button>
        ))}
      </div>
      {["gcd", "lcm"].includes(op) ? (
        <div className="grid grid-cols-2 gap-2">
          <Input data-testid="num-a" value={a} onChange={(e) => setA(e.target.value)} />
          <Input data-testid="num-b" value={b} onChange={(e) => setB(e.target.value)} />
        </div>
      ) : (
        <Input data-testid="num-n" value={n} onChange={(e) => setN(e.target.value)} />
      )}
      <button data-testid="num-run" onClick={run} className="btn-hud btn-cyan px-3 py-1.5">COMPUTE</button>
      {out && (
        <div className="font-mono-num text-cyan-100 text-sm break-all" data-testid="num-out">
          {JSON.stringify(out)}
        </div>
      )}
    </div>
  );
}

// Live currency rates via backend proxy (Frankfurter / ECB — no key)
function CurrencyTool() {
  const [amt, setAmt] = useState("100");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("INR");
  const [rates, setRates] = useState(null);
  const [status, setStatus] = useState("Loading rates...");

  useEffect(() => {
    fetchRates(from)
      .then((data) => {
        setRates(data.rates);
        if (data.source === "fallback") setStatus("Offline fallback rates");
        else if (data.cached) setStatus("Cached rates");
        else setStatus(`Live · ${data.date || "today"}`);
      })
      .catch(() => setStatus("Offline fallback"));
  }, [from]);

  const currencies = rates ? Object.keys(rates).sort() : ["USD", "EUR", "GBP", "INR", "JPY"];
  const out =
    rates && rates[to] != null && rates[from] != null
      ? ((Number(amt) / rates[from]) * rates[to]).toFixed(4)
      : "—";

  return (
    <div className="space-y-3">
      <div className="text-[10px] text-cyan-300/60 italic" data-testid="cur-status">{status}</div>
      <div className="grid grid-cols-3 gap-2">
        <Input data-testid="cur-amt" value={amt} onChange={(e) => setAmt(e.target.value)} />
        <select data-testid="cur-from" value={from} onChange={(e) => setFrom(e.target.value)} className="bg-black/40 border border-cyan-500/30 rounded px-2 text-cyan-100 font-mono-num">
          {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select data-testid="cur-to" value={to} onChange={(e) => setTo(e.target.value)} className="bg-black/40 border border-cyan-500/30 rounded px-2 text-cyan-100 font-mono-num">
          {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <Result label={`${amt} ${from} =`} value={`${out} ${to}`} testid="cur-out" />
    </div>
  );
}
