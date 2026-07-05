import React, { useCallback, useEffect, useMemo, useState } from "react";
import "@/App.css";
import { Toaster, toast } from "sonner";
import { Settings as SettingsIcon, Volume2, VolumeX } from "lucide-react";

import BackgroundFX from "@/components/BackgroundFX";
import BootSequence from "@/components/BootSequence";
import Display from "@/components/Display";
import KeyPad from "@/components/KeyPad";
import HistoryPanel from "@/components/HistoryPanel";
import AlgebraPanel from "@/components/AlgebraPanel";
import GraphingPanel from "@/components/GraphingPanel";
import ProductivityTools from "@/components/ProductivityTools";
import SettingsDialog from "@/components/SettingsDialog";
import VoiceController from "@/components/VoiceController";
import Achievements from "@/components/Achievements";

import { evaluateExpr, pushHistory, fetchHistory } from "@/lib/api";
import { storage, ensureSessionId } from "@/lib/storage";
import { suggest, detectIssues, autoCloseParens } from "@/lib/ai";

const DEFAULT_SETTINGS = {
  accent: "cyan",
  mode: "default",
  particles: 60,
  sound: false,
  voice: true,
  showBoot: true,
  scanlines: true,
};

const TABS = [
  { key: "calc", label: "STANDARD" },
  { key: "sci", label: "SCIENTIFIC" },
  { key: "algebra", label: "ALGEBRA" },
  { key: "graph", label: "GRAPHING" },
  { key: "tools", label: "TOOLS" },
];

function beep(freq = 660, ms = 40) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.value = 0.02;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    setTimeout(() => {
      o.stop();
      ctx.close();
    }, ms);
  } catch {
    /* audio blocked */
  }
}

export default function App() {
  const [booted, setBooted] = useState(false);
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...storage.get("settings", {}) }));
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [tab, setTab] = useState("sci");
  const [angle, setAngle] = useState("rad");

  // Calculator state
  const [expression, setExpression] = useState("");
  const [result, setResult] = useState(null);
  const [ans, setAns] = useState(0);
  const [memory, setMemory] = useState(0);
  const [error, setError] = useState(false);

  // History
  const sessionId = useMemo(ensureSessionId, []);
  const [history, setHistory] = useState([]);

  // Achievements
  const [achState, setAchState] = useState(() =>
    storage.get("ach-state", { calcCount: 0, usedTrig: false, graphCount: 0, algebraCount: 0, voiceCount: 0, konami: false })
  );
  const [unlocked, setUnlocked] = useState(() => storage.get("unlocked", []));

  useEffect(() => storage.set("settings", settings), [settings]);
  useEffect(() => storage.set("ach-state", achState), [achState]);
  useEffect(() => storage.set("unlocked", unlocked), [unlocked]);

  // Boot
  useEffect(() => {
    if (!settings.showBoot) setBooted(true);
  }, [settings.showBoot]);

  // Load history
  useEffect(() => {
    fetchHistory(sessionId).then(setHistory).catch(() => {});
  }, [sessionId]);

  // ---------- Key handling ----------
  const insertToken = useCallback((tok) => {
    setExpression((e) => {
      if (tok === "^2") return e + "**2";
      if (tok === "1/") return "1/(" + e + ")";
      return e + tok;
    });
  }, []);

  const compute = useCallback(async () => {
    if (!expression.trim()) return;
    const guarded = autoCloseParens(expression);
    try {
      const r = await evaluateExpr(guarded, angle);
      setResult(r.result);
      setAns(r.result);
      setError(false);
      if (settings.sound) beep(880, 60);
      const usedTrig = /sin|cos|tan|asin|acos|atan/.test(guarded);
      setAchState((s) => ({ ...s, calcCount: s.calcCount + 1, usedTrig: s.usedTrig || usedTrig }));
      try {
        const item = await pushHistory({
          session_id: sessionId,
          kind: "eval",
          expression: guarded,
          result: String(r.result),
        });
        setHistory((h) => [item, ...h].slice(0, 200));
      } catch {
        /* history is best-effort */
      }
    } catch (e) {
      setError(true);
      if (settings.sound) beep(200, 120);
      toast.error(e?.response?.data?.detail || "Invalid expression");
      setTimeout(() => setError(false), 500);
    }
  }, [expression, angle, sessionId, settings.sound]);

  const onKey = useCallback(
    (k) => {
      if (settings.sound) beep(1100, 25);
      switch (k) {
        case "AC":
          setExpression("");
          setResult(null);
          return;
        case "DEL":
          setExpression((e) => e.slice(0, -1));
          return;
        case "=":
          compute();
          return;
        case "ANS":
          setExpression((e) => e + String(ans));
          return;
        case "MC":
          setMemory(0);
          toast("Memory cleared");
          return;
        case "MR":
          setExpression((e) => e + String(memory));
          return;
        case "MS":
          if (result != null) setMemory(Number(result));
          toast(`M = ${result ?? 0}`);
          return;
        case "M+":
          if (result != null) setMemory((m) => m + Number(result));
          return;
        case "M-":
          if (result != null) setMemory((m) => m - Number(result));
          return;
        default:
          insertToken(k);
      }
    },
    [compute, insertToken, ans, memory, result, settings.sound]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (settingsOpen) return;
      const active = document.activeElement;
      if (active && ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName)) return;
      if (e.key === "Enter" || e.key === "=") {
        e.preventDefault();
        compute();
        return;
      }
      if (e.key === "Backspace") {
        setExpression((s) => s.slice(0, -1));
        return;
      }
      if (e.key === "Escape") {
        setExpression("");
        setResult(null);
        return;
      }
      if (/^[0-9+\-*/().^%]$/.test(e.key)) {
        insertToken(e.key);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [compute, insertToken, settingsOpen]);

  // Konami code (easter egg)
  useEffect(() => {
    const seq = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let idx = 0;
    const h = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      idx = k === seq[idx] ? idx + 1 : k === seq[0] ? 1 : 0;
      if (idx === seq.length) {
        idx = 0;
        setSettings((s) => ({ ...s, mode: "matrix" }));
        setAchState((s) => ({ ...s, konami: true }));
        toast.success("KONAMI ACTIVATED — Matrix mode online.");
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  // Voice command handling
  const handleVoice = (cmd, say) => {
    setAchState((s) => ({ ...s, voiceCount: s.voiceCount + 1 }));
    if (cmd.type === "clear") {
      setExpression("");
      setResult(null);
      say && say("Cleared.");
      return;
    }
    if (cmd.type === "delete") {
      setExpression((e) => e.slice(0, -1));
      return;
    }
    if (cmd.type === "angle") {
      setAngle(cmd.value);
      say && say(`Switched to ${cmd.value === "rad" ? "radians" : "degrees"}.`);
      return;
    }
    if (cmd.type === "mode") {
      setSettings((s) => ({ ...s, mode: cmd.value }));
      say && say(`${cmd.value} mode.`);
      return;
    }
    if (cmd.type === "tab") {
      const map = { calc: "sci", graph: "graph", algebra: "algebra", history: "sci" };
      setTab(map[cmd.value] || cmd.value);
      return;
    }
    if (cmd.type === "calc") {
      setExpression(cmd.expression);
      setTimeout(async () => {
        try {
          const r = await evaluateExpr(cmd.expression, angle);
          setResult(r.result);
          setAns(r.result);
          say && say(`Result is ${r.result}`);
          setAchState((s) => ({ ...s, calcCount: s.calcCount + 1 }));
        } catch (e) {
          toast.error("Voice: invalid expression");
        }
      }, 100);
      return;
    }
    if (cmd.type === "graph") {
      setTab("graph");
      setExpression(cmd.expression);
      say && say(`Graphing ${cmd.expression}.`);
    }
  };

  const onRecall = (h) => {
    setExpression(h.expression);
    setResult(h.result);
    setTab("sci");
  };

  const suggestions = suggest(expression);
  const issues = detectIssues(expression);

  useEffect(() => {
    document.documentElement.setAttribute("data-accent", settings.accent);
    document.documentElement.setAttribute("data-mode", settings.mode);
  }, [settings.accent, settings.mode]);

  // Track graph / algebra opens for achievements
  useEffect(() => {
    if (tab === "graph") setAchState((s) => ({ ...s, graphCount: s.graphCount + 1 }));
    if (tab === "algebra") setAchState((s) => ({ ...s, algebraCount: s.algebraCount + 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  return (
    <div className="App font-ui">
      <Toaster
        position="top-center"
        theme="dark"
        toastOptions={{ style: { background: "rgba(3,8,16,0.9)", border: "1px solid rgba(0,229,255,0.4)", color: "#e0f7fa" } }}
      />

      {!booted && settings.showBoot && <BootSequence onDone={() => setBooted(true)} />}

      <BackgroundFX particleDensity={settings.particles} mode={settings.mode} />

      {/* Layout */}
      <div className="relative z-10 min-h-screen w-full flex flex-col md:flex-row gap-3 md:gap-5 p-3 md:p-6">
        {/* Main area */}
        <div className="flex-1 flex flex-col gap-3 md:gap-4 min-w-0">
          {/* Header */}
          <div className="hud-panel px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full border border-cyan-400 relative flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-cyan-300 animate-pulse" />
                <div className="absolute inset-0 rounded-full border border-cyan-400/40 animate-ping" />
              </div>
              <div>
                <div className="font-display neon-text text-lg leading-none" data-testid="app-title">J.A.R.V.I.S. OS</div>
                <div className="text-[10px] tracking-widest uppercase text-cyan-300/60">Quantum Compute Terminal</div>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  data-testid={`mode-tab-${t.key}`}
                  onClick={() => setTab(t.key)}
                  className={`btn-hud px-3 py-1.5 text-[11px] tracking-widest ${tab === t.key ? "btn-cyan neon-border" : ""}`}
                >
                  {t.label}
                </button>
              ))}
              <button
                data-testid="angle-toggle"
                onClick={() => setAngle((a) => (a === "rad" ? "deg" : "rad"))}
                className="btn-hud btn-purple px-3 py-1.5 text-[11px] tracking-widest uppercase"
              >
                {angle}
              </button>
              <VoiceController onCommand={handleVoice} speak={settings.voice} enabled={true} />
              <button
                data-testid="sound-toggle"
                onClick={() => setSettings((s) => ({ ...s, sound: !s.sound }))}
                className="btn-hud px-2 py-2"
                title="Sound"
              >
                {settings.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button
                data-testid="settings-open"
                onClick={() => setSettingsOpen(true)}
                className="btn-hud px-2 py-2"
                title="Settings"
              >
                <SettingsIcon size={16} />
              </button>
            </div>
          </div>

          {/* Body */}
          {(tab === "calc" || tab === "sci") && (
            <>
              <Display expression={expression} result={result} angleMode={angle} error={error} />
              {suggestions.length > 0 && (
                <div className="flex gap-2 flex-wrap" data-testid="ai-suggestions">
                  <span className="text-[10px] uppercase tracking-widest text-cyan-300/60">AI Suggest:</span>
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      data-testid={`suggest-${s}`}
                      onClick={() =>
                        setExpression((cur) => cur.replace(/[a-zA-Z]+$/, "") + s)
                      }
                      className="btn-hud btn-purple text-xs px-2 py-0.5"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
              {issues.length > 0 && (
                <div className="text-xs text-amber-300 font-mono-num" data-testid="ai-issues">
                  ⚠ {issues.join(" · ")}
                </div>
              )}
              <div className="flex-1 min-h-0">
                <KeyPad onKey={onKey} />
              </div>
              <div className="text-[10px] text-cyan-300/60 font-mono-num flex justify-between">
                <span>M = {memory}</span>
                <span>ANS = {String(ans)}</span>
                <span>SESSION · {sessionId.slice(0, 8)}</span>
              </div>
            </>
          )}
          {tab === "algebra" && <AlgebraPanel />}
          {tab === "graph" && <GraphingPanel />}
          {tab === "tools" && <ProductivityTools />}
        </div>

        {/* Side panel */}
        <aside className="md:w-[320px] flex-shrink-0 flex flex-col gap-3">
          <HistoryPanel
            sessionId={sessionId}
            history={history}
            setHistory={setHistory}
            onRecall={onRecall}
          />
        </aside>
      </div>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        setSettings={setSettings}
      />

      <Achievements
        state={achState}
        unlocked={unlocked}
        onUnlock={(id) => setUnlocked((u) => (u.includes(id) ? u : [...u, id]))}
      />
    </div>
  );
}
