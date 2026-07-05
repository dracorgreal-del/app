import React, { useEffect, useRef, useState } from "react";
import { graph } from "../lib/api";
import { toast } from "sonner";
import { X, Plus } from "lucide-react";

const COLORS = ["#00E5FF", "#00FFAA", "#B026FF", "#FFB800", "#FF3C7E"];

// Interactive canvas graph with pan / zoom / reset.
export default function GraphingPanel() {
  const [fns, setFns] = useState([{ expression: "x**2", color: COLORS[0] }]);
  const [series, setSeries] = useState([]);
  const [viewport, setViewport] = useState({ xMin: -10, xMax: 10, yMin: -10, yMax: 10 });
  const canvasRef = useRef(null);
  const drag = useRef(null);

  const fetchGraph = async (v = viewport) => {
    try {
      const res = await graph({
        functions: fns.map((f, i) => ({
          expression: f.expression,
          color: f.color || COLORS[i % COLORS.length],
        })),
        x_min: v.xMin,
        x_max: v.xMax,
        samples: 500,
      });
      setSeries(res.series);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Graph failed");
    }
  };

  // Draw
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const { xMin, xMax, yMin, yMax } = viewport;
    const toX = (x) => ((x - xMin) / (xMax - xMin)) * w;
    const toY = (y) => h - ((y - yMin) / (yMax - yMin)) * h;

    // Grid
    ctx.strokeStyle = "rgba(0,229,255,0.08)";
    ctx.lineWidth = 1;
    for (let i = Math.ceil(xMin); i <= xMax; i++) {
      ctx.beginPath();
      ctx.moveTo(toX(i), 0);
      ctx.lineTo(toX(i), h);
      ctx.stroke();
    }
    for (let i = Math.ceil(yMin); i <= yMax; i++) {
      ctx.beginPath();
      ctx.moveTo(0, toY(i));
      ctx.lineTo(w, toY(i));
      ctx.stroke();
    }
    // Axes
    ctx.strokeStyle = "rgba(0,229,255,0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, toY(0));
    ctx.lineTo(w, toY(0));
    ctx.moveTo(toX(0), 0);
    ctx.lineTo(toX(0), h);
    ctx.stroke();

    // Series
    series.forEach((s, idx) => {
      const color = s.color || COLORS[idx % COLORS.length];
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      s.points.forEach((p) => {
        const x = toX(p.x);
        const y = toY(p.y);
        if (y < -1000 || y > h + 1000) {
          started = false;
          return;
        }
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.shadowBlur = 0;
    });
  }, [series, viewport]);

  useEffect(() => {
    fetchGraph();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pan
  const onDown = (e) => {
    drag.current = { x: e.clientX, y: e.clientY, v: viewport };
  };
  const onMove = (e) => {
    if (!drag.current) return;
    const c = canvasRef.current;
    const w = c.clientWidth;
    const h = c.clientHeight;
    const dx = ((e.clientX - drag.current.x) / w) * (drag.current.v.xMax - drag.current.v.xMin);
    const dy = ((e.clientY - drag.current.y) / h) * (drag.current.v.yMax - drag.current.v.yMin);
    setViewport({
      xMin: drag.current.v.xMin - dx,
      xMax: drag.current.v.xMax - dx,
      yMin: drag.current.v.yMin + dy,
      yMax: drag.current.v.yMax + dy,
    });
  };
  const onUp = () => {
    if (drag.current) {
      drag.current = null;
      fetchGraph();
    }
  };
  const onWheel = (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.1 : 0.9;
    const cx = (viewport.xMin + viewport.xMax) / 2;
    const cy = (viewport.yMin + viewport.yMax) / 2;
    const w = (viewport.xMax - viewport.xMin) * factor;
    const h = (viewport.yMax - viewport.yMin) * factor;
    const v = { xMin: cx - w / 2, xMax: cx + w / 2, yMin: cy - h / 2, yMax: cy + h / 2 };
    setViewport(v);
    fetchGraph(v);
  };
  const reset = () => {
    const v = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
    setViewport(v);
    fetchGraph(v);
  };

  const exportPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    const url = c.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `jarvis-graph-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success("Graph exported");
  };

  return (
    <div className="hud-panel p-4 md:p-5 space-y-3" data-testid="graph-panel">
      <div className="flex items-center justify-between">
        <div className="text-xs uppercase tracking-[0.25em] text-cyan-300/80">Graphing Console</div>
        <div className="flex gap-2">
          <button onClick={exportPng} data-testid="graph-export" className="btn-hud btn-green px-3 py-1 text-xs">
            EXPORT PNG
          </button>
          <button onClick={reset} data-testid="graph-reset" className="btn-hud btn-purple px-3 py-1 text-xs">
            RESET
          </button>
          <button onClick={() => fetchGraph()} data-testid="graph-plot" className="btn-hud btn-cyan px-3 py-1 text-xs">
            PLOT
          </button>
        </div>
      </div>
      <div className="space-y-2">
        {fns.map((f, i) => (
          <div key={i} className="flex gap-2 items-center">
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: f.color, boxShadow: `0 0 10px ${f.color}` }}
            />
            <span className="font-mono-num text-cyan-300 text-sm">y =</span>
            <input
              data-testid={`graph-fn-${i}`}
              value={f.expression}
              onChange={(e) => {
                const next = [...fns];
                next[i].expression = e.target.value;
                setFns(next);
              }}
              className="flex-1 bg-black/40 border border-cyan-500/30 px-2 py-1 rounded font-mono-num text-cyan-100 text-sm focus:border-cyan-400 outline-none"
            />
            {fns.length > 1 && (
              <button
                onClick={() => setFns(fns.filter((_, k) => k !== i))}
                className="btn-hud btn-danger px-2 py-1"
                data-testid={`graph-remove-${i}`}
              >
                <X size={14} />
              </button>
            )}
          </div>
        ))}
        {fns.length < 5 && (
          <button
            data-testid="graph-add"
            onClick={() => setFns([...fns, { expression: "sin(x)", color: COLORS[fns.length % COLORS.length] }])}
            className="btn-hud btn-green px-3 py-1 text-xs inline-flex items-center gap-1"
          >
            <Plus size={12} /> ADD FUNCTION
          </button>
        )}
      </div>
      <canvas
        ref={canvasRef}
        data-testid="graph-canvas"
        onMouseDown={onDown}
        onMouseMove={onMove}
        onMouseUp={onUp}
        onMouseLeave={onUp}
        onWheel={onWheel}
        className="w-full h-[320px] bg-black/60 border border-cyan-500/20 rounded cursor-move"
      />
      <div className="text-[10px] font-mono-num text-cyan-300/50 flex justify-between">
        <span>x:[{viewport.xMin.toFixed(1)}, {viewport.xMax.toFixed(1)}]</span>
        <span>y:[{viewport.yMin.toFixed(1)}, {viewport.yMax.toFixed(1)}]</span>
        <span>Drag to pan · Wheel to zoom</span>
      </div>
    </div>
  );
}
