import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

// Very small voice controller wrapping the Web Speech API.
// Emits parsed intents (calculate / graph / mode-switch / etc.) via onCommand.
export default function VoiceController({ onCommand, speak, enabled }) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recRef = useRef(null);

  useEffect(() => {
    const SR =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript.toLowerCase().trim();
      handle(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    return () => rec.abort && rec.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const say = (text) => {
    if (!speak || !("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.05;
    u.pitch = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  };

  const handle = (text) => {
    // Basic intent parsing
    if (/dark mode|lights off/.test(text)) return onCommand({ type: "theme", value: "dark" }, say);
    if (/light mode|lights on/.test(text)) return onCommand({ type: "theme", value: "light" }, say);
    if (/matrix/.test(text)) return onCommand({ type: "mode", value: "matrix" }, say);
    if (/retro/.test(text)) return onCommand({ type: "mode", value: "retro" }, say);
    if (/galaxy/.test(text)) return onCommand({ type: "mode", value: "galaxy" }, say);
    if (/neon/.test(text)) return onCommand({ type: "mode", value: "neon" }, say);
    if (/normal|default|reset mode/.test(text)) return onCommand({ type: "mode", value: "default" }, say);
    if (/radian/.test(text)) return onCommand({ type: "angle", value: "rad" }, say);
    if (/degree/.test(text)) return onCommand({ type: "angle", value: "deg" }, say);
    if (/^clear|clear all$/.test(text)) return onCommand({ type: "clear" }, say);
    if (/^delete|backspace/.test(text)) return onCommand({ type: "delete" }, say);
    if (/open graph|show graph|graphing/.test(text)) return onCommand({ type: "tab", value: "graph" }, say);
    if (/open algebra|solve/.test(text)) return onCommand({ type: "tab", value: "algebra" }, say);
    if (/calculator|standard/.test(text)) return onCommand({ type: "tab", value: "calc" }, say);
    if (/history/.test(text)) return onCommand({ type: "tab", value: "history" }, say);

    // Graph <expression>
    const gMatch = text.match(/graph (.+)/);
    if (gMatch) return onCommand({ type: "graph", expression: normalize(gMatch[1]) }, say);

    // Otherwise treat as a calculation phrase
    const expr = phraseToExpr(text);
    if (expr) onCommand({ type: "calc", expression: expr }, say);
    else say("I did not understand that.");
  };

  const toggle = () => {
    const rec = recRef.current;
    if (!rec || !enabled) return;
    if (listening) {
      rec.stop();
    } else {
      try {
        rec.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    }
  };

  return (
    <button
      data-testid="voice-toggle"
      onClick={toggle}
      disabled={!supported || !enabled}
      title={supported ? "Voice command" : "Voice not supported"}
      className={`relative btn-hud ${listening ? "btn-cyan mic-pulse neon-border" : ""} px-3 py-2`}
    >
      {listening ? <Mic size={18} /> : <MicOff size={18} />}
    </button>
  );
}

// ---------- Phrase parser (very small heuristic) ----------
function normalize(t) {
  return t
    .replace(/\bplus\b/g, "+")
    .replace(/\bminus\b/g, "-")
    .replace(/\btimes\b|\bmultiplied by\b|\bmultiply\b/g, "*")
    .replace(/\bdivided by\b|\bover\b/g, "/")
    .replace(/\bx\b/g, "x")
    .replace(/\bpi\b/g, "pi")
    .replace(/\be\b/g, "e")
    .replace(/\bpower(?: of)?\b/g, "^")
    .replace(/\bsquared\b/g, "^2")
    .replace(/\bcubed\b/g, "^3")
    .replace(/\bsquare root of\b|\broot of\b/g, "sqrt(")
    .replace(/\bsine\b|\bsin\b/g, "sin(")
    .replace(/\bcosine\b|\bcos\b/g, "cos(")
    .replace(/\btangent\b|\btan\b/g, "tan(")
    .replace(/\blog(?:arithm)? of\b/g, "log10(")
    .replace(/\bfactorial(?: of)?\b/g, "factorial(")
    .replace(/\s+/g, " ")
    .trim();
}

function phraseToExpr(text) {
  const cleaned = normalize(text.replace(/^(calculate|what is|whats|compute|solve)\s+/, ""));
  // Numbers written as words are ignored; keep numerics + operators.
  const numeric = cleaned.match(/[0-9+\-*/^().pisqrtcolgfacnexb, ]+/);
  if (!numeric) return null;
  let expr = cleaned;
  // Balance parens
  const opens = (expr.match(/\(/g) || []).length;
  const closes = (expr.match(/\)/g) || []).length;
  if (opens > closes) expr += ")".repeat(opens - closes);
  return expr;
}
