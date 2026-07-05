import React, { useEffect, useRef, useState } from "react";
import { algebra } from "../lib/api";
import { toast } from "sonner";
import katex from "katex";
import "katex/dist/katex.min.css";

const OPS = [
  { key: "solve", label: "SOLVE" },
  { key: "simplify", label: "SIMPLIFY" },
  { key: "expand", label: "EXPAND" },
  { key: "factor", label: "FACTOR" },
  { key: "differentiate", label: "d/dx" },
  { key: "integrate", label: "∫ dx" },
  { key: "limit", label: "LIMIT" },
];

export default function AlgebraPanel() {
  const [expression, setExpression] = useState("x**2 - 4");
  const [variable, setVariable] = useState("x");
  const [op, setOp] = useState("factor");
  const [point, setPoint] = useState("0");
  const [out, setOut] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const res = await algebra({
        expression,
        variable,
        operation: op,
        point: op === "limit" ? Number(point) : null,
      });
      setOut(res);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Algebra failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="hud-panel p-5 space-y-4" data-testid="algebra-panel">
      <div className="text-xs uppercase tracking-[0.25em] text-cyan-300/80">
        Algebra Engine · SymPy Core
      </div>
      <div className="flex gap-2 flex-wrap">
        {OPS.map((o) => (
          <button
            key={o.key}
            data-testid={`algebra-op-${o.key}`}
            onClick={() => setOp(o.key)}
            className={`btn-hud px-3 py-1.5 text-xs ${op === o.key ? "btn-cyan neon-border" : ""}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          data-testid="algebra-expression"
          value={expression}
          onChange={(e) => setExpression(e.target.value)}
          placeholder="e.g. x**2 - 4  or  2x + 3 = 7"
          className="md:col-span-2 bg-black/40 border border-cyan-500/30 px-3 py-2 rounded font-mono-num text-cyan-100 focus:border-cyan-400 outline-none"
        />
        <input
          data-testid="algebra-variable"
          value={variable}
          onChange={(e) => setVariable(e.target.value)}
          placeholder="var"
          className="bg-black/40 border border-cyan-500/30 px-3 py-2 rounded font-mono-num text-cyan-100 focus:border-cyan-400 outline-none"
        />
        {op === "limit" ? (
          <input
            data-testid="algebra-point"
            value={point}
            onChange={(e) => setPoint(e.target.value)}
            placeholder="approach"
            className="bg-black/40 border border-cyan-500/30 px-3 py-2 rounded font-mono-num text-cyan-100 focus:border-cyan-400 outline-none"
          />
        ) : (
          <button
            data-testid="algebra-run"
            onClick={run}
            disabled={busy}
            className="btn-hud btn-cyan neon-border py-2"
          >
            {busy ? "COMPUTING..." : "EXECUTE"}
          </button>
        )}
      </div>
      {op === "limit" && (
        <button data-testid="algebra-run" onClick={run} disabled={busy} className="btn-hud btn-cyan neon-border py-2">
          {busy ? "COMPUTING..." : "EXECUTE"}
        </button>
      )}

      {out && (
        <div className="border-t border-cyan-500/20 pt-4 space-y-2" data-testid="algebra-output">
          <div className="text-[10px] uppercase tracking-[0.25em] text-cyan-300/60">
            OUTPUT · {out.operation}
          </div>
          <pre className="font-mono-num text-cyan-100 text-lg whitespace-pre-wrap break-words">
            {Array.isArray(out.result) ? out.result.join(",  ") : out.result}
          </pre>
          {out.latex && <KatexBlock latex={out.latex} />}
        </div>
      )}
    </div>
  );
}

function KatexBlock({ latex }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    try {
      katex.render(latex, ref.current, {
        displayMode: true,
        throwOnError: false,
        output: "html",
      });
    } catch {
      /* ignore */
    }
  }, [latex]);
  return (
    <div
      data-testid="algebra-latex"
      ref={ref}
      className="text-cyan-200 text-2xl overflow-x-auto py-2"
      style={{ filter: "drop-shadow(0 0 6px rgba(0,229,255,0.35))" }}
    />
  );
}
