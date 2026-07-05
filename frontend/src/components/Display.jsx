import React from "react";
import { motion, AnimatePresence } from "framer-motion";

// Holographic display — rolls digits with framer-motion.
export default function Display({ expression, result, angleMode, error }) {
  return (
    <div
      className={`display-screen hud-panel p-4 md:p-6 flex flex-col justify-end min-h-[140px] md:min-h-[180px] ${
        error ? "shake" : ""
      }`}
      data-testid="calc-display"
    >
      <div className="flex items-center justify-between text-[10px] md:text-xs uppercase tracking-[0.25em] text-cyan-300/70 mb-2">
        <span data-testid="display-mode">MODE: {angleMode}</span>
        <span className="opacity-70">READOUT</span>
      </div>
      <div
        className="readout text-right text-lg md:text-2xl min-h-[28px] break-all opacity-80"
        data-testid="display-expression"
      >
        {expression || <span className="opacity-40">0</span>}
      </div>
      <AnimatePresence mode="popLayout">
        <motion.div
          key={String(result)}
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -24, opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="readout text-right font-mono-num text-4xl md:text-6xl font-light mt-2"
          data-testid="display-result"
        >
          {result ?? "0"}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
