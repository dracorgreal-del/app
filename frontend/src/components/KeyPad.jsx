import React from "react";

/**
 * KeyPad — the main scientific button grid.
 * Emits a symbolic key string (e.g. "7", "sin(", "^", "AC", "=").
 * Parent handles state / evaluation.
 */
const btn = (key, label, cls = "", testid) => ({ key, label, cls, testid: testid || `calc-btn-${key}` });

// Order laid out visually. 5-column grid on md+.
const ROWS = [
  [
    btn("AC", "AC", "btn-danger", "calc-btn-ac"),
    btn("DEL", "DEL", "btn-danger", "calc-btn-del"),
    btn("(", "(", "btn-purple"),
    btn(")", ")", "btn-purple"),
    btn("/", "÷", "btn-cyan"),
  ],
  [
    btn("sin(", "sin", "btn-purple"),
    btn("cos(", "cos", "btn-purple"),
    btn("tan(", "tan", "btn-purple"),
    btn("^", "xʸ", "btn-cyan"),
    btn("*", "×", "btn-cyan"),
  ],
  [
    btn("asin(", "sin⁻¹", "btn-purple"),
    btn("acos(", "cos⁻¹", "btn-purple"),
    btn("atan(", "tan⁻¹", "btn-purple"),
    btn("sqrt(", "√", "btn-purple"),
    btn("-", "−", "btn-cyan"),
  ],
  [
    btn("log(", "ln", "btn-purple"),
    btn("log10(", "log", "btn-purple"),
    btn("exp(", "eˣ", "btn-purple"),
    btn("factorial(", "n!", "btn-purple"),
    btn("+", "+", "btn-cyan"),
  ],
  [
    btn("pi", "π", "btn-green"),
    btn("e", "e", "btn-green"),
    btn("abs(", "|x|", "btn-green"),
    btn("%", "%", "btn-green"),
    btn("^2", "x²", "btn-green"),
  ],
  [
    btn("7", "7"),
    btn("8", "8"),
    btn("9", "9"),
    btn("cbrt(", "∛", "btn-green"),
    btn("1/", "1/x", "btn-green"),
  ],
  [
    btn("4", "4"),
    btn("5", "5"),
    btn("6", "6"),
    btn("MC", "MC", "btn-green"),
    btn("MR", "MR", "btn-green"),
  ],
  [
    btn("1", "1"),
    btn("2", "2"),
    btn("3", "3"),
    btn("M+", "M+", "btn-green"),
    btn("M-", "M−", "btn-green"),
  ],
  [
    btn("0", "0"),
    btn(".", "."),
    btn("ANS", "ANS", "btn-green"),
    btn("MS", "MS", "btn-green"),
    btn("=", "=", "btn-cyan neon-border", "calc-btn-equals"),
  ],
];

function ripple(e) {
  const el = e.currentTarget;
  const r = document.createElement("span");
  const rect = el.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  r.className = "ripple";
  r.style.width = r.style.height = `${size}px`;
  r.style.left = `${e.clientX - rect.left - size / 2}px`;
  r.style.top = `${e.clientY - rect.top - size / 2}px`;
  el.appendChild(r);
  setTimeout(() => r.remove(), 600);
}

export default function KeyPad({ onKey }) {
  return (
    <div className="grid grid-cols-5 gap-1.5 md:gap-2.5" data-testid="calc-keypad">
      {ROWS.flat().map((b) => (
        <button
          key={b.testid}
          data-testid={b.testid}
          onClick={(e) => {
            ripple(e);
            onKey(b.key);
          }}
          className={`btn-hud ${b.cls}`}
        >
          {b.label}
        </button>
      ))}
    </div>
  );
}
