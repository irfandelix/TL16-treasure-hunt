import { getTileGridCoords, normalizeTilePos } from './monopoliMotion.js';

export const ISO_HALF_W = 86;
export const ISO_HALF_H = 46;

const FALLBACK_ISO_PALETTE = {
  main: '#10B981',
  light: '#6EE7B7',
  dark: '#047857',
  pad: '#D1FAE5',
  pillBg: '#14532D',
  pillFg: '#FFFFFF'
};

export const PLAYER_ISO_PALETTES = {
  'bg-red-500': {
    main: '#EF4444',
    light: '#FCA5A5',
    dark: '#B91C1C',
    pad: '#FEE2E2',
    pillBg: '#B91C1C',
    pillFg: '#FFFFFF'
  },
  'bg-blue-500': {
    main: '#3B82F6',
    light: '#93C5FD',
    dark: '#1D4ED8',
    pad: '#DBEAFE',
    pillBg: '#1D4ED8',
    pillFg: '#FFFFFF'
  },
  'bg-green-500': {
    main: '#10B981',
    light: '#6EE7B7',
    dark: '#047857',
    pad: '#D1FAE5',
    pillBg: '#14532D',
    pillFg: '#FFFFFF'
  },
  'bg-yellow-400': {
    main: '#F59E0B',
    light: '#FDE68A',
    dark: '#B45309',
    pad: '#FEF3C7',
    pillBg: '#FBBF24',
    pillFg: '#171513'
  },
  'bg-purple-500': {
    main: '#8B5CF6',
    light: '#C4B5FD',
    dark: '#6D28D9',
    pad: '#EDE9FE',
    pillBg: '#6D28D9',
    pillFg: '#FFFFFF'
  },
  'bg-pink-500': {
    main: '#EC4899',
    light: '#F9A8D4',
    dark: '#BE185D',
    pad: '#FCE7F3',
    pillBg: '#BE185D',
    pillFg: '#FFFFFF'
  }
};

export const getPlayerIsoPalette = (colorId) => {
  if (typeof colorId === 'string' && PLAYER_ISO_PALETTES[colorId]) {
    return PLAYER_ISO_PALETTES[colorId];
  }
  return FALLBACK_ISO_PALETTE;
};

export const gridToIso = (row, col) => {
  const r = Number.isFinite(Number(row)) ? Number(row) : 0;
  const c = Number.isFinite(Number(col)) ? Number(col) : 0;
  return {
    x: (c - r) * ISO_HALF_W,
    y: (c + r) * ISO_HALF_H
  };
};

export const getTileIsoPos = (tileId) => {
  const normalized = normalizeTilePos(tileId);
  const { row, col } = getTileGridCoords(normalized);
  const { x, y } = gridToIso(row, col);
  return { x, y, row, col, depth: row + col };
};

export const getBoardIsoCenter = () => gridToIso(5, 5);

export const computeOverviewZoom = (viewportW, viewportH) => {
  const w = Math.max(240, Number(viewportW) || 375);
  const h = Math.max(280, Number(viewportH) || 640);
  const boardW = 20 * ISO_HALF_W + 260;
  const boardH = 20 * ISO_HALF_H + 260;
  const availW = Math.max(160, w - (w <= 680 ? 52 : 130));
  const availH = Math.max(180, h - (w <= 680 ? 190 : 220));
  const raw = Math.min(availW / boardW, availH / boardH);
  return Math.max(0.24, Math.min(0.64, Number(raw.toFixed(3))));
};

const ISO_PAWN_SLOTS = {
  1: [{ ox: 0, oy: -21 }],
  2: [
    { ox: -18, oy: -24 },
    { ox: 18, oy: -18 }
  ],
  3: [
    { ox: -22, oy: -25 },
    { ox: 0, oy: -15 },
    { ox: 22, oy: -23 }
  ],
  4: [
    { ox: -22, oy: -28 },
    { ox: 22, oy: -26 },
    { ox: -14, oy: -13 },
    { ox: 16, oy: -12 }
  ],
  5: [
    { ox: -28, oy: -28 },
    { ox: 0, oy: -31 },
    { ox: 28, oy: -28 },
    { ox: -16, oy: -14 },
    { ox: 16, oy: -14 }
  ],
  6: [
    { ox: -30, oy: -28 },
    { ox: 0, oy: -32 },
    { ox: 30, oy: -28 },
    { ox: -24, oy: -14 },
    { ox: 0, oy: -12 },
    { ox: 24, oy: -14 }
  ]
};

export const getIsoPawnSlotOffset = (slotIndex = 0, totalOnTile = 1) => {
  const total = Math.max(1, Math.min(6, Math.floor(Number(totalOnTile) || 1)));
  const layout = ISO_PAWN_SLOTS[total] || ISO_PAWN_SLOTS[6];
  const idx = Math.max(0, Math.min(layout.length - 1, Math.floor(Number(slotIndex) || 0)));
  return layout[idx];
};

const HOUSE_SX = 24;
const HOUSE_SY = 12.8;
const SLOT_A = { ox: 0, oy: -2 * HOUSE_SY };
const SLOT_B = { ox: -HOUSE_SX, oy: -HOUSE_SY };
const SLOT_C = { ox: HOUSE_SX, oy: -HOUSE_SY };
const SLOT_D = { ox: 0, oy: 0 };

export const getHouseSlotOffsets = (level, side = 2) => {
  const lvl = Math.floor(Number(level) || 0);
  if (lvl <= 0 || lvl >= 5) return [];

  const alongUpRight = side === 2 || side === 4;
  let slots;
  if (lvl === 1) {
    slots = [SLOT_A];
  } else if (lvl === 2) {
    slots = alongUpRight ? [SLOT_A, SLOT_B] : [SLOT_A, SLOT_C];
  } else if (lvl === 3) {
    slots = [SLOT_A, SLOT_B, SLOT_C];
  } else {
    slots = [SLOT_A, SLOT_B, SLOT_C, SLOT_D];
  }

  return slots.slice().sort((a, b) => a.oy - b.oy);
};

export const countPlayerPropertyTiers = (properties, nim) => {
  if (!Array.isArray(properties) || !nim) {
    return { land: 0, house: 0, apartment: 0 };
  }
  let land = 0;
  let house = 0;
  let apartment = 0;

  for (const prop of properties) {
    if (!prop || prop.owner_nim !== nim) continue;
    const lvl = Number(prop.upgrade_level) || 0;
    if (lvl >= 5) apartment += 1;
    else if (lvl > 0) house += 1;
    else land += 1;
  }
  return { land, house, apartment };
};

export const computePropertyRent = (baseRent, upgradeLevel = 0) => {
  const base = Math.max(0, Number(baseRent) || 0);
  const lvl = Math.max(0, Math.floor(Number(upgradeLevel) || 0));
  const mult = lvl >= 5 ? 5 : 1 + lvl * 0.5;
  return Math.floor(base * mult);
};

export const rankRoomPlayers = (players, properties, boardData) => {
  const safePlayers = Array.isArray(players) ? players : [];
  const safeProps = Array.isArray(properties) ? properties : [];
  const priceByTileId = new Map();
  if (Array.isArray(boardData)) {
    for (const tile of boardData) {
      if (tile && tile.id !== undefined) {
        priceByTileId.set(tile.id, Number(tile.price) || 0);
      }
    }
  }

  const propStatsByNim = new Map();
  for (const prop of safeProps) {
    if (!prop || !prop.owner_nim) continue;
    const cur = propStatsByNim.get(prop.owner_nim) || { count: 0, assetValue: 0 };
    const basePrice = priceByTileId.get(prop.tile_id) || 0;
    const lvl = Math.max(0, Math.floor(Number(prop.upgrade_level) || 0));
    cur.count += 1;
    cur.assetValue += basePrice + Math.floor(basePrice * 0.5) * lvl;
    propStatsByNim.set(prop.owner_nim, cur);
  }

  const enriched = safePlayers.map((p) => {
    const cash = Math.max(0, Number(p.cash) || 0);
    const stats = propStatsByNim.get(p.nim) || { count: 0, assetValue: 0 };
    const isBankrupt = Boolean(p.is_bankrupt);
    return {
      nim: p.nim,
      nama: p.nama || p.nim || 'Pemain',
      color: p.color || '',
      cash,
      propCount: stats.count,
      netWorth: isBankrupt ? 0 : cash + stats.assetValue,
      is_bankrupt: isBankrupt
    };
  });

  enriched.sort((a, b) => {
    if (a.is_bankrupt !== b.is_bankrupt) return a.is_bankrupt ? 1 : -1;
    if (b.netWorth !== a.netWorth) return b.netWorth - a.netWorth;
    if (b.cash !== a.cash) return b.cash - a.cash;
    return String(a.nama).localeCompare(String(b.nama));
  });

  return enriched.map((row, idx) => ({ ...row, rank: idx + 1 }));
};
