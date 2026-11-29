# Magical Athlete TL 2016: 2.5D Isometric Stadion Eco-Olimpiade Implementation Plan

> **For agentic workers:** Implement strictly task-by-task using TDD for pure logic (`src/lib/athleteIso.js`, `src/lib/athleteSfx.js`, `tests/athleteIso.test.mjs`), keeping `DESIGN.md` (Warm Paper & Ink) and `impeccable detect --json` (`[]`) clean across all new UI files.

**Goal:** Replace the active race arena (`status === 'RACING' | 'ROUND_OVER' | 'GAME_OVER'`) of `src/components/MagicalAthleteGame.jsx` with a responsive 2.5D Isometric Stadion Eco-Olimpiade, complete with all 16/16 working character skills, geometric isometric skill VFX, Web Audio SFX, and Supabase Broadcast sync (`athlete_fx:${roomCode}`) with zero DB schema changes and zero new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-29-magical-athlete-isometric-redesign-design.md`

---

## Task 1: Pure Isometric Math, 16-Skill Helpers, SFX, and Unit Tests (TDD)

**Files:**
- Create: `src/lib/athleteIso.js`
- Create: `src/lib/athleteSfx.js`
- Create: `tests/athleteIso.test.mjs`

**Steps:**
1. Write failing `tests/athleteIso.test.mjs` covering:
   - `gridToIso`, `getAthleteTileIsoPos` (`0..23`, `>= 24` clamping to `#0`, negative clamping), `getStadiumIsoCenter`, `computeStadiumOverviewZoom` (`[0.28, 0.84]`).
   - `getRunnerSlotOffset` (`1..4` players: dead-center `[0, 10]` solo, clean side-by-side spreads for `2..4`).
   - `ATHLETE_SKILL_VFX` has complete valid entries (`color`, `badge`, `title`, `pattern`) for all 16 character IDs from `src/data/athleteCharacters.js` plus `boost` and `trap`.
   - Pure skill helpers for the 5 newly activated skills:
     - `computeTectonicFlip(roll, currentPos)`: flips `1->6`, `2->5`, `3->4`, keeps `4..6` unchanged, and skips flipping if flipped destination lands on `#23` while raw roll does not.
     - `findGravitySlideTarget(myPos, opponents)`: returns the furthest opponent with `targetPos > myPos && targetPos <= myPos + 2 && targetPos < 24` (or `null`).
     - `findLeadingOpponent(mySlot, players)`: returns single opponent at `0 < pos < 24` with highest `position`, tie-breaking by lowest `slot_number` (or `null`).
     - `computeCompactorTargets(mySlot, players)`: returns all opponents at `0 < pos < 24` with `{ id, slot_number, nextPos: Math.max(0, pos - 1) }`.
     - `getMedalStandings(players)`: sorts descending by `score`, then `position`, then `slot_number`.
   - `src/lib/athleteSfx.js` exports SSR-safe functions (`isAthleteSfxEnabled`, `setAthleteSfxEnabled`, `playDiceTick`, `playRunnerStep`, `playBoostSurge`, `playTrapHit`, `playSkillTrigger`, `playFinishFanfare`) that never throw in Node without `window`/`AudioContext`.
2. Run `node --test tests/athleteIso.test.mjs` and confirm failure before implementation.
3. Implement `src/lib/athleteIso.js` and `src/lib/athleteSfx.js`.
4. Re-run `node --test tests/athleteIso.test.mjs` and verify all tests pass.

---

## Task 2: 2.5D Isometric Stadium Scene, Tile Art, 16 Skill VFX, and CSS Keyframes

**Files:**
- Create: `src/components/AthleteSkillVfx.jsx`
- Create: `src/components/AthleteIsoScene.jsx`
- Modify: `src/styles/global.css`

**Steps:**
1. Append `.ath-iso-*` animations (`athRunnerHop`, `athRunnerSkillPop`, `athRunnerKnockback`, `athGeoPulseOut`, `athGeoStreak`, `athCalloutSlide`, `athTagFloat`, `athDieSpin`, `athEmoteFloat`) and `@media (prefers-reduced-motion: reduce)` overrides to `src/styles/global.css`.
2. Build `src/components/AthleteSkillVfx.jsx`:
   - Renders geometric isometric concentric wave + velocity linework (`ATHLETE_SKILL_VFX[effect.skillId]`) anchored cleanly to the affected tile(s), plus floating badge pill (`>= 11px`, WCAG AA) and Warm Paper top callout banner (`#FFFDF9`, soft shadow, zero uppercase kickers).
3. Build `src/components/AthleteIsoScene.jsx`:
   - Full-bleed stadium apron (`#0E261B`) with concentric architectural stadium arcs, mowed emerald turf infield (`TL 2016 · 24 PETAK`), and 24 native `<button type="button">` isometric track slabs:
     - `#0 START / FINISH`: 3D green-and-gold Olympic gantry arch + wrap-around black-and-white checkered perimeter rim & 3D vertical walls + `0 / 24`.
     - Boost tiles (`#4 Arus Deras`, `#11 Oksigen`, `#17 Gravitasi`): recessed bright-aqua speed-channels + directional white triple-chevrons + `MAJU +2`.
     - `#12 Halfway`: warm gold ribbon + `PETAK 12`.
     - Trap tiles (`#6 Lumpur` sunken 3D mud bog, `#14 Gas Racun` slotted vent grate + olive vapor, `#19 Retakan` 3D beveled seismic chasm above label, `#23 Revisi Bab 5` burgundy hazard deck + 3D striped barricade + `MUNDUR -4`).
   - Freestanding illustrated `/games/athletes/*.webp` mascots with dead-center solo / side-by-side `2..4` offsets, motion classes (`hopping`, `skill-pop`, `knockback`), active-turn pointer triangle, and floating emote bubbles.
   - Smooth GPU camera (`translate3d`/`scale`) with `follow` / `overview` / `free` modes, `> 6px` drag threshold with `setPointerCapture` & `pointerId` guard, non-passive wheel zoom, world-bounds clamp, keyboard pan/zoom (`Arrow*`, `+/-`, `0`), `ResizeObserver`, and `lastHandledFocusStampRef` guard.

---

## Task 3: Warm Paper Responsive HUD, Overlays, and Unified Modals

**Files:**
- Create: `src/components/AthleteGameHud.jsx`

**Steps:**
1. Implement `src/components/AthleteGameHud.jsx` strictly adhering to Warm Paper & Ink (`#FFFDF9`, `#1C1917`, `#14532D`, `#115E59`), `>= 11px` text, `>= 44x44px` tap targets, WCAG AA `>= 4.5:1`, soft elevation, and zero decorative emoji/em dashes:
   - Top-left round/room strip + clickable runner progress/medal chips.
   - Top-right active turn card with `truncate` for long names.
   - Center-top skill callout, 3s event toast, and `Fokus ke Pelari Aktif` pill.
   - Right 4-button rail: `Emote` (popover with 6 quick text/icon reactions), `Peta`/`Fokus`, `Suara`/`Senyap`, `Info` (2-tab drawer: **Atlet Ronde Ini** + **Klasemen Medali** + `InviteLinkButton`, closes on `Escape` or backdrop click).
   - Floating selected-tile detail card (closes on `Escape` or outside tap).
   - Responsive stacked mobile bottom dock: `Atletmu + Skill` card + fixed high-contrast 3D die (`#1C1917` pips, `#BE123C` center pip on 1) + contextual skill buttons (`Maju 3` for `clarifier_unit`, `Crush -1` for `waste_compactor`, `Tarik -2` for `leachate`, `Luncur +N` for `mass_wasting`) + `Lempar Dadu` / `Jalankan Bot`.
   - `ROUND_OVER` centered Warm Paper summary card (showing `roomData.last_action`, medal standings, and Host `Lanjut ke Ronde X+1` or waiting label).
   - Unified `GAME_OVER` modal preserving `StoryShareButton` and Admin `Mulai Pertandingan Baru`.

---

## Task 4: Wire All 16 Skills, Broadcast Sync, and New Arena into `MagicalAthleteGame.jsx`

**Files:**
- Modify: `src/components/MagicalAthleteGame.jsx`

**Steps:**
1. Preserve 100% of `SoloGamePrepScreen`, Login, Lobby, `WAITING`, `DRAFT`, `RACE_SELECT`, `showAlumniModal`, and `handleFinishRound` DB contract.
2. Add Supabase Broadcast channel `athlete_fx:${roomCode}` (`skill_fx`, `emote`) with local echo + cleanup on unmount/room switch.
3. Implement the 5 previously missing skills inside turn execution & contextual handlers:
   - `waste_compactor` (`handleCompactorCrush` + bot auto-trigger when an opponent is at `pos >= 6`)
   - `leachate` (`handleLeachatePull` + bot auto-trigger when leader is `>= bot.pos + 4`)
   - `active_fault` (`computeTectonicFlip` inside roll handler)
   - `karst_conduit` (bypass `slurry_tailing`, `acid_mine`, and track traps)
   - `mass_wasting` (`handleGravitySlide` + bot auto-trigger when opponent is `+2` ahead and not on `#23`)
4. Emit live `skill_fx` + Web Audio SFX for all 16 character skills (including `dissolved_oxygen` on entering `RACING`), Boost, Trap, dice roll, step hops, and finish fanfare.
5. Replace the `RACING | ROUND_OVER | GAME_OVER` JSX render tree with `<AthleteIsoScene>` + `<AthleteGameHud>`, and remove unused dead 2D board helper markup if orphaned.

---

## Verification & Ship Gate

1. `node --test tests/monopoliIso.test.mjs tests/athleteIso.test.mjs` — all pass.
2. `npm run build` — clean Astro build, 0 errors.
3. `C:\Users\Admin\.gemini\config\skills\impeccable\scripts\impeccable.cmd detect --json src/components/AthleteIsoScene.jsx src/components/AthleteGameHud.jsx src/components/AthleteSkillVfx.jsx` — `[]` (0 findings).
4. Whole-branch code review (`research` subagent) — fix any Critical/Important findings and re-verify.
5. Commit and `git push origin main`.
