# J.A.R.V.I.S. OS — Scientific Calculator Web App

## Original Problem Statement
Build the most advanced, visually stunning scientific calculator web application — a premium futuristic OS mixed with a AAA-game HUD (JARVIS + Cyberpunk 2077 + Vision Pro). Rich animations (aurora, particles, cursor glow, boot sequence, ripples, mic pulses), complete scientific math, SymPy algebra, interactive graphing, voice control, productivity tools, achievements, theme personalization, keyboard support.

## Architecture
- **Backend:** FastAPI (Python 3.11) + Motor (MongoDB async) + SymPy 1.14 + safe whitelisted `eval` for numeric expressions.
- **Frontend:** React 19 + Framer Motion 11 + Tailwind + Web Speech API + Web Audio API + HTML5 Canvas.
- **Storage:** MongoDB collection `calc_history` (session-scoped), localStorage for settings + achievements.

## User Persona
Student / engineer / math enthusiast wanting a *premium* calculator that also feels like a piece of futuristic UI theatre. Should Just Work with keyboard, mouse, touch, or voice.

## Core Requirements
- JARVIS-inspired HUD (cyan / sea-green / purple neon on void-black).
- Basic + Scientific + Algebra + Graphing + Productivity Tools.
- Voice control (Web Speech) + speech synthesis feedback.
- Achievements with confetti, easter eggs (Konami → Matrix mode).
- Offline "smart" AI (auto-complete tokens, mistake detection, auto-paren-close).
- Local session history with favorites/pins/search.

## Implemented (2026-07-05)
- Backend endpoints: `/api/calc/evaluate`, `/calc/algebra`, `/calc/graph`, `/calc/stats`, `/calc/base`, `/calc/number-theory`, and `/api/history` CRUD (create/list/update/delete/clear).
- Safe expression evaluator with degree/radian modes, `%` suffix handling, `^` power alias, unsafe-token rejection.
- SymPy operations: solve / simplify / expand / factor / differentiate / integrate / limit — returns LaTeX + pretty output.
- Graphing engine returns dense point series for canvas rendering.
- Frontend components: BackgroundFX (aurora + particles + grid + cursor glow + matrix rain), BootSequence, Display (rolling numbers), KeyPad (color-coded HUD buttons with ripple), AlgebraPanel, GraphingPanel (pan/zoom/multi-fn), HistoryPanel (search/favorite/pin/delete/clear), ProductivityTools (13 sub-modules: unit, BMI, EMI, interest, %/GST/discount, date-diff, stopwatch, timer, world clock, statistics, base convert, number theory, offline currency), SettingsDialog (accent + visual mode + particle density + sound + voice + boot + scanlines toggles), VoiceController, Achievements (7 badges + confetti + toast).
- Keyboard shortcuts (Enter/=, Backspace, Escape, all math keys).
- Konami code → Matrix mode + achievement.
- Fix (2026-07-05): `/api/history` POST serialization — return Pydantic model instead of raw Mongo dict.

## Deferred / Backlog
- **P1**: PWA manifest + service-worker (offline install).
- **P1**: LaTeX rendering of algebra output via KaTeX for prettier math.
- **P2**: Live currency rates via 3rd-party API (currently offline fixed rates).
- **P2**: Persist favorites across sessions with cloud sync.
- **P2**: Export graph as PNG / share link.
- **P2**: Multi-user auth & cross-device history sync.
- **P3**: Sound effects library (currently minimal beeps only).

## Next Tasks
- Ship as-is → collect user feedback.
- Add PWA + service worker for install-to-home-screen.
- Add KaTeX rendering for the algebra `latex` field.
