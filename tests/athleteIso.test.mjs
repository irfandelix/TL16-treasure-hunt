import test from 'node:test';
import assert from 'node:assert/strict';

import { ATHLETE_CHARACTERS, TRACK_TILES } from '../src/data/athleteCharacters.js';
import {
  ISO_W,
  ISO_H,
  gridToIso,
  getAthleteTileIsoPos,
  getStadiumIsoCenter,
  computeStadiumOverviewZoom,
  getRunnerSlotOffset,
  ATHLETE_PLAYER_PALETTES,
  ATHLETE_SKILL_VFX,
  computeTectonicFlip,
  findGravitySlideTarget,
  findLeadingOpponent,
  computeCompactorTargets,
  getMedalStandings
} from '../src/lib/athleteIso.js';
import {
  isAthleteSfxEnabled,
  setAthleteSfxEnabled,
  playDiceTick,
  playRunnerStep,
  playBoostSurge,
  playTrapHit,
  playSkillTrigger,
  playFinishFanfare
} from '../src/lib/athleteSfx.js';

test('gridToIso and getAthleteTileIsoPos project 24-tile loop cleanly and clamp bounds', () => {
  assert.deepEqual(gridToIso(0, 0), { x: 0, y: 0 });
  assert.deepEqual(gridToIso(0, 1), { x: ISO_W, y: ISO_H });
  assert.deepEqual(gridToIso(1, 0), { x: -ISO_W, y: ISO_H });

  const start = getAthleteTileIsoPos(0);
  assert.equal(start.x, 0);
  assert.equal(start.y, 0);
  assert.equal(start.dir, 'Kanan');
  assert.equal(start.depth, 0);

  // Tile 24 (finished) maps cleanly back to Start/Finish tile 0
  const finished = getAthleteTileIsoPos(24);
  assert.deepEqual(finished, start);

  // Negative index clamps to 0
  assert.deepEqual(getAthleteTileIsoPos(-3), start);

  // Halfway tile #12 sits at bottom corner (row 5, col 7)
  const halfway = getAthleteTileIsoPos(12);
  assert.equal(halfway.row, 5);
  assert.equal(halfway.col, 7);
  assert.equal(halfway.depth, 12);

  // Overview center & zoom clamp within [0.28, 0.84]
  const center = getStadiumIsoCenter();
  assert.equal(typeof center.x, 'number');
  assert.equal(typeof center.y, 'number');
  const mobileZoom = computeStadiumOverviewZoom(375, 667);
  const desktopZoom = computeStadiumOverviewZoom(1440, 900);
  assert.ok(mobileZoom >= 0.28 && mobileZoom <= 0.84);
  assert.ok(desktopZoom >= 0.28 && desktopZoom <= 0.84);
  assert.ok(desktopZoom >= mobileZoom);
});

test('getRunnerSlotOffset dead-centers solo runner and separates 2..4 runners side-by-side', () => {
  assert.deepEqual(getRunnerSlotOffset(0, 1), { ox: 0, oy: 10 });

  const pairA = getRunnerSlotOffset(0, 2);
  const pairB = getRunnerSlotOffset(1, 2);
  assert.ok(pairA.ox < 0 && pairB.ox > 0);
  assert.equal(pairA.oy, pairB.oy);

  const quad = [0, 1, 2, 3].map((i) => getRunnerSlotOffset(i, 4));
  const uniqueKeys = new Set(quad.map((q) => `${q.ox},${q.oy}`));
  assert.equal(uniqueKeys.size, 4);

  // Player palettes exist for all 4 slots
  assert.equal(ATHLETE_PLAYER_PALETTES.length, 4);
});

test('ATHLETE_SKILL_VFX covers all 16 characters plus boost and trap', () => {
  assert.equal(ATHLETE_CHARACTERS.length, 16);
  for (const ch of ATHLETE_CHARACTERS) {
    const fx = ATHLETE_SKILL_VFX[ch.id];
    assert.ok(fx, `Missing VFX config for ${ch.id}`);
    assert.ok(fx.color && fx.color.startsWith('#'), `Invalid color for ${ch.id}`);
    assert.ok(fx.badge && fx.badge.length > 0, `Missing badge for ${ch.id}`);
    assert.ok(fx.title && fx.title.length > 0, `Missing title for ${ch.id}`);
    assert.ok(fx.pattern && fx.pattern.length > 0, `Missing pattern for ${ch.id}`);
  }
  assert.ok(ATHLETE_SKILL_VFX.boost);
  assert.ok(ATHLETE_SKILL_VFX.trap);
});

test('computeTectonicFlip flips 1-3 smartly and avoids #23 Revisi Bab 5', () => {
  assert.deepEqual(computeTectonicFlip(1, 2), { flipped: true, finalRoll: 6 });
  assert.deepEqual(computeTectonicFlip(2, 5), { flipped: true, finalRoll: 5 });
  assert.deepEqual(computeTectonicFlip(3, 10), { flipped: true, finalRoll: 4 });
  assert.deepEqual(computeTectonicFlip(4, 10), { flipped: false, finalRoll: 4 });
  assert.deepEqual(computeTectonicFlip(6, 10), { flipped: false, finalRoll: 6 });

  // At tile 17, rolling 1 would flip to 6 -> landing squarely on #23 Revisi Bab 5 (-4), so skip flip
  assert.deepEqual(computeTectonicFlip(1, 17), { flipped: false, finalRoll: 1 });
  // At tile 18, rolling 2 flips to 5 -> lands on #23, so skip flip
  assert.deepEqual(computeTectonicFlip(2, 18), { flipped: false, finalRoll: 2 });
  // At tile 19, rolling 1 flips to 6 -> 25 (>=24 FINISH!), so DO flip!
  assert.deepEqual(computeTectonicFlip(1, 19), { flipped: true, finalRoll: 6 });
});

test('findGravitySlideTarget selects furthest eligible opponent within +1..+2 below finish', () => {
  const opps = [
    { id: 'a', slot_number: 2, position: 5 },
    { id: 'b', slot_number: 3, position: 6 },
    { id: 'c', slot_number: 4, position: 9 }
  ];
  assert.equal(findGravitySlideTarget(4, opps)?.id, 'b');
  assert.equal(findGravitySlideTarget(5, opps)?.id, 'b');
  assert.equal(findGravitySlideTarget(1, opps), null);
  // Cannot slide onto finished player at 24
  assert.equal(findGravitySlideTarget(22, [{ id: 'f', slot_number: 2, position: 24 }]), null);
});

test('findLeadingOpponent and computeCompactorTargets respect 0 < pos < 24 and slot tie-break', () => {
  const players = [
    { id: 'p1', slot_number: 1, position: 4 },
    { id: 'p2', slot_number: 2, position: 15 },
    { id: 'p3', slot_number: 3, position: 15 },
    { id: 'p4', slot_number: 4, position: 24 } // already finished, excluded
  ];
  // Tie at position 15 breaks to lowest slot_number (slot 2)
  assert.equal(findLeadingOpponent(1, players)?.id, 'p2');
  // Opponents at pos 0 are excluded
  assert.equal(findLeadingOpponent(1, [{ id: 'p1', slot_number: 1, position: 2 }, { id: 'p2', slot_number: 2, position: 0 }]), null);

  const compactor = computeCompactorTargets(1, players);
  assert.deepEqual(compactor, [
    { id: 'p2', slot_number: 2, prevPos: 15, nextPos: 14 },
    { id: 'p3', slot_number: 3, prevPos: 15, nextPos: 14 }
  ]);
});

test('getMedalStandings sorts by score desc, then position desc, then slot asc', () => {
  const sorted = getMedalStandings([
    { id: 'a', slot_number: 3, score: 5, position: 10 },
    { id: 'b', slot_number: 1, score: 5, position: 12 },
    { id: 'c', slot_number: 2, score: 10, position: 2 },
    { id: 'd', slot_number: 4, score: 5, position: 12 }
  ]);
  assert.deepEqual(sorted.map((p) => p.id), ['c', 'b', 'd', 'a']);
});

test('TRACK_TILES boost and trap destinations never ping-pong or chain into another boost/trap', () => {
  const byIdx = new Map(TRACK_TILES.map((t) => [t.index, t]));
  for (const tile of TRACK_TILES) {
    if (tile.type === 'boost') {
      const dest = byIdx.get(tile.index + 2);
      assert.ok(dest, `Missing destination for boost tile #${tile.index}`);
      assert.notEqual(dest.type, 'trap', `Boost #${tile.index} must not land on trap #${dest.index}`);
      assert.notEqual(dest.type, 'boost', `Boost #${tile.index} must not chain into boost #${dest.index}`);
    } else if (tile.type === 'trap') {
      const dest = byIdx.get(Math.max(0, tile.index - (tile.penalty || 2)));
      assert.ok(dest, `Missing destination for trap tile #${tile.index}`);
      assert.notEqual(dest.type, 'boost', `Trap #${tile.index} must not land on boost #${dest.index}`);
      assert.notEqual(dest.type, 'trap', `Trap #${tile.index} must not chain into trap #${dest.index}`);
    }
  }
});

test('athleteSfx functions are SSR-safe in Node', () => {
  assert.equal(typeof isAthleteSfxEnabled(), 'boolean');
  assert.doesNotThrow(() => {
    setAthleteSfxEnabled(true);
    playDiceTick();
    playRunnerStep(2, true);
    playBoostSurge();
    playTrapHit();
    playSkillTrigger('clarifier_unit');
    playFinishFanfare();
  });
});
