export const ISO_W = 96;
export const ISO_H = 50;

export const ATHLETE_LOOP_COORDS = {
  0: { col: 0, row: 0, dir: 'Kanan' },
  1: { col: 1, row: 0, dir: 'Kanan' },
  2: { col: 2, row: 0, dir: 'Kanan' },
  3: { col: 3, row: 0, dir: 'Kanan' },
  4: { col: 4, row: 0, dir: 'Kanan' },
  5: { col: 5, row: 0, dir: 'Kanan' },
  6: { col: 6, row: 0, dir: 'Kanan' },
  7: { col: 7, row: 0, dir: 'Turun' },
  8: { col: 7, row: 1, dir: 'Turun' },
  9: { col: 7, row: 2, dir: 'Turun' },
  10: { col: 7, row: 3, dir: 'Turun' },
  11: { col: 7, row: 4, dir: 'Turun' },
  12: { col: 7, row: 5, dir: 'Kiri' },
  13: { col: 6, row: 5, dir: 'Kiri' },
  14: { col: 5, row: 5, dir: 'Kiri' },
  15: { col: 4, row: 5, dir: 'Kiri' },
  16: { col: 3, row: 5, dir: 'Kiri' },
  17: { col: 2, row: 5, dir: 'Kiri' },
  18: { col: 1, row: 5, dir: 'Kiri' },
  19: { col: 0, row: 5, dir: 'Naik' },
  20: { col: 0, row: 4, dir: 'Naik' },
  21: { col: 0, row: 3, dir: 'Naik' },
  22: { col: 0, row: 2, dir: 'Naik' },
  23: { col: 0, row: 1, dir: 'Naik' }
};

export const ATHLETE_TILE_SHORT_NAMES = {
  0: 'Start / Finish',
  4: 'Arus Deras',
  7: 'Lumpur',
  11: 'Oksigen',
  12: 'Halfway',
  14: 'Gas Racun',
  17: 'Gravitasi',
  20: 'Retakan',
  23: 'Revisi Bab 5'
};

export const ATHLETE_PLAYER_PALETTES = [
  { pillBg: '#0369A1', pillFg: '#FFFDF9', accent: '#0284C7', label: 'P1' },
  { pillBg: '#BE123C', pillFg: '#FFFDF9', accent: '#E11D48', label: 'P2' },
  { pillBg: '#14532D', pillFg: '#FFFDF9', accent: '#15803D', label: 'P3' },
  { pillBg: '#FBBF24', pillFg: '#1C1917', accent: '#D97706', label: 'P4' }
];

export const ATHLETE_EMOTES = [
  { id: 'gas', label: 'Gaspol!', text: 'Gaspol!' },
  { id: 'salip', label: 'Permisi!', text: 'Permisi, salip!' },
  { id: 'waduh', label: 'Waduh!', text: 'Waduh, kena!' },
  { id: 'mantap', label: 'Mantap!', text: 'Mantap jiwa!' },
  { id: 'revisi', label: 'Revisi!', text: 'Awas Bab 5!' },
  { id: 'gg', label: 'GG!', text: 'GG banget!' }
];

export const ATHLETE_SKILL_VFX = {
  acid_mine: {
    color: '#B45309',
    badge: '-3 Korosi',
    title: 'Corrosive Leach',
    pattern: 'corrosive'
  },
  slurry_tailing: {
    color: '#78350F',
    badge: 'Terjebak',
    title: 'Viscous Trap',
    pattern: 'viscous'
  },
  alum_coagulant: {
    color: '#0369A1',
    badge: 'Ulang Dadu',
    title: 'Flash Flocculation',
    pattern: 'prism'
  },
  groundwater: {
    color: '#0E7490',
    badge: '+2 Arus',
    title: 'Subsurface Surge',
    pattern: 'surge'
  },
  activated_sludge: {
    color: '#047857',
    badge: '+1 Genap',
    title: 'Organic Breakdown',
    pattern: 'cluster'
  },
  clarifier_unit: {
    color: '#0F766E',
    badge: '+3 Pasti',
    title: 'Steady Settling',
    pattern: 'settling'
  },
  phytoremediation: {
    color: '#15803D',
    badge: 'Kebal Trap',
    title: 'Phyto-Immunity',
    pattern: 'shield'
  },
  dissolved_oxygen: {
    color: '#0284C7',
    badge: '+3 Aerasi',
    title: 'Oxygen Boost',
    pattern: 'aeration'
  },
  waste_compactor: {
    color: '#B45309',
    badge: 'Semua -1',
    title: 'Hydraulic Crush',
    pattern: 'crush'
  },
  biogas_methane: {
    color: '#C2410C',
    badge: '+3 Flare',
    title: 'Methane Flare',
    pattern: 'flare'
  },
  leachate: {
    color: '#4D7C0F',
    badge: 'Terdepan -2',
    title: 'Toxic Odor',
    pattern: 'odor'
  },
  compost_nutrient: {
    color: '#B45309',
    badge: 'Lempar Lagi',
    title: 'Bio-Enrichment',
    pattern: 'cycle'
  },
  active_fault: {
    color: '#A16207',
    badge: 'Balik Dadu',
    title: 'Tectonic Shift',
    pattern: 'fault'
  },
  karst_conduit: {
    color: '#0F766E',
    badge: 'Terobos Goa',
    title: 'Subterranean Passage',
    pattern: 'conduit'
  },
  mass_wasting: {
    color: '#92400E',
    badge: 'Luncur',
    title: 'Gravity Slide',
    pattern: 'slide'
  },
  magma_pressure: {
    color: '#B91C1C',
    badge: '+2 Magma',
    title: 'Magma Burst',
    pattern: 'magma'
  },
  boost: {
    color: '#0284C7',
    badge: 'Maju +2',
    title: 'Dorongan Lintasan',
    pattern: 'surge'
  },
  trap: {
    color: '#BE123C',
    badge: 'Mundur',
    title: 'Jebakan Lintasan',
    pattern: 'fault'
  }
};

export function gridToIso(row, col) {
  return {
    x: (col - row) * ISO_W,
    y: (col + row) * ISO_H
  };
}

export function getAthleteTileIsoPos(index) {
  const num = Number(index);
  const safe = !Number.isFinite(num) || num < 0 ? 0 : num >= 24 ? 0 : Math.floor(num);
  const coord = ATHLETE_LOOP_COORDS[safe] || ATHLETE_LOOP_COORDS[0];
  const { x, y } = gridToIso(coord.row, coord.col);
  return {
    x,
    y,
    row: coord.row,
    col: coord.col,
    dir: coord.dir,
    depth: coord.row + coord.col
  };
}

export function getStadiumIsoCenter() {
  return gridToIso(2.5, 3.5);
}

export function computeStadiumOverviewZoom(stageWidth, stageHeight) {
  const safeW = Math.max(320, Number(stageWidth) || 390);
  const safeH = Math.max(400, Number(stageHeight) || 640);
  const boardW = 14 * ISO_W + 180;
  const boardH = 12 * ISO_H + 180;
  const availW = safeW - (safeW <= 480 ? 36 : 120);
  const availH = safeH - 190;
  const raw = Math.min(availW / boardW, availH / boardH);
  return Math.max(0.28, Math.min(0.84, raw));
}

const RUNNER_SLOTS = {
  1: [[0, 10]],
  2: [[-33, 9], [33, 9]],
  3: [[-34, 2], [34, 2], [0, 20]],
  4: [[-34, -2], [34, -2], [-26, 18], [26, 18]]
};

export function getRunnerSlotOffset(indexInTile, totalInTile) {
  const count = Math.max(1, Math.min(4, Number(totalInTile) || 1));
  const layout = RUNNER_SLOTS[count];
  const idx = Math.max(0, Math.min(layout.length - 1, Number(indexInTile) || 0));
  const [ox, oy] = layout[idx];
  return { ox, oy };
}

export function getPlayerPalette(slotNumber) {
  const idx = Math.max(0, ((Number(slotNumber) || 1) - 1) % ATHLETE_PLAYER_PALETTES.length);
  return ATHLETE_PLAYER_PALETTES[idx];
}

// Active Fault: flip 1->6, 2->5, 3->4 unless the flipped landing hits #23 Revisi Bab 5 while raw roll avoids it
export function computeTectonicFlip(roll, currentPos) {
  const r = Number(roll) || 1;
  const pos = Math.max(0, Number(currentPos) || 0);
  if (r >= 4) return { flipped: false, finalRoll: r };
  const candidate = 7 - r;
  const rawDest = pos + r;
  const flippedDest = pos + candidate;
  if (flippedDest === 23 && rawDest !== 23) {
    return { flipped: false, finalRoll: r };
  }
  return { flipped: true, finalRoll: candidate };
}

// Mass Wasting: find furthest opponent 1..2 tiles ahead below finish line
export function findGravitySlideTarget(myPos, opponents = []) {
  const pos = Math.max(0, Number(myPos) || 0);
  const eligible = opponents.filter((opp) => {
    const oppPos = Number(opp?.position) || 0;
    return oppPos > pos && oppPos <= pos + 2 && oppPos < 24;
  });
  if (eligible.length === 0) return null;
  eligible.sort((a, b) => (b.position - a.position) || (a.slot_number - b.slot_number));
  return eligible[0];
}

// Leachate: find single leading opponent at 0 < pos < 24, tie-breaking by lowest slot_number
export function findLeadingOpponent(mySlot, players = []) {
  const opponents = players.filter((p) => {
    const pos = Number(p?.position) || 0;
    return p.slot_number !== mySlot && pos > 0 && pos < 24;
  });
  if (opponents.length === 0) return null;
  opponents.sort((a, b) => (b.position - a.position) || (a.slot_number - b.slot_number));
  return opponents[0];
}

// Waste Compactor: pure clamped -1 decrement for all opponents at 0 < pos < 24
export function computeCompactorTargets(mySlot, players = []) {
  return players
    .filter((p) => {
      const pos = Number(p?.position) || 0;
      return p.slot_number !== mySlot && pos > 0 && pos < 24;
    })
    .map((p) => ({
      id: p.id,
      slot_number: p.slot_number,
      prevPos: p.position,
      nextPos: Math.max(0, p.position - 1)
    }));
}

export function getMedalStandings(players = []) {
  return [...players].sort(
    (a, b) =>
      ((Number(b.score) || 0) - (Number(a.score) || 0)) ||
      ((Number(b.position) || 0) - (Number(a.position) || 0)) ||
      ((Number(a.slot_number) || 0) - (Number(b.slot_number) || 0))
  );
}
