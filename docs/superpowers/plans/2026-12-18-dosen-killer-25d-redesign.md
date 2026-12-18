# Sidang Dosen Killer 2.5D Redesign Implementation Plan

1. **Task 1 (TDD) — Pure Logic & SFX (`src/lib/dosenKillerLogic.js`, `src/lib/dosenKillerSfx.js`, `tests/dosenKiller.test.mjs`)**
   - Write unit tests covering `computeVoteTally` (normal eject, skip wins, tie with skip, tie between two players, ejected player already marked `is_hidup: false`), `selectStageSeats` (<=8, 9..12, 45 players preserving self & victim), `findAnnouncedVictimNim`, `getDkPawnPalette`, and SSR-safe SFX calls.
   - Implement `dosenKillerLogic.js` and `dosenKillerSfx.js` to pass all tests.

2. **Task 2 — 2.5D Amphitheater Stage (`src/components/DosenKillerStage25D.jsx` + `src/styles/global.css`)**
   - Build the SVG 2.5D lecture hall with 8-seat (`<=8`) and 12-seat (`>8`) layouts, Day/Night lighting, exact Monopoli sculpted blank pawns (`scale 1.12` / `0.94`), 92px floor-flush `KELUAR` sliding door, `<clipPath>` aisle walk-out animation, clickable desks, `VOTED` / `TARGET E` / `LINDUNGI` / `N SUARA` / `DO · E` markers, and top/bottom editorial plaques.
   - Add scoped `.dk-*` keyframes and `prefers-reduced-motion` overrides in `src/styles/global.css`.

3. **Task 3 — Editorial Sidang Rail (`src/components/DosenKillerSidangRail.jsx`)**
   - Build the flush-docked rail for all 5 active phases (`MALAM`, `PAGI`, `DISKUSI`, `VOTING`, `EKSEKUSI`), including Intel dossier, DK secret chat, live class discussion chat (`dosen_killer_chat`), `Siap Voting` toggle + progress bar, Among Us vote confirmation + `Lewati Voting (Skip)` + `Sudah Pilih` indicators, search filter for large classes (`>8`), and Among Us `Rekap Suara Sidang` + verdict sheet.

4. **Task 4 — Integration, Cleanup & Updates Log (`src/components/DosenKillerGame.jsx`, `src/data/updatesLog.js`, `src/components/UpdatesPage.jsx`)**
   - Wire `DosenKillerStage25D`, `DosenKillerSidangRail`, and Role Reveal modal into `DosenKillerGame.jsx`.
   - Update `VOTING` resolution to use `computeVoteTally` (supporting `'__SKIP__'`), advance early if 100% of living players have voted, retain `target_voting` during `EKSEKUSI` (10s duration), and clear `target_voting: null, siap_skip: false` on `EKSEKUSI -> MALAM/SELESAI`.
   - Remove obsolete `LayarMalam.jsx`, `LayarDiskusi.jsx`, `LayarVoting.jsx`, `LayarEksekusi.jsx`.
   - Add `upd-054` (`v2.10.2`) to `src/data/updatesLog.js` and update `SECRET_MODE_RULES` (`werewolf`) in `src/components/UpdatesPage.jsx`.

5. **Task 5 — Verification, Code Review & Ship**
   - Run `node --test tests/*.test.mjs`, `npm run build`, and `impeccable.cmd detect --json` on new components.
   - Run a whole-branch code review via `research` subagent, resolve any Critical/Important findings, re-verify, commit, and push to `origin/main`.
