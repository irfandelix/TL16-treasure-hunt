// Pure game logic & constants for Kebun Sedulur 16

export const DOG_GUARD_MS = 4 * 60 * 60 * 1000; // 4 jam per makan
export const DOG_MAX_FEEDS_PER_DAY = 2; // maks 2x/hari = 8 jam
export const DOG_FEED_COST = 50;
export const DOG_INTERCEPT_CHANCE = 0.5; // 50% halau untuk biasa/kristal/emas
export const STEAL_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 1x/24 jam per teman
export const FERTILIZE_REWARD_COINS = 25;
export const SPEED_UP_MS = 20 * 60 * 1000; // -20 menit dari game portal lain

export const PROTECTED_MUTATIONS = new Set(['legenda', 'mythic']);

// Sorted strictly by price & duration: cheaper = faster, pricier = longer
export const SEEDS = [
  { id: 'tomato', name: 'Tomat Segar', time: '2 mnt', mins: 2, cost: 20, sell: 38, exp: 10 },
  { id: 'carrot', name: 'Wortel Kebun', time: '5 mnt', mins: 5, cost: 45, sell: 85, exp: 20 },
  { id: 'corn', name: 'Jagung Manis', time: '15 mnt', mins: 15, cost: 90, sell: 175, exp: 40 },
  { id: 'strawberry', name: 'Stroberi Merapi', time: '45 mnt', mins: 45, cost: 160, sell: 320, exp: 85 },
  { id: 'sunflower', name: 'Bunga Matahari', time: '2 jam', mins: 120, cost: 280, sell: 580, exp: 160 },
  { id: 'pumpkin', name: 'Labu Kampus', time: '4 jam', mins: 240, cost: 450, sell: 950, exp: 300 }
];

// Mutation tiers (multipliers shown in Cara Bermain / Gudang / Showcase, NOT in plot badge names)
export const MUTATIONS = [
  { id: 'kristal', label: 'Kristal', mult: 10, cls: 'kebun-mut-kristal', badgeBg: '#0369A1', textColor: '#FBF8F1', weight: 50 },
  { id: 'emas', label: 'Emas', mult: 15, cls: 'kebun-mut-emas', badgeBg: '#A16207', textColor: '#FBF8F1', weight: 30 },
  { id: 'legenda', label: 'Legenda', mult: 30, cls: 'kebun-mut-legenda', badgeBg: '#7E22CE', textColor: '#FBF8F1', weight: 15 },
  {
    id: 'mythic',
    label: 'Mythic',
    mult: 60,
    cls: 'kebun-mut-mythic',
    badgeBg: 'linear-gradient(135deg, #881337 0%, #9F1239 48%, #B45309 100%)',
    solidBg: '#881337',
    textColor: '#FEF3C7',
    weight: 5
  }
];

export const CROP_SPRITES = {
  tomato: '/games/kebun/tomato.webp',
  carrot: '/games/kebun/carrot.webp',
  corn: '/games/kebun/corn.webp',
  strawberry: '/games/kebun/strawberry.webp',
  sunflower: '/games/kebun/sunflower.webp',
  pumpkin: '/games/kebun/pumpkin.webp'
};

// Grid-calibrated exact soil diamond centers for farm-bg-nodog.webp (1280x720)
export const BED_POS = [
  { left: '51.0%', top: '41.8%' },
  { left: '60.8%', top: '49.8%' },
  { left: '72.4%', top: '58.8%' },
  { left: '40.6%', top: '49.6%' },
  { left: '51.0%', top: '58.8%' },
  { left: '61.6%', top: '68.4%' },
  { left: '29.0%', top: '58.6%' },
  { left: '39.6%', top: '68.2%' },
  { left: '50.8%', top: '79.0%' }
];

export const PLOT_UNLOCK_COSTS = {
  6: 600,
  7: 1000,
  8: 1600
};

export const SHIBA_HOME = { left: '19.06%', top: '82.22%' };

export function getSeedById(id) {
  return SEEDS.find((s) => s.id === id) || null;
}

export function getMutationById(id) {
  return MUTATIONS.find((m) => m.id === id) || null;
}

export function getTodayWibDate(nowMs = Date.now()) {
  const wib = new Date(nowMs + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 10);
}

export function isSundayWib(nowMs = Date.now()) {
  const wib = new Date(nowMs + 7 * 60 * 60 * 1000);
  return wib.getUTCDay() === 0;
}

// Safe hours: 02:00 - 08:00 WIB (stealing disabled)
export function isQuietHoursWib(nowMs = Date.now()) {
  const wib = new Date(nowMs + 7 * 60 * 60 * 1000);
  const hour = wib.getUTCHours();
  return hour >= 2 && hour < 8;
}

export function createInitialPlots() {
  return Array.from({ length: 9 }, (_, idx) => {
    const unlocked = idx < 6;
    const cost = unlocked ? 0 : (PLOT_UNLOCK_COSTS[idx] || 1000);
    return {
      idx,
      unlocked,
      cost,
      seedId: null,
      plantedAt: null,
      readyAt: null,
      watered: false,
      fertilized: false,
      mutationId: null
    };
  });
}

export function createInitialMissions() {
  return [
    { id: 'm1', label: 'Tanam 3 Bibit', progress: 0, goal: 3, reward: 75, claimed: false },
    { id: 'm2', label: 'Beri Pupuk Teman 2x', progress: 0, goal: 2, reward: 100, claimed: false },
    { id: 'm3', label: 'Siram / Panen 2 Tanaman', progress: 0, goal: 2, reward: 125, claimed: false }
  ];
}

export function getPlotStage(plot, nowMs = Date.now()) {
  if (!plot || !plot.unlocked || !plot.seedId) return 0;
  if (!plot.readyAt) return 2;
  return nowMs >= Number(plot.readyAt) ? 4 : 2;
}

export function formatRemainingTime(ms) {
  if (ms <= 0) return 'Panen';
  const totalMins = Math.max(1, Math.ceil(ms / 60000));
  if (totalMins >= 60) {
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return m > 0 ? `${h}j ${m}m` : `${h} jam`;
  }
  return `${totalMins} mnt`;
}

export function formatGuardLeft(ms) {
  const totalMins = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h > 0 && m > 0) return `${h}j ${m}m`;
  if (h > 0) return `${h}j`;
  return `${m}m`;
}

export function getGuardStatus(guardUntil, nowMs = Date.now()) {
  const untilMs = guardUntil ? new Date(guardUntil).getTime() : 0;
  const rem = untilMs - nowMs;
  if (Number.isFinite(rem) && rem > 0) {
    return { active: true, remainingMs: rem, label: `Siaga · ${formatGuardLeft(rem)}` };
  }
  return { active: false, remainingMs: 0, label: 'Santai' };
}

export function computeMutationChance({ mood = 0, fertilized = false } = {}) {
  let chance = 0.10; // base 10%
  if (mood >= 70) chance += 0.05; // +5% dog mood >= 70%
  if (fertilized) chance += 0.10; // +10% friend fertilizer
  return Math.min(0.25, Number(chance.toFixed(2)));
}

export function pickRandomMutation(rng = Math.random) {
  const total = MUTATIONS.reduce((sum, m) => sum + m.weight, 0);
  let r = rng() * total;
  for (const m of MUTATIONS) {
    r -= m.weight;
    if (r <= 0) return m;
  }
  return MUTATIONS[0];
}

export function rollMutationForPlot({ mood = 0, fertilized = false } = {}, rng = Math.random) {
  const chance = computeMutationChance({ mood, fertilized });
  if (rng() < chance) {
    return pickRandomMutation(rng);
  }
  return null;
}

export function computeLevelFromExp(exp = 0) {
  return Math.max(1, Math.floor(Math.max(0, exp) / 250) + 1);
}

export function addItemToStorage(storage, seedId, mutationId, from, qty = 1) {
  const list = Array.isArray(storage) ? storage.map((it) => ({ ...it })) : [];
  const normMut = mutationId || null;
  const existing = list.find(
    (it) => it.seedId === seedId && (it.mutationId || null) === normMut && it.from === from
  );
  if (existing) {
    existing.qty = (Number(existing.qty) || 0) + qty;
  } else {
    list.unshift({
      uid: `st-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      seedId,
      mutationId: normMut,
      qty,
      from
    });
  }
  return list;
}

export function getItemSellPrice(seedId, mutationId) {
  const seed = getSeedById(seedId);
  if (!seed) return 0;
  const mut = mutationId ? getMutationById(mutationId) : null;
  return mut ? seed.sell * mut.mult : seed.sell;
}

// Evaluates steal outcome against Opsi 1 guardian Shiba rules & quiet hours
export function evaluateStealAttempt({
  plot,
  guardActive = false,
  alreadyStoleToday = false,
  nowMs = Date.now(),
  rng = Math.random
}) {
  if (isQuietHoursWib(nowMs)) {
    return { status: 'quiet_hours', consumeQuota: false };
  }
  if (!plot || !plot.unlocked || !plot.seedId || getPlotStage(plot, nowMs) !== 4) {
    return { status: 'not_ready', consumeQuota: false };
  }
  const mut = plot.mutationId ? getMutationById(plot.mutationId) : null;
  if (guardActive && mut && PROTECTED_MUTATIONS.has(mut.id)) {
    return { status: 'locked', consumeQuota: false, mutation: mut };
  }
  if (alreadyStoleToday) {
    return { status: 'cooldown', consumeQuota: false };
  }
  if (guardActive && rng() < DOG_INTERCEPT_CHANCE) {
    return { status: 'barked', consumeQuota: true, mutation: mut };
  }
  return { status: 'ok', consumeQuota: true, mutation: mut };
}

export function normalizeFeedsForToday(feedsToday, lastFeedDate, nowMs = Date.now()) {
  const today = getTodayWibDate(nowMs);
  if (lastFeedDate !== today) {
    return { feedsToday: 0, lastFeedDate: today };
  }
  return { feedsToday: Math.max(0, Math.min(DOG_MAX_FEEDS_PER_DAY, Number(feedsToday) || 0)), lastFeedDate: today };
}

export function normalizeMissionsForToday(missions, missionsDate, nowMs = Date.now()) {
  const today = getTodayWibDate(nowMs);
  if (missionsDate !== today || !Array.isArray(missions) || missions.length === 0) {
    return { missions: createInitialMissions(), missionsDate: today };
  }
  return { missions: missions.map((m) => ({ ...m })), missionsDate: today };
}
