import React, { useEffect, useState } from "react";
import { Trophy } from "lucide-react";

// Achievement definitions with predicates. `state` is a snapshot object.
const ACHIEVEMENTS = [
  { id: "first-calc", title: "First Contact", desc: "Complete your first calculation", check: (s) => s.calcCount >= 1 },
  { id: "hundred", title: "Century Solver", desc: "Complete 100 calculations", check: (s) => s.calcCount >= 100 },
  { id: "scientific", title: "Scientific Master", desc: "Use a trig function", check: (s) => s.usedTrig },
  { id: "graph", title: "Graph Explorer", desc: "Plot a function", check: (s) => s.graphCount >= 1 },
  { id: "algebra", title: "Symbolic Wizard", desc: "Use the algebra engine", check: (s) => s.algebraCount >= 1 },
  { id: "voice", title: "Voice of Command", desc: "Use voice commands", check: (s) => s.voiceCount >= 1 },
  { id: "konami", title: "Retro Hacker", desc: "Enter the Konami code", check: (s) => s.konami },
];

function confetti() {
  const colors = ["#00E5FF", "#00FFAA", "#B026FF", "#FFB800"];
  for (let i = 0; i < 60; i++) {
    const el = document.createElement("div");
    el.className = "confetti";
    el.style.left = Math.random() * 100 + "vw";
    el.style.background = colors[i % colors.length];
    el.style.transform = `rotate(${Math.random() * 360}deg)`;
    el.style.animationDelay = Math.random() * 0.4 + "s";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }
}

export default function Achievements({ state, unlocked, onUnlock }) {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    for (const a of ACHIEVEMENTS) {
      if (!unlocked.includes(a.id) && a.check(state)) {
        onUnlock(a.id);
        setToast(a);
        confetti();
        setTimeout(() => setToast(null), 3400);
        break; // one at a time
      }
    }
  }, [state, unlocked, onUnlock]);

  return (
    <>
      {toast && (
        <div
          data-testid="achievement-toast"
          className="fixed bottom-6 right-6 z-[90] hud-panel neon-border px-4 py-3 flex items-center gap-3"
          style={{ boxShadow: "0 0 25px rgba(0,255,170,0.6)" }}
        >
          <Trophy className="text-emerald-300" />
          <div>
            <div className="text-[10px] uppercase tracking-widest text-emerald-300">ACHIEVEMENT UNLOCKED</div>
            <div className="font-display text-emerald-200">{toast.title}</div>
            <div className="text-xs text-cyan-100/80">{toast.desc}</div>
          </div>
        </div>
      )}
    </>
  );
}

export const ACHIEVEMENT_LIST = ACHIEVEMENTS;
