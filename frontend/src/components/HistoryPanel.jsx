import React, { useMemo, useState } from "react";
import { Star, Pin, Trash2, Search } from "lucide-react";
import { updateHistory, deleteHistory, clearHistory } from "../lib/api";
import { toast } from "sonner";

export default function HistoryPanel({ sessionId, history, setHistory, onRecall }) {
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    const sorted = [...history].sort((a, b) => (b.pinned - a.pinned));
    if (!s) return sorted;
    return sorted.filter(
      (h) =>
        h.expression.toLowerCase().includes(s) ||
        String(h.result).toLowerCase().includes(s)
    );
  }, [history, q]);

  const toggle = async (id, patch) => {
    await updateHistory(id, patch);
    setHistory((h) => h.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  };
  const remove = async (id) => {
    await deleteHistory(id);
    setHistory((h) => h.filter((x) => x.id !== id));
  };
  const clearAll = async () => {
    await clearHistory(sessionId);
    setHistory([]);
    toast("History cleared");
  };

  return (
    <div className="hud-panel p-4 flex flex-col h-full" data-testid="history-panel">
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs uppercase tracking-[0.25em] text-cyan-300/80">Log · History</div>
        <button
          data-testid="history-clear"
          onClick={clearAll}
          className="btn-hud btn-danger px-2 py-1 text-[10px]"
        >
          CLEAR
        </button>
      </div>
      <div className="relative mb-3">
        <Search size={14} className="absolute left-2 top-2.5 text-cyan-400/70" />
        <input
          data-testid="history-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search history..."
          className="w-full bg-black/40 border border-cyan-500/30 pl-7 pr-2 py-1.5 rounded font-mono-num text-cyan-100 text-sm focus:border-cyan-400 outline-none"
        />
      </div>
      <div className="flex-1 overflow-y-auto thin-scroll space-y-1.5 pr-1">
        {filtered.length === 0 && (
          <div className="text-cyan-300/40 text-xs text-center py-8 italic">
            No entries yet.
          </div>
        )}
        {filtered.map((h) => (
          <div
            key={h.id}
            data-testid={`history-item-${h.id}`}
            className="group border border-cyan-500/15 bg-black/30 hover:border-cyan-400/50 px-2.5 py-2 rounded"
          >
            <button
              onClick={() => onRecall(h)}
              className="w-full text-left"
              title="Recall"
            >
              <div className="font-mono-num text-cyan-300/80 text-xs truncate">{h.expression}</div>
              <div className="font-mono-num text-cyan-100 text-sm truncate">= {String(h.result)}</div>
            </button>
            <div className="flex gap-1 mt-1 opacity-70 group-hover:opacity-100 transition">
              <button
                onClick={() => toggle(h.id, { favorite: !h.favorite })}
                className={`btn-hud px-1.5 py-0.5 ${h.favorite ? "btn-cyan" : ""}`}
                data-testid={`history-fav-${h.id}`}
                title="Favorite"
              >
                <Star size={12} />
              </button>
              <button
                onClick={() => toggle(h.id, { pinned: !h.pinned })}
                className={`btn-hud px-1.5 py-0.5 ${h.pinned ? "btn-purple" : ""}`}
                data-testid={`history-pin-${h.id}`}
                title="Pin"
              >
                <Pin size={12} />
              </button>
              <button
                onClick={() => remove(h.id)}
                className="btn-hud btn-danger px-1.5 py-0.5 ml-auto"
                data-testid={`history-del-${h.id}`}
                title="Delete"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
