import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMutationChance,
  rollMutationForPlot,
  evaluateStealAttempt,
  isQuietHoursWib,
  isSundayWib,
  getGuardStatus,
  addItemToStorage,
  getItemSellPrice,
  normalizeFeedsForToday,
  createInitialPlots,
  getPlotStage,
  formatRemainingTime
} from '../src/lib/kebunLogic.js';

test('mutation chance respects base 10%, dog mood >= 70%, friend fertilizer, and 25% cap', () => {
  assert.equal(computeMutationChance({ mood: 50, fertilized: false }), 0.10);
  assert.equal(computeMutationChance({ mood: 70, fertilized: false }), 0.15);
  assert.equal(computeMutationChance({ mood: 50, fertilized: true }), 0.20);
  assert.equal(computeMutationChance({ mood: 90, fertilized: true }), 0.25);
});

test('rollMutationForPlot returns null when roll exceeds chance and picks mutation otherwise', () => {
  assert.equal(rollMutationForPlot({ mood: 50, fertilized: false }, () => 0.99), null);
  const hit = rollMutationForPlot({ mood: 90, fertilized: true }, () => 0.01);
  assert.ok(hit && ['kristal', 'emas', 'legenda', 'mythic'].includes(hit.id));
});

test('quiet hours check covers 02:00-07:59 WIB and allows 08:00 WIB+', () => {
  // 2026-12-26 03:00 WIB = 2026-12-25 20:00 UTC
  assert.equal(isQuietHoursWib(Date.UTC(2026, 11, 25, 20, 0)), true);
  // 2026-12-26 07:59 WIB = 2026-12-26 00:59 UTC
  assert.equal(isQuietHoursWib(Date.UTC(2026, 11, 26, 0, 59)), true);
  // 2026-12-26 08:00 WIB = 2026-12-26 01:00 UTC
  assert.equal(isQuietHoursWib(Date.UTC(2026, 11, 26, 1, 0)), false);
});

test('isSundayWib detects Sunday correctly in WIB timezone', () => {
  // 2026-12-27 is Sunday in WIB (2026-12-26 17:00 UTC = 2026-12-27 00:00 WIB)
  assert.equal(isSundayWib(Date.UTC(2026, 11, 26, 17, 0)), true);
  assert.equal(isSundayWib(Date.UTC(2026, 11, 26, 16, 59)), false);
});

test('evaluateStealAttempt enforces Opsi 1 Shiba guard rules', () => {
  const daytime = Date.UTC(2026, 11, 26, 5, 0); // 12:00 WIB
  const basePlot = { idx: 0, unlocked: true, seedId: 'pumpkin', readyAt: daytime - 1000 };

  // Legenda & Mythic are 100% locked when Shiba is Siaga (no quota consumed)
  const locked = evaluateStealAttempt({
    plot: { ...basePlot, mutationId: 'mythic' },
    guardActive: true,
    alreadyStoleToday: false,
    nowMs: daytime
  });
  assert.equal(locked.status, 'locked');
  assert.equal(locked.consumeQuota, false);

  // Normal/Kristal/Emas have 50% bark chance (consumes quota)
  const barked = evaluateStealAttempt({
    plot: { ...basePlot, mutationId: 'emas' },
    guardActive: true,
    alreadyStoleToday: false,
    nowMs: daytime,
    rng: () => 0.2
  });
  assert.equal(barked.status, 'barked');
  assert.equal(barked.consumeQuota, true);

  const escaped = evaluateStealAttempt({
    plot: { ...basePlot, mutationId: 'emas' },
    guardActive: true,
    alreadyStoleToday: false,
    nowMs: daytime,
    rng: () => 0.8
  });
  assert.equal(escaped.status, 'ok');
  assert.equal(escaped.consumeQuota, true);

  // Already stole today blocks further steal attempts
  const cd = evaluateStealAttempt({
    plot: { ...basePlot, mutationId: null },
    guardActive: false,
    alreadyStoleToday: true,
    nowMs: daytime
  });
  assert.equal(cd.status, 'cooldown');
  assert.equal(cd.consumeQuota, false);
});

test('storage helpers stack matching items and calculate mutation sell prices', () => {
  let storage = [];
  storage = addItemToStorage(storage, 'tomato', null, 'Panen sendiri', 2);
  storage = addItemToStorage(storage, 'tomato', null, 'Panen sendiri', 1);
  assert.equal(storage.length, 1);
  assert.equal(storage[0].qty, 3);

  assert.equal(getItemSellPrice('pumpkin', null), 950);
  assert.equal(getItemSellPrice('pumpkin', 'mythic'), 950 * 60);
});

test('guard status and daily feed reset helpers work as expected', () => {
  const now = Date.UTC(2026, 11, 26, 5, 0);
  assert.equal(getGuardStatus(null, now).active, false);
  const active = getGuardStatus(new Date(now + 2 * 3600000).toISOString(), now);
  assert.equal(active.active, true);
  assert.equal(active.label, 'Siaga · 2j');

  const reset = normalizeFeedsForToday(2, '2026-12-25', now);
  assert.equal(reset.feedsToday, 0);
  assert.equal(reset.lastFeedDate, '2026-12-26');
});

test('initial plots unlock 6 beds and lock beds 7-9', () => {
  const plots = createInitialPlots();
  assert.equal(plots.length, 9);
  assert.equal(plots.filter((p) => p.unlocked).length, 6);
  assert.equal(plots[6].cost, 600);
  assert.equal(plots[7].cost, 1000);
  assert.equal(plots[8].cost, 1600);
  assert.equal(getPlotStage(plots[0], 1000), 0);
  assert.equal(formatRemainingTime(90 * 60000), '1j 30m');
});
