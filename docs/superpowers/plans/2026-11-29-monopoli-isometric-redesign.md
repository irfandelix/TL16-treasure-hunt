# Monopoli TL 2016 Isometric 2.5D Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 2D `11x11` gameplay view (`appState === 'game'`) in `MonopoliBoard.jsx` with a responsive 2.5D isometric camera-tracked board, Teknik Lingkungan doodle backdrop, uniform rounded 3D buildings, minimalist 3D pawns, floating HUD, real-time Broadcast emotes, Web Audio + haptic feedback, and unified action modals while keeping all existing Supabase gameplay logic intact.

**Architecture:** Split pure isometric geometry/palette/ranking math into `src/lib/monopoliIso.js` and Web Audio + haptic helpers into `src/lib/monopoliSfx.js`, render the interactive 2.5D isometric world in `src/components/MonopoliIsoScene.jsx`, render all floating HUD overlays and the 2-tab drawer (`40 Petak` + `Sultan Kampus`) in `src/components/MonopoliGameHud.jsx`, extract the styled action modals into `src/components/MonopoliActionModals.jsx`, and wire them into `src/components/MonopoliBoard.jsx` alongside a lightweight Supabase Broadcast emote channel (`monopoli_emote:${roomId}`).

**Tech Stack:** Astro 6, React 19, Tailwind CSS v4, Supabase Realtime (`postgres_changes` + `broadcast`), native Node test runner (`node --test`), zero new npm dependencies.

**Spec:** `docs/superpowers/specs/2026-11-29-monopoli-isometric-redesign-design.md`

## Global Constraints

- Zero new npm dependencies (`package.json` stays unchanged).
- Zero Supabase database schema or table contract changes (`monopoli_rooms`, `monopoli_players`, `monopoli_properties`, `monopoli_tod`, `monopoli_events`, `alumni` unchanged).
- `SoloGamePrepScreen`, `lobby`, `room`, and `result` views remain unchanged.
- All unowned property tiles render crisp white (`#FFFDF8`) with neutral stone bevels (`#D6D3CB` / `#B8B3A7`) and `#27272A` price pills; owned properties adopt the owner's bidak color across tile, pill, and buildings.
- All house blocks (`upgrade_level` 1-4) share one uniform size across 4 fixed isometric slots (`slotA..slotD`); `upgrade_level >= 5` renders 1 single tall Apartment block per tile.
- All text/background pairs meet WCAG AA `>= 4.5:1` contrast; all interactive controls meet `>= 44x44px` tap targets, use native `<button>` elements, have `:focus-visible`, support `Escape` close, and respect `prefers-reduced-motion: reduce`.
- No em dash (`—`) characters or raw decorative emoji in UI copy/chrome.

## Review Focus

1. **Out-of-range or negative `tileId` / `upgrade_level` / `slotIndex` values** (e.g., `pos = -1`, `pos = 42`, `upgrade_level = null` or `7`, `totalOnTile = 0` or `9`) must normalize cleanly without returning `NaN`, `undefined`, or throwing in `monopoliIso.js`.
2. **Unknown or unset `player.color` before a player finishes `Pilih Warna`** must resolve to a high-contrast fallback palette in `PLAYER_ISO_PALETTES` instead of crashing SVG fills.
3. **Bankrupt players with higher leftover cash or zero properties** must still rank below active players in `rankRoomPlayers` ("Sultan Kampus" leaderboard), and empty property lists must return `{ land: 0, house: 0, apartment: 0 }`.
4. **SSR / Node / restricted-audio / iOS Safari environments** (`window` or `AudioContext` or `navigator.vibrate` missing or throwing) must degrade silently in `monopoliSfx.js` with zero uncaught errors.
5. **Drag vs click disambiguation & off-screen tile clickability** in `MonopoliIsoScene.jsx`: dragging `> 6px` must pan without firing `onSelectTile`, while normal taps/clicks and keyboard `Enter`/`Space` on any of the 40 tile `<button>` elements must open tile details cleanly, and long ToD questions must scroll inside `.tod-slot-box` on `375px` phones without pushing the action button off-screen.

---

### Task 1: Isometric Math, Palettes, Net-Worth Ranking & Audio/Haptic Helpers

**Files:**
- Create: `src/lib/monopoliIso.js`
- Create: `src/lib/monopoliSfx.js`
- Test: `tests/monopoliIso.test.mjs`

**Interfaces:**
- Consumes: `getTileGridCoords(tileId)`, `normalizeTilePos(pos)` from `src/lib/monopoliMotion.js`.
- Produces (`src/lib/monopoliIso.js`):
  - `ISO_HALF_W = 86`, `ISO_HALF_H = 46`
  - `PLAYER_ISO_PALETTES` (map of `bg-red-500` | `bg-blue-500` | `bg-green-500` | `bg-yellow-400` | `bg-purple-500` | `bg-pink-500` -> `{ main, light, dark, pad, pillBg, pillFg }`)
  - `getPlayerIsoPalette(colorId)` -> `{ main, light, dark, pad, pillBg, pillFg }`
  - `gridToIso(row, col)` -> `{ x, y }`
  - `getTileIsoPos(tileId)` -> `{ x, y, row, col, depth }`
  - `getBoardIsoCenter()` -> `{ x, y }`
  - `computeOverviewZoom(viewportW, viewportH)` -> `number` (clamped `[0.24, 0.64]`)
  - `getIsoPawnSlotOffset(slotIndex, totalOnTile)` -> `{ ox, oy }`
  - `getHouseSlotOffsets(level, side)` -> `Array<{ ox, oy }>` (sorted ascending by `oy`; empty for `level <= 0` or `level >= 5`)
  - `countPlayerPropertyTiers(properties, nim)` -> `{ land, house, apartment }`
  - `computePropertyRent(baseRent, upgradeLevel)` -> `number`
  - `rankRoomPlayers(players, properties, boardData)` -> `Array<{ nim, nama, color, cash, propCount, netWorth, is_bankrupt, rank }>`
- Produces (`src/lib/monopoliSfx.js`):
  - `isMonopoliSoundEnabled()` -> `boolean`
  - `setMonopoliSoundEnabled(enabled)` -> `boolean`
  - `playDiceTick()`, `playPawnHop(stepIndex)`, `playCashGain()`, `playCashLoss()`, `playBuildPop()`, `playSirenAlert()`

- [ ] **Step 1: Write failing unit tests covering core math and Review Focus #1-#4**

Create `tests/monopoliIso.test.mjs` using `node:test` and `node:assert/strict`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getTileIsoPos,
  getBoardIsoCenter,
  computeOverviewZoom,
  getIsoPawnSlotOffset,
  getHouseSlotOffsets,
  getPlayerIsoPalette,
  countPlayerPropertyTiers,
  computePropertyRent,
  rankRoomPlayers
} from '../src/lib/monopoliIso.js';
import {
  isMonopoliSoundEnabled,
  setMonopoliSoundEnabled,
  playDiceTick,
  playPawnHop,
  playCashGain,
  playCashLoss,
  playBuildPop,
  playSirenAlert
} from '../src/lib/monopoliSfx.js';

test('getTileIsoPos normalizes out-of-range ids and preserves 11x11 corner geometry', () => {
  const start = getTileIsoPos(0);
  assert.deepEqual(start, { x: 0, y: 920, row: 10, col: 10, depth: 20 });
  const jail = getTileIsoPos(10);
  assert.deepEqual(jail, { x: -860, y: 460, row: 10, col: 0, depth: 10 });
  assert.deepEqual(getTileIsoPos(-1), getTileIsoPos(39));
  assert.deepEqual(getTileIsoPos(42), getTileIsoPos(2));
});

test('getHouseSlotOffsets returns progressive 1-4 uniform slots sorted by y and empty for 0 or 5+', () => {
  assert.deepEqual(getHouseSlotOffsets(0, 2), []);
  assert.deepEqual(getHouseSlotOffsets(5, 2), []);
  assert.equal(getHouseSlotOffsets(1, 2).length, 1);
  assert.equal(getHouseSlotOffsets(2, 2).length, 2);
  assert.equal(getHouseSlotOffsets(3, 2).length, 3);
  const four = getHouseSlotOffsets(4, 2);
  assert.equal(four.length, 4);
  for (let i = 1; i < four.length; i++) {
    assert.ok(four[i].oy >= four[i - 1].oy);
  }
});

test('getPlayerIsoPalette falls back cleanly when color is missing or unknown', () => {
  const fallback = getPlayerIsoPalette(undefined);
  assert.ok(fallback.main && fallback.pillBg && fallback.pillFg);
  assert.deepEqual(getPlayerIsoPalette('unknown-color'), fallback);
  assert.equal(getPlayerIsoPalette('bg-yellow-400').pillFg, '#171513');
});

test('getIsoPawnSlotOffset and computeOverviewZoom clamp extremes cleanly', () => {
  assert.ok(Number.isFinite(getIsoPawnSlotOffset(-2, 0).ox));
  assert.ok(Number.isFinite(getIsoPawnSlotOffset(9, 12).oy));
  const zSmall = computeOverviewZoom(375, 667);
  const zLarge = computeOverviewZoom(1920, 1080);
  assert.ok(zSmall >= 0.24 && zSmall <= 0.64);
  assert.ok(zLarge >= 0.24 && zLarge <= 0.64);
  assert.deepEqual(getBoardIsoCenter(), { x: 0, y: 460 });
});

test('countPlayerPropertyTiers, computePropertyRent, and rankRoomPlayers handle empty & bankrupt states', () => {
  assert.deepEqual(countPlayerPropertyTiers([], '114160001'), { land: 0, house: 0, apartment: 0 });
  const props = [
    { tile_id: 1, owner_nim: 'A', upgrade_level: 0 },
    { tile_id: 3, owner_nim: 'A', upgrade_level: 3 },
    { tile_id: 5, owner_nim: 'A', upgrade_level: 5 },
    { tile_id: 6, owner_nim: 'B', upgrade_level: 2 }
  ];
  assert.deepEqual(countPlayerPropertyTiers(props, 'A'), { land: 1, house: 1, apartment: 1 });
  assert.equal(computePropertyRent(60, 0), 60);
  assert.equal(computePropertyRent(60, 2), 120);
  assert.equal(computePropertyRent(60, 5), 300);

  const board = [
    { id: 1, price: 60 },
    { id: 3, price: 80 },
    { id: 5, price: 100 },
    { id: 6, price: 110 }
  ];
  const ranked = rankRoomPlayers(
    [
      { nim: 'B', nama: 'Budi', cash: 300, is_bankrupt: false },
      { nim: 'C', nama: 'Cici', cash: 9999, is_bankrupt: true },
      { nim: 'A', nama: 'Ani', cash: 400, is_bankrupt: false }
    ],
    props,
    board
  );
  assert.deepEqual(ranked.map((r) => r.nim), ['A', 'B', 'C']);
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[2].is_bankrupt, true);
});

test('monopoliSfx degrades safely in Node without window or AudioContext', () => {
  assert.equal(typeof isMonopoliSoundEnabled(), 'boolean');
  assert.equal(setMonopoliSoundEnabled(false), false);
  assert.equal(setMonopoliSoundEnabled(true), true);
  assert.doesNotThrow(() => {
    playDiceTick();
    playPawnHop(3);
    playCashGain();
    playCashLoss();
    playBuildPop();
    playSirenAlert();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/monopoliIso.test.mjs`  
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `monopoliIso.js`).

- [ ] **Step 3: Implement `src/lib/monopoliIso.js` and `src/lib/monopoliSfx.js`**

- In `src/lib/monopoliIso.js`, export all functions matching the Interfaces block above using `ISO_HALF_W = 86`, `ISO_HALF_H = 46`, WCAG AA hex palettes for all 6 bidak colors (plus neutral emerald fallback), progressive 4-slot offsets (`slotA=[0,-25.6]`, `slotB=[-24,-12.8]`, `slotC=[24,-12.8]`, `slotD=[0,0]`), and active-before-bankrupt `rankRoomPlayers`.
- In `src/lib/monopoliSfx.js`, implement lazy `AudioContext` synth tones (`tick`, `hop`, `gain`, `loss`, `build`, `siren`), `localStorage` key `'monopoli_sfx_enabled'`, and safe `navigator.vibrate` (skipped when muted or `prefers-reduced-motion: reduce`).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/monopoliIso.test.mjs`  
Expected: PASS (all 6 tests green).

- [ ] **Step 5: Commit**

```bash
git add src/lib/monopoliIso.js src/lib/monopoliSfx.js tests/monopoliIso.test.mjs
git commit -m "feat(monopoli): add isometric projection helpers and Web Audio SFX"
```

---

### Task 2: Isometric 2.5D Board Scene (`MonopoliIsoScene.jsx`) & Scoped CSS Animations

**Files:**
- Create: `src/components/MonopoliIsoScene.jsx`
- Modify: `src/styles/global.css` (append `.mono-iso-*` keyframes & `prefers-reduced-motion` entries)

**Interfaces:**
- Consumes: `src/lib/monopoliIso.js` (`getTileIsoPos`, `getBoardIsoCenter`, `computeOverviewZoom`, `getIsoPawnSlotOffset`, `getHouseSlotOffsets`, `getPlayerIsoPalette`).
- Produces (`src/components/MonopoliIsoScene.jsx`):
  - Default export `MonopoliIsoScene({ boardData, players, properties, currentNim, getDisplayPos, pawnMotion, selectedTileId, stepHighlight, popBuildTileId, activeEmotes, cashFloat, cameraMode, focusTileId, onCameraModeChange, onSelectTile, children })`
  - Named export `MonopoliBuildingPreview({ level, colorId, size })` (reusable chunky rounded 3D house/apartment SVG block for `Propertiku` and `Beli`/`Upgrade` modals!)
  - Named export `MonopoliMiniPawnIcon({ colorId, active, bankrupt })` (reusable minimalist 3D pawn SVG for top-left Player Bar!)

- [ ] **Step 1: Add isometric keyframes and reduced-motion rules to `src/styles/global.css`**

Add `.mono-iso-camera`, `.mono-iso-pawn`, `.mono-iso-hop-a/b`, `.mono-iso-swoop`, `.mono-iso-build-pop`, `.mono-iso-cash-float`, `.mono-iso-emote-float`, `.mono-iso-toast-in`, `.mono-iso-die-roll`, and include all new classes in the existing `@media (prefers-reduced-motion: reduce)` block.

- [ ] **Step 2: Create `src/components/MonopoliIsoScene.jsx`**

Implement:
- Full-bleed deep-forest arena container (`h-[calc(100dvh-116px)] min-h-[540px] max-h-[880px]` desktop, `h-[calc(100dvh-96px)] min-h-[520px]` mobile, `rounded-2xl overflow-hidden touch-none select-none relative`).
- Seamless Teknik Lingkungan 2016 Doodle Wallpaper SVG `<pattern>` (`#86EFAC` opacity `0.11`: Erlenmeyer flask, leaf, water drop/`H2O`, wind turbine, recycle arrows, K3 helmet, solar panel, globe, pine, tiny dice, `TL'16`).
- Smooth GPU camera controller (`translate3d` + `scale`) supporting `follow` (tracks `focusTileId` automatically), `overview` (`computeOverviewZoom`), `free` (pointer drag pan with `> 6px` drag threshold so clicks never trigger during drag + keyboard arrow pan / `+/-` zoom / `0` refocus), and `ResizeObserver` for responsive recentering.
- 40 native `<button type="button">` isometric tiles sorted by `depth`, with crisp white unowned slabs + neutral stone bevels + `#27272A` price pills, owner-tinted owned slabs, dark charcoal + orange siren on `#10 RUANG INTEROGASI`, safe inner-diamond text (`top: 42%` empty / `49%` occupied), step-trail & land-ripple highlights.
- Uniform 4-slot chunky rounded 3D houses (`level 1-4`) and single tall rounded Apartment block (`level 5`) with `build-pop` animation.
- Minimalist 3D standing pawns colored by `getPlayerIsoPalette(p.color)`, active gold chevron pointer, floating emote bubbles, and floating `+Rp`/`-Rp` cash delta above local player pawn.
- Renders `children` inside an overlay HUD layer so `MonopoliGameHud` sits cleanly on top of the arena.

- [ ] **Step 3: Verify production build compiles cleanly**

Run: `npm run build`  
Expected: Exit code 0, zero JSX/CSS syntax errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/MonopoliIsoScene.jsx src/styles/global.css
git commit -m "feat(monopoli): add 2.5D isometric board scene with TL16 doodle backdrop"
```

---

### Task 3: Floating Responsive HUD (`MonopoliGameHud.jsx`) & Unified Action Modals (`MonopoliActionModals.jsx`)

**Files:**
- Create: `src/components/MonopoliGameHud.jsx`
- Create: `src/components/MonopoliActionModals.jsx`

**Interfaces:**
- Consumes: `PlayerAvatar`, `InviteLinkButton`, `MonopoliBuildingPreview`, `MonopoliMiniPawnIcon`, `countPlayerPropertyTiers`, `rankRoomPlayers`, `computePropertyRent`, `getPlayerIsoPalette`.
- Produces (`src/components/MonopoliGameHud.jsx`):
  - Default export `MonopoliGameHud({ roomId, connectionStatus, boardData, players, properties, currentUser, myState, getPlayerAvatarConfig, getDisplayPos, focusPlayerNim, cameraMode, onFocusPlayer, onRefocusMe, onToggleOverview, soundEnabled, onToggleSound, onSendEmote, activeEmotes, opponentActivity, onPeekOpponent, eventToast, selectedInfo, onSelectTile, onCloseSelectedTile, onBuySelectedTile, onOpenAssets, onDeclareBankrupt, dice, isRolling, isAnimating, journeyIdx, journeyTotal, rollCooldownSec, hasPendingActionModal, onRollDice })`
- Produces (`src/components/MonopoliActionModals.jsx`):
  - Default export `MonopoliActionModals({ boardData, players, properties, currentUser, myState, playerColorOptions, showColorModal, onSelectColor, showAssetsModal, onCloseAssets, onSellProperty, showUpgradeModal, onCloseUpgrade, onUpgradeProperty, showBuyModal, onCloseBuy, onBuyProperty, activeTile, activeProp, showToD, todType, todQuestion, isSpinning, spinningText, onStartSpin, onStopSpin, onCloseToD, showEventCard, activeCard, onCloseEventCard })`

- [ ] **Step 1: Create `src/components/MonopoliGameHud.jsx`**

Implement responsive HUD matching the approved prototype & spec (Desktop, Tablet `681-1024px`, Mobile `<= 680px`):
- Top-left: `#roomId` badge, live status / connection warning, 2-6 player strip (`MonopoliMiniPawnIcon`, click to peek, remote emote badge), and clickable opponent activity mini-ticker (`"Naufal -> RM Anggrek"`).
- Top-right: Deep emerald-gold card with `PlayerAvatar` (Opeeps avatar), player name, 1-line `Rp Xk` cash (`whitespace-nowrap`), and bankrupt / skip badge when active.
- Center-top: 3-second `eventToast` banner + `Kembali ke Pionku` button when `cameraMode !== 'follow'`.
- Right rail (4 vertical `>= 44px` buttons): `Emote` (opens 6-reaction picker: `Gas!`, `Sultan`, `Ampun!`, `Ngakak`, `Waduh`, `Mantap`), `Peta`/`Fokus`, `Suara`/`Bisukan`, `Petak` (opens 2-tab Drawer: **Daftar 40 Petak** with search + **Sultan Kampus** net-worth mini leaderboard, plus `InviteLinkButton` & `Menyerah`).
- Bottom-left: `Propertiku` widget (`Rumah xN`, `Tanah xN`, `Apartemen xN`) using `MonopoliBuildingPreview`, clicking opens `onOpenAssets`.
- Bottom-right/bottom: Clean **2-Dice Roller strip** (no `= N` chip) + chunky 3D gold **`GO`** button covering all 7 states (`GO`, `LEWATI`, `...`, `s/total`, `Nd`, `AKSI`, `KALAH`).
- Floating selected tile popover with close button (`>= 44px`), owner/rent/building details, and contextual `Beli Properti Ini` button.

- [ ] **Step 2: Create `src/components/MonopoliActionModals.jsx`**

Implement unified Deep Forest + Warm Ivory + Gold game-styled modals for all 6 existing flows:
- `Pilih Warna` (6 bidak colors with taken-by disabled state).
- `Aset Properti` (owned list + `Jual (+Xk)` + clear empty state).
- `Beli Properti` (zone/price/base rent + `Beli Properti` / `Lewati`).
- `Upgrade Properti` (3D `MonopoliBuildingPreview` of next level + Before → After rent comparison + cost).
- `Truth or Dare (Lab Lingkungan)` (header with Erlenmeyer SVG emblem, chunky 3D `Jujur` / `Berani` buttons, spinning dark slot box + `Berhenti & Buka Kartu`, scrollable revealed card + `Selesai & Lanjutkan`).
- `Kartu Event` (`Dana Umum` / `Kesempatan` styled parchment card + `Mengerti`).

- [ ] **Step 3: Verify production build compiles cleanly**

Run: `npm run build`  
Expected: Exit code 0.

- [ ] **Step 4: Commit**

```bash
git add src/components/MonopoliGameHud.jsx src/components/MonopoliActionModals.jsx
git commit -m "feat(monopoli): add floating HUD, Sultan Kampus drawer, and unified action modals"
```

---

### Task 4: Wire Isometric Arena & Broadcast Emotes Into `MonopoliBoard.jsx`, Verify & Push

**Files:**
- Modify: `src/components/MonopoliBoard.jsx`

**Interfaces:**
- Consumes: `MonopoliIsoScene`, `MonopoliGameHud`, `MonopoliActionModals`, `monopoliSfx.js`, `monopoliIso.js`.
- Produces: Complete drop-in replacement of `appState === 'game'` render tree + Supabase Broadcast channel `monopoli_emote:${currentRoom.id}` + SFX/haptic/cash-delta/toast/build-pop triggers, keeping `SoloGamePrepScreen`, `lobby`, `room`, `result`, and all DB transactions untouched.

- [ ] **Step 1: Wire Broadcast Emotes, SFX/Haptics, Toast, Cash Delta, Opponent Activity & Build Pop in `src/components/MonopoliBoard.jsx`**

- Subscribe to `supabase.channel(\`monopoli_emote:\${currentRoom.id}\`, { config: { broadcast: { self: true } } })` on event `'emote'`; throttle sends to 1.5s; auto-clear each player's emote after 2.4s.
- Track `prevCashRef` on local `myState.cash` to automatically emit floating `+Rp`/`-Rp` cash pop-up and `playCashGain()` / `playCashLoss()` (including when receiving rent from another player!).
- Trigger `playDiceTick()` during roll ticks, `playPawnHop(i)` on each step, `playBuildPop()` + `popBuildTileId` on buy/upgrade, `playSirenAlert()` on landing at `#30 Titip Absen`.
- Track `opponentActivity` (`{ nim, nama, tileId, tileName, ts }`) whenever a remote player's position updates in `loadGameData` (auto-clears after 6s).
- Trigger 3-second `eventToast` on significant messages (`myState.last_message` changes, buy, upgrade, sell, Titip Absen, START).
- Replace the `appState === 'game'` return JSX with `<MonopoliIsoScene ...><MonopoliGameHud ... /><MonopoliActionModals ... /></MonopoliIsoScene>` (removing unused old 2D board grid helpers like `MonopoliDice`, `getTextStyle`, `isBoardZoomed`, `renderTileInfoPanel`, `tileSearch`).

- [ ] **Step 2: Run unit tests and full Astro production build**

Run:
```bash
node --test tests/monopoliIso.test.mjs
npm run build
```
Expected: All tests PASS and `npm run build` exits 0 with zero errors.

- [ ] **Step 3: Commit spec, plan, and `MonopoliBoard.jsx` integration, then push to `origin/main`**

```bash
git add docs/superpowers/specs/2026-11-29-monopoli-isometric-redesign-design.md docs/superpowers/plans/2026-11-29-monopoli-isometric-redesign.md src/components/MonopoliBoard.jsx
git commit -m "feat(monopoli): wire 2.5D isometric board, HUD, emotes, SFX, and modals"
git push origin main
```
