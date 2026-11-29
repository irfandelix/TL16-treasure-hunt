# Magical Athlete TL 2016: 2.5D Isometric Stadion Eco-Olimpiade & 16-Skill Animation Redesign

## 1. Intent & Why

Upgrade the active race arena (`status === 'RACING' | 'ROUND_OVER' | 'GAME_OVER'`) of `MagicalAthleteGame.jsx` from a flat 2D CSS grid (desktop `8x6`, mobile 4-column list) into a responsive **2.5D Isometric Stadion Eco-Olimpiade TL 2016** experience with freestanding illustrated mascots, natural Antislop hand-inked animations for **all 16 characters**, and complete gameplay mechanics for the 5 previously unimplemented character skills (`waste_compactor`, `leachate`, `active_fault`, `karst_conduit`, `mass_wasting`).

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Render the 24-tile (`8x6` oval) stadium circuit in 2.5D isometric projection aligned with `DESIGN.md` (Warm Paper & Ink) and `impeccable` craft floor: authentic Olympic Mondo-track terracotta clay slabs (`#C85E3D` / `#9F4226` / `#7E311B`) with parallel white running-track lane lines oriented along each straightaway, mowed emerald stadium turf infield with white curb (`TL 2016 · 24 PETAK`), concentric architectural stadium bowl surround (zero crude sketch doodles/clipart), recessed flush-inlaid isometric Boost acceleration pads oriented along the travel vector, and architectural dashed-curb Trap pads (with `#23 Revisi Bab 5 -4` deep crimson + gold caution rail).
- Keep all 16 custom illustrated mascots (`/games/athletes/*.webp`) standing upright on the 2.5D track: dead-center when solo on a tile, spreading cleanly side-by-side (`2..4` runners) with proportional scaling and zero tile-number overlap.
- Implement all **16/16 character skills** (activating the 5 previously missing skills using existing `athlete_players.skill_used` and `position` columns) and give every single character a distinct, **Impeccable geometric 2.5D skill animation** (crisp isometric concentric wave/velocity linework in the character's palette, physical squash-stretch on the `.webp` mascot, Warm Paper callout banner with zero uppercase eyebrow kickers, and synced Web Audio SFX).
- Unify desktop and mobile into one responsive **Warm Paper & Ink (`#FFFDF9` / `#1C1917` / `#14532D`)** floating-HUD arena (stacked bottom dock on `< 640px`, truncated long character names, all UI text `>= 11px`, 44px+ tap targets, WCAG AA `>= 4.5:1` contrast, single soft elevation without hard offset shadows, high-contrast 3D die pips, and `0` findings on `impeccable detect --json`).
- Sync skill VFX and quick reactions (`Emote`) in real time across all players via a lightweight Supabase Broadcast channel (`athlete_fx:${roomCode}`) with zero database schema changes.

### Non-Goals
- Do NOT modify `SoloGamePrepScreen`, Login, Lobby, `WAITING`, `DRAFT`, `RACE_SELECT`, or `showAlumniModal`.
- Do NOT modify Supabase tables/columns (`athlete_rooms`, `athlete_players`, `alumni`) or install new npm dependencies (`package.json` unchanged).
- Do NOT touch other games (`MonopoliBoard`, `DosenKillerGame`, `UnoBrutalGame`).

### Anti-Goals (Failure Conditions)
- No neon glows, generic glowing orbs, or endless idle bobbing loops (Antislop R-13, R-19, R-04).
- No clipped controls on `375px` mobile viewports, no character names colliding with avatars, no unclickable tiles after drag.
- No em dashes (`—`) or decorative emoji in UI chrome/copy.

## 3. Technical Approaches

1. **Selected — 2D Isometric SVG + Painter's Algorithm + GPU Camera (`translate3d`/`scale`) + Freestanding WebP Cutout Mascots:**
   - Zero new dependencies, Safari iOS z-fighting free, proven smooth in Monopoli TL 2016, and preserves full visual clarity of all 16 `/games/athletes/*.webp` mascots.
2. **Rejected — Three.js / WebGL:**
   - Adds heavy bundle overhead and extra asset/shader maintenance for a 24-tile board.
3. **Rejected — CSS 3D `preserve-3d`:**
   - Known depth-sorting and tap-hit bugs with upright sprites on iOS Safari.

## 4. Architecture & Module Boundaries

| File | Responsibility |
| --- | --- |
| `src/lib/athleteIso.js` | Pure isometric projection (`ISO_W = 96`, `ISO_H = 50`, `gridToIso`, `getAthleteTileIsoPos`, `getStadiumIsoCenter`, `computeStadiumOverviewZoom`), runner slot offsets (`1..4` dead-center solo / side-by-side crowded), player palette map (WCAG AA), 16-character skill VFX metadata (`ATHLETE_SKILL_VFX`), and pure skill evaluation helpers (`computeTectonicFlip`, `findGravitySlideTarget`, `findLeadingOpponent`, `getMedalStandings`). |
| `src/lib/athleteSfx.js` | Lazy Web Audio API synth SFX (`playDiceTick`, `playRunnerStep`, `playBoostSurge`, `playTrapHit`, `playSkillTrigger`, `playFinishFanfare`) + safe `navigator.vibrate`, `localStorage` mute key `'athlete_sfx_enabled'`, SSR/iOS safe. |
| `src/components/AthleteSkillVfx.jsx` | Renders crisp geometric isometric 2.5D skill animations (concentric wave + velocity linework, element-coded matte palette, zero neon glow, zero endless loops) for all 16 character IDs plus track `boost` and `trap` triggers, and the Warm Paper skill callout banner (`#FFFDF9`, soft elevation, zero uppercase eyebrow kickers). |
| `src/components/AthleteIsoScene.jsx` | Full-bleed 2.5D Stadion Eco-Olimpiade stage: concentric architectural stadium bowl surround, mowed emerald turf infield with white curb (`TL 2016 · 24 PETAK`), 24 native `<button>` isometric track slabs — `#0 START / FINISH` with 3D green-and-gold Olympic gantry arch + wrap-around black-and-white checkered perimeter rim & 3D side walls, recessed bright-aqua Boost speed-channels (`#4 Arus Deras`, `#11 Oksigen`, `#17 Gravitasi`) with directional white triple-chevrons + `MAJU +2`, Halfway `#12` gold tape + `PETAK 12`, and 3D hazard terrain (`#6 Lumpur` sunken brown mud bog, `#14 Gas Racun` slotted exhaust grate + olive vapor, `#19 Retakan` 3D beveled seismic chasm, `#23 Revisi Bab 5` burgundy hazard deck + 3D striped road barricade) — freestanding illustrated runners (`1..4` slots) with squash/stretch + hop + knockback, skill VFX layer, drag/pointer-capture pan (`> 6px`), non-passive wheel zoom, world-bounds clamp, keyboard pan/zoom (`Arrow*`, `+/-`, `0`), and `ResizeObserver`. |
| `src/components/AthleteGameHud.jsx` | Floating Warm Paper & Ink responsive HUD: top-left round/room strip + clickable runner progress/medal chips, top-right active turn card (safe `truncate`), center-top skill callout + 3s toast + `Fokus ke Pelari Aktif`, right 4-button rail (`Emote`, `Peta`/`Fokus`, `Suara`/`Senyap`, `Info` 2-tab drawer: **Atlet Ronde Ini** + **Klasemen Medali** + `InviteLinkButton`), floating selected-tile popover, stacked mobile bottom dock (`Atletmu + Skill` card, fixed high-contrast 3D die + result summary, contextual skill buttons `#115E59`, Brand Green `#14532D` `Lempar Dadu` / `Jalankan Bot` / `Lanjut Ronde`), `ROUND_OVER` summary card, and unified `GAME_OVER` modal (preserving `StoryShareButton` and Admin reset). |
| `src/components/MagicalAthleteGame.jsx` | Wires all 16 character skills (adding the 5 missing skills), Broadcast channel `athlete_fx:${roomCode}` (emotes + live skill VFX), Web Audio SFX, and replaces the `RACING`/`ROUND_OVER`/`GAME_OVER` JSX render tree with `<AthleteIsoScene>`, `<AthleteGameHud>`, and `<AthleteSkillVfx>`. |
| `src/styles/global.css` | Appends `.ath-iso-*` keyframes (`runnerSkillAnticipate`, `surfaceRipple`, `dropletArc`, `skillTagRise`, `skillCardSlide`, `dieSpin`, `emoteFloat`) and adds all of them to `@media (prefers-reduced-motion: reduce)`. |
| `tests/athleteIso.test.mjs` | Native `node --test` unit tests covering isometric projection, `1..4` slot centering, all 16 VFX mappings, the 5 newly implemented skill pure helpers, medal standings, and SSR-safe SFX. |

## 5. Exact Mechanics for All 16 Character Skills & Animations

All 16 characters use **Antislop matte hand-inked SVGs** (zero neon glow, zero endless loops, `#171513` or deep-element ink outlines matching the mascot artwork, matte `#FFFDF8` callout card with hard `0 4px 0` shadow):

### Previously Active 11 Skills (Preserved + Animated)
1. **`acid_mine` (*Corrosive Leach*):** When a mover lands on `acid_mine`'s tile (`< 24`), mover is pushed back 3 tiles (unless mover is `karst_conduit`). VFX: matte amber-ochre corrosive splatter puddle + rising acid drops (`#B45309`, `-3 Terpental`).
2. **`slurry_tailing` (*Viscous Trap*):** Passing mover stops on `slurry_tailing`'s tile (unless mover is `karst_conduit`). VFX: dark-earth viscous mud splatter patch + sticky splash blobs (`#78350F`, `Terjebak!`).
3. **`alum_coagulant` (*Flash Flocculation*):** On rolling 1 or 2, auto-rerolls and takes the higher value. VFX: crisp geometric crystalline floc prism ring + falling crystal shards (`#0369A1`, `Ulang Dadu!`).
4. **`groundwater` (*Subsurface Surge*):** When overtaken by another runner, automatically surges forward +2 tiles. VFX: layered cyan subsurface water-wave arcs streaming under feet (`#0E7490`, `+2 Arus`).
5. **`activated_sludge` (*Organic Breakdown*):** On even roll (2, 4, 6), grants +1 bonus step. VFX: emerald microbial cluster ring + rising bio-bubbles (`#047857`, `+1 Genap`).
6. **`clarifier_unit` (*Steady Settling*):** Contextual `"Maju 3"` button on own turn to move exactly 3 tiles instead of rolling. VFX: calm dashed concentric settling-basin ripples + 4 inked water droplets (`#0E7490`, `+3 Pasti`).
7. **`phytoremediation` (*Phyto-Immunity*):** Immune to all track traps (`-2` and `-4 Revisi Bab 5`). VFX: botanical dashed green ring + 4 arching hand-inked leaves (`#15803D`, `Kebal Jebakan`).
8. **`dissolved_oxygen` (*Oxygen Boost*):** Starts the round at tile `#3` (+3 head start). VFX: triggered when round enters `RACING` — rising multi-sized inked aeration bubbles (`#0284C7`, `+3 Aerasi`).
9. **`biogas_methane` (*Methane Flare*):** When strictly tied for or at the lowest position, roll gains +3 steps. VFX: warm terracotta-orange gas-flare ring + stylized flame tongues (`#C2410C`, `+3 Flare`).
10. **`compost_nutrient` (*Bio-Enrichment*):** On rolling 6 (up to 2 bonus rolls), gets an extra roll immediately. VFX: golden organic-cycle 3-arc arrow ring + leaf sprouts (`#B45309`, `Lempar Lagi!`).
11. **`magma_pressure` (*Magma Burst*):** From tile `#12` onward, every roll gains +2 steps. VFX: volcanic cracked-earth fissure ring + paper-cutout ember tongues (`#B91C1C`, `+2 Magma`).

### Newly Activated 5 Skills (Zero DB Schema Changes)
12. **`waste_compactor` (*Hydraulic Crush*):** Once per race (`!player.skill_used`), human player gets a contextual `"Crush (-1)"` button on their turn (available whenever any opponent is at `position > 0 && position < 24`; does not consume the dice roll, sets `skill_used: true`, and applies a pure clamped position decrement `Math.max(0, pos - 1)` to all opponents at `0 < pos < 24` without triggering destination Boost/Trap/Acid Mine tiles). Bots auto-trigger it once when at least one opponent is at `pos >= 6`. VFX: heavy steel press chevron bars + ground-shake dust lines on each affected opponent (`#B45309`, `Semua -1`).
13. **`leachate` (*Toxic Odor*):** Once per race (`!player.skill_used`), human player gets a contextual `"Tarik -2"` button on their turn (available whenever any opponent is at `position > 0 && position < 24`; sets `skill_used: true` and applies a pure clamped position decrement `Math.max(0, pos - 2)` to the single leading opponent returned by `findLeadingOpponent`, breaking ties by lowest `slot_number`, without triggering destination tiles and without consuming the dice roll). Bots auto-trigger it once when the leading opponent is at least 4 tiles ahead (`leader.position >= bot.position + 4`). VFX: olive-lime wavy odor plumes rising from the target's tile (`#4D7C0F`, `Terdepan -2`).
14. **`active_fault` (*Tectonic Shift*):** Automatically flips low dice `1 -> 6`, `2 -> 5`, `3 -> 4` on roll (skips flipping only if the flipped destination would land squarely on `#23 Revisi Bab 5` while the unflipped roll does not). VFX: jagged tectonic fault line splitting across the tile + flipped die badge (`#A16207`, `Balik Dadu!`).
15. **`karst_conduit` (*Subterranean Passage*):** During its own movement, bypasses `slurry_tailing`'s *Viscous Trap*, ignores `acid_mine`'s *Corrosive Leach*, and ignores track traps (`-2` / `-4`) as if tunneling underneath. (Still affected by pre-roll disruptors `waste_compactor` / `leachate`.) VFX: stone limestone cavern arch + subterranean dust rings (`#0F766E`, `Terobos Goa`).
16. **`mass_wasting` (*Gravity Slide*):** On own turn, if any opponent is 1 or 2 tiles ahead (`targetPos > myPos && targetPos <= myPos + 2 && targetPos < 24`), human player gets a contextual `"Luncur (+N)"` button beside `"Lempar"` (picking the furthest eligible opponent within `+1..+2`; bots use it when an opponent is 2 tiles ahead and not on `#23`) that slides `mass_wasting` directly to that opponent's tile through the normal step-resolution flow without rolling. VFX: tumbling matte rock pebbles + diagonal landslide streak (`#92400E`, `Luncur +N`).

### `ROUND_OVER` & `GAME_OVER` Stadium Overlay Lifecycle
- `handleFinishRound` keeps its existing DB write contract untouched (appending `used_characters`, resetting `active_character_id: null` and `position: 0`, and updating `status` to `ROUND_OVER` or `GAME_OVER`) so reload idempotency and multi-client sync stay 100% safe.
- While `status === 'ROUND_OVER'`, `AthleteIsoScene` switches cleanly to overview framing (hiding runners whose `active_character_id` is `null`), and `AthleteGameHud` displays a centered matte-ivory Stadium **`ROUND_OVER` Summary Card** showing the round winner message (`roomData.last_action`), current medal standings, and either Host's **`Lanjut ke Ronde X+1`** button or `"Menunggu Host memulai Ronde X+1..."` for non-host players.
- While `status === 'GAME_OVER'`, `AthleteGameHud` displays the unified Stadium **`Juara Olimpiade TL 2016`** modal (preserving `StoryShareButton` and Admin `Mulai Pertandingan Baru` reset).

*(Builder calls recorded for review: (1) `ROUND_OVER` uses a dedicated Stadium summary overlay while keeping `handleFinishRound`'s existing DB reset intact; (2) `waste_compactor` and `leachate` perform pure clamped decrements without re-triggering Boost/Trap tiles to prevent infinite `#4 <-> #6` loops; (3) `leachate` targets the single leading opponent at `0 < pos < 24` with lowest `slot_number` tie-break; (4) `active_fault` auto-flips `1-3` smartly avoiding `#23`.)*

## 6. Responsive Layout, Camera & Accessibility Contracts

- **Arena Container:** `h-[calc(100dvh-96px)] sm:h-[calc(100dvh-116px)] min-h-[520px] sm:min-h-[540px] max-h-[880px] rounded-2xl overflow-hidden touch-none select-none`.
- **Camera Modes:**
  - `follow`: auto-tracks the active turn runner (`roomData.current_turn_slot`), smoothly following step-by-step during movement.
  - `overview`: fits the entire 24-tile oval stadium (`computeStadiumOverviewZoom`, clamped `[0.28, 0.84]`).
  - `free`: pointer drag (`> 6px` threshold with `setPointerCapture` / `pointerId` guard), non-passive wheel zoom (`[0.28, 1.5]`), world-bounds clamp, keyboard pan/zoom (`Arrow*`, `+`/`=`, `-`, `0` refocus), and `lastHandledFocusStampRef` guard so dragging/zooming never snaps back.
- **Mobile (`375px`–`639px`):**
  - Top-right turn card truncates long athlete names (`max-w-[96px] sm:max-w-[155px] truncate`).
  - Center-top callout/toast clears top bar cleanly (`top-[96px] sm:top-[92px]`).
  - Bottom dock stacks cleanly (`flex-col items-stretch sm:flex-row sm:items-end sm:justify-between`): `Atletmu` pill `self-start` above `self-end` Die + contextual skill button + `LEMPAR`.
- **Accessibility:** All 24 tiles and HUD controls use native `<button type="button">`, `>= 44x44px` tap targets, `:focus-visible`, `Escape` closes drawers/popovers, WCAG AA `>= 4.5:1` contrast, and `@media (prefers-reduced-motion: reduce)` disables all keyframe animations and transition durations.
