import React from "react";
import { X } from "lucide-react";

const ACCENTS = [
  { key: "cyan", color: "#00E5FF" },
  { key: "green", color: "#00FFAA" },
  { key: "purple", color: "#B026FF" },
  { key: "amber", color: "#FFB800" },
];

const MODES = ["default", "matrix", "retro", "galaxy", "neon"];

export default function SettingsDialog({ open, onClose, settings, setSettings }) {
  if (!open) return null;
  const update = (patch) => setSettings((s) => ({ ...s, ...patch }));
  return (
    <div className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose} data-testid="settings-dialog">
      <div className="hud-panel max-w-lg w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center">
          <div className="font-display text-xl neon-text">SYSTEM SETTINGS</div>
          <button onClick={onClose} data-testid="settings-close" className="btn-hud px-2 py-1"><X size={16} /></button>
        </div>

        <div className="space-y-1">
          <div className="text-xs uppercase tracking-widest text-cyan-300/70">Accent Color</div>
          <div className="flex gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.key}
                data-testid={`accent-${a.key}`}
                onClick={() => update({ accent: a.key })}
                className={`w-10 h-10 rounded-full border-2 ${settings.accent === a.key ? "neon-border" : "border-white/10"}`}
                style={{ backgroundColor: a.color, boxShadow: `0 0 12px ${a.color}` }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-xs uppercase tracking-widest text-cyan-300/70">Visual Mode</div>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m}
                data-testid={`mode-${m}`}
                onClick={() => update({ mode: m })}
                className={`btn-hud px-3 py-1.5 text-xs uppercase ${settings.mode === m ? "btn-cyan neon-border" : ""}`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <label className="block space-y-1">
          <div className="text-xs uppercase tracking-widest text-cyan-300/70">Particle Density ({settings.particles})</div>
          <input data-testid="settings-particles" type="range" min="0" max="150" value={settings.particles} onChange={(e) => update({ particles: Number(e.target.value) })} className="w-full accent-cyan-400" />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex items-center gap-2 text-sm text-cyan-100">
            <input data-testid="settings-sound" type="checkbox" checked={settings.sound} onChange={(e) => update({ sound: e.target.checked })} className="accent-cyan-400" />
            Sound Effects
          </label>
          <label className="flex items-center gap-2 text-sm text-cyan-100">
            <input data-testid="settings-voice" type="checkbox" checked={settings.voice} onChange={(e) => update({ voice: e.target.checked })} className="accent-cyan-400" />
            Voice Feedback
          </label>
          <label className="flex items-center gap-2 text-sm text-cyan-100">
            <input data-testid="settings-boot" type="checkbox" checked={settings.showBoot} onChange={(e) => update({ showBoot: e.target.checked })} className="accent-cyan-400" />
            Boot Sequence
          </label>
          <label className="flex items-center gap-2 text-sm text-cyan-100">
            <input data-testid="settings-scan" type="checkbox" checked={settings.scanlines} onChange={(e) => update({ scanlines: e.target.checked })} className="accent-cyan-400" />
            Scanlines Overlay
          </label>
        </div>

        <div className="text-[10px] text-cyan-300/50 italic pt-2 border-t border-cyan-500/15">
          Tip: Try the Konami code — ↑ ↑ ↓ ↓ ← → ← → B A
        </div>
      </div>
    </div>
  );
}
