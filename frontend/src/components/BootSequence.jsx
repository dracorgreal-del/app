import React, { useEffect, useState } from "react";

// Fake OS boot sequence — animated line-by-line typewriter feel.
const LINES = [
  "> INITIALIZING J.A.R.V.I.S. OS v7.4.2 ...",
  "> LOADING KERNEL MODULES ..................... OK",
  "> MOUNTING /dev/quantum-core ................. OK",
  "> ESTABLISHING NEURAL LINK ................... OK",
  "> CALIBRATING PARTICLE FIELD ................. OK",
  "> ENGAGING HOLOGRAPHIC HUD ................... OK",
  "> WELCOME, SIR. ALL SYSTEMS NOMINAL.",
];

export default function BootSequence({ onDone }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (i >= LINES.length) {
      const t = setTimeout(onDone, 550);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setI(i + 1), 220);
    return () => clearTimeout(t);
  }, [i, onDone]);

  return (
    <div
      data-testid="boot-sequence"
      className="fixed inset-0 z-[70] bg-black flex items-center justify-center"
    >
      <div className="max-w-xl w-full px-6 font-mono-num text-cyan-300 text-sm space-y-1">
        <div className="font-display text-3xl neon-text mb-6" data-testid="boot-title">
          J.A.R.V.I.S. OS
        </div>
        {LINES.slice(0, i).map((l, k) => (
          <div key={k} className="boot-line" style={{ animationDelay: `${k * 40}ms` }}>
            {l}
          </div>
        ))}
        <div className="mt-4 w-full h-[2px] bg-cyan-500/20 overflow-hidden">
          <div
            className="h-full bg-cyan-400 transition-all duration-300"
            style={{ width: `${(i / LINES.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
