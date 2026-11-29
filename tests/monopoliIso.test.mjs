import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ISO_HALF_W,
  ISO_HALF_H,
  PLAYER_ISO_PALETTES,
  gridToIso,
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
  assert.equal(ISO_HALF_W, 86);
  assert.equal(ISO_HALF_H, 46);
  assert.deepEqual(gridToIso(10, 10), { x: 0, y: 920 });

  const start = getTileIsoPos(0);
  assert.deepEqual(start, { x: 0, y: 920, row: 10, col: 10, depth: 20 });

  const jail = getTileIsoPos(10);
  assert.deepEqual(jail, { x: -860, y: 460, row: 10, col: 0, depth: 10 });

  const sekre = getTileIsoPos(20);
  assert.deepEqual(sekre, { x: 0, y: 0, row: 0, col: 0, depth: 0 });

  const titipAbsen = getTileIsoPos(30);
  assert.deepEqual(titipAbsen, { x: 860, y: 460, row: 0, col: 10, depth: 10 });

  assert.deepEqual(getTileIsoPos(-1), getTileIsoPos(39));
  assert.deepEqual(getTileIsoPos(42), getTileIsoPos(2));
  assert.deepEqual(getTileIsoPos(null), start);
});

test('getHouseSlotOffsets returns progressive 1-4 uniform slots sorted by y and empty for 0 or 5+', () => {
  assert.deepEqual(getHouseSlotOffsets(0, 2), []);
  assert.deepEqual(getHouseSlotOffsets(-2, 2), []);
  assert.deepEqual(getHouseSlotOffsets(null, 2), []);
  assert.deepEqual(getHouseSlotOffsets(5, 2), []);
  assert.deepEqual(getHouseSlotOffsets(7, 2), []);

  assert.equal(getHouseSlotOffsets(1, 2).length, 1);
  assert.equal(getHouseSlotOffsets(2, 2).length, 2);
  assert.equal(getHouseSlotOffsets(3, 2).length, 3);

  const four = getHouseSlotOffsets(4, 2);
  assert.equal(four.length, 4);
  for (let i = 1; i < four.length; i++) {
    assert.ok(four[i].oy >= four[i - 1].oy);
  }
});

test('getPlayerIsoPalette maps all 6 player colors and falls back cleanly when missing or unknown', () => {
  const colorIds = [
    'bg-red-500',
    'bg-blue-500',
    'bg-green-500',
    'bg-yellow-400',
    'bg-purple-500',
    'bg-pink-500'
  ];
  for (const id of colorIds) {
    assert.ok(PLAYER_ISO_PALETTES[id]);
    const p = getPlayerIsoPalette(id);
    assert.ok(p.main && p.light && p.dark && p.pad && p.pillBg && p.pillFg);
  }

  const fallback = getPlayerIsoPalette(undefined);
  assert.ok(fallback.main && fallback.light && fallback.dark && fallback.pad && fallback.pillBg && fallback.pillFg);
  assert.deepEqual(getPlayerIsoPalette('unknown-color'), fallback);
  assert.equal(getPlayerIsoPalette('bg-yellow-400').pillFg, '#171513');
});

test('getIsoPawnSlotOffset and computeOverviewZoom clamp extremes cleanly', () => {
  const neg = getIsoPawnSlotOffset(-2, 0);
  assert.ok(Number.isFinite(neg.ox) && Number.isFinite(neg.oy));
  const over = getIsoPawnSlotOffset(9, 12);
  assert.ok(Number.isFinite(over.ox) && Number.isFinite(over.oy));

  const zZero = computeOverviewZoom(0, 0);
  assert.ok(zZero >= 0.24 && zZero <= 0.64);
  const zSmall = computeOverviewZoom(375, 667);
  const zLarge = computeOverviewZoom(1920, 1080);
  assert.ok(zSmall >= 0.24 && zSmall <= 0.64);
  assert.ok(zLarge >= 0.24 && zLarge <= 0.64);
  assert.ok(zLarge >= zSmall);
  assert.deepEqual(getBoardIsoCenter(), { x: 0, y: 460 });
});

test('countPlayerPropertyTiers, computePropertyRent, and rankRoomPlayers handle empty and bankrupt states', () => {
  assert.deepEqual(countPlayerPropertyTiers([], '114160001'), { land: 0, house: 0, apartment: 0 });
  assert.deepEqual(countPlayerPropertyTiers(null, '114160001'), { land: 0, house: 0, apartment: 0 });

  const props = [
    { tile_id: 1, owner_nim: 'A', upgrade_level: 0 },
    { tile_id: 3, owner_nim: 'A', upgrade_level: 3 },
    { tile_id: 5, owner_nim: 'A', upgrade_level: 5 },
    { tile_id: 6, owner_nim: 'B', upgrade_level: 2 }
  ];
  assert.deepEqual(countPlayerPropertyTiers(props, 'A'), { land: 1, house: 1, apartment: 1 });
  assert.equal(computePropertyRent(60, 0), 60);
  assert.equal(computePropertyRent(60, null), 60);
  assert.equal(computePropertyRent(60, 2), 120);
  assert.equal(computePropertyRent(60, 5), 300);
  assert.equal(computePropertyRent(60, 7), 300);

  const board = [
    { id: 1, price: 60 },
    { id: 3, price: 80 },
    { id: 5, price: 100 },
    { id: 6, price: 110 }
  ];
  const ranked = rankRoomPlayers(
    [
      { nim: 'B', nama: 'Budi', color: 'bg-blue-500', cash: 300, is_bankrupt: false },
      { nim: 'C', nama: 'Cici', color: 'bg-green-500', cash: 9999, is_bankrupt: true },
      { nim: 'A', nama: 'Ani', color: 'bg-red-500', cash: 400, is_bankrupt: false }
    ],
    props,
    board
  );
  assert.deepEqual(ranked.map((r) => r.nim), ['A', 'B', 'C']);
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[0].propCount, 3);
  assert.equal(ranked[1].rank, 2);
  assert.equal(ranked[2].rank, 3);
  assert.equal(ranked[2].is_bankrupt, true);
});

test('monopoliSfx degrades safely in Node without window or AudioContext', () => {
  assert.equal(typeof isMonopoliSoundEnabled(), 'boolean');
  assert.equal(setMonopoliSoundEnabled(false), false);
  assert.equal(isMonopoliSoundEnabled(), false);
  assert.equal(setMonopoliSoundEnabled(true), true);
  assert.equal(isMonopoliSoundEnabled(), true);
  assert.doesNotThrow(() => {
    playDiceTick();
    playPawnHop(3);
    playCashGain();
    playCashLoss();
    playBuildPop();
    playSirenAlert();
  });
});
