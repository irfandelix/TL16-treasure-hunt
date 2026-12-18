export const SKIP_VOTE_VALUE = '__SKIP__';

export const DK_ROLE_META = {
  DOSEN_KILLER: {
    id: 'DOSEN_KILLER',
    name: 'Dosen Killer',
    team: 'Kubu Penyamar',
    accent: '#9F1239',
    desc: 'Setiap malam pilih 1 mahasiswa untuk diberi nilai E (DO). Gunakan obrolan rahasia malam hari untuk menyepakati target bersama rekan Dosen Killer.'
  },
  INTEL: {
    id: 'INTEL',
    name: 'Mahasiswa Intel',
    team: 'Kubu Mahasiswa',
    accent: '#14532D',
    desc: 'Setiap siang menerima 3 nama kandidat: 1 di antaranya pasti Dosen Killer aktif, 2 lainnya mahasiswa biasa. Arahkan sidang tanpa mudah terbaca.'
  },
  AHLI: {
    id: 'AHLI',
    name: 'Mahasiswa Ahli',
    team: 'Kubu Mahasiswa',
    accent: '#14532D',
    desc: 'Setiap malam pilih 1 teman untuk dilindungi nilainya. Jika cocok dengan target Dosen Killer malam itu, ia lolos dari ancaman DO.'
  },
  UPTODATE: {
    id: 'UPTODATE',
    name: 'Mahasiswa Uptodate',
    team: 'Kubu Mahasiswa',
    accent: '#B45309',
    desc: 'Punya perlindungan otomatis dari nilai E khusus pada Malam ke-1. Mulai ronde ke-2 bermain seperti mahasiswa biasa.'
  },
  BIASA: {
    id: 'BIASA',
    name: 'Mahasiswa Biasa',
    team: 'Kubu Mahasiswa',
    accent: '#14532D',
    desc: 'Tidak ada aksi malam hari, namun suaramu saat diskusi dan pemungutan suara siang paling menentukan untuk mengeluarkan Dosen Killer.'
  },
  PENONTON: {
    id: 'PENONTON',
    name: 'Penonton',
    team: 'Mode Penonton',
    accent: '#57534E',
    desc: 'Kamu bergabung setelah kelas dimulai sehingga memantau jalannya sidang sebagai penonton.'
  }
};

export function getRoleMeta(role) {
  return DK_ROLE_META[role] || DK_ROLE_META.BIASA;
}

/* Matte academic palette matching Monopoli sculpted pawns */
const DK_PAWN_PALETTES = [
  { light: '#34D399', main: '#14532D', dark: '#0B331B' },
  { light: '#FDA4AF', main: '#BE123C', dark: '#6E0A24' },
  { light: '#93C5FD', main: '#1D4ED8', dark: '#172554' },
  { light: '#FCD34D', main: '#B45309', dark: '#78350F' },
  { light: '#5EEAD4', main: '#0F766E', dark: '#134E4A' },
  { light: '#CBD5E1', main: '#475569', dark: '#1E293B' },
  { light: '#FDBA74', main: '#C2410C', dark: '#7C2D12' },
  { light: '#A7F3D0', main: '#047857', dark: '#064E3B' }
];

export function getDkPawnPalette(nim, fallbackIndex = 0) {
  if (!nim) return DK_PAWN_PALETTES[Math.abs(fallbackIndex) % DK_PAWN_PALETTES.length];
  let hash = 0;
  const str = String(nim);
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return DK_PAWN_PALETTES[hash % DK_PAWN_PALETTES.length];
}

export function getPlayerShortName(nama, isMe = false) {
  if (isMe) return 'Kamu';
  const cleaned = String(nama || '').trim();
  if (!cleaned) return 'Alumni';
  const first = cleaned.split(/\s+/)[0];
  return first.length > 9 ? `${first.slice(0, 8)}.` : first;
}

export function getPlayerInitials(nama) {
  const parts = String(nama || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * Computes Among Us-style vote tally from mahasiswa_roles rows.
 * Counts any player who cast target_voting this round (including a victim whose
 * is_hidup was just flipped to false at the end of VOTING).
 */
export function computeVoteTally(players = []) {
  const list = Array.isArray(players) ? players : [];
  const byNim = new Map(list.map((p) => [p.nim, p]));
  const buckets = new Map();
  const skipVoters = [];
  let totalVotes = 0;

  for (const voter of list) {
    if (voter.peran === 'PENONTON') continue;
    const choice = voter.target_voting;
    if (!choice) continue;
    if (choice === SKIP_VOTE_VALUE) {
      totalVotes += 1;
      skipVoters.push(voter);
      continue;
    }
    if (!byNim.has(choice)) continue;
    totalVotes += 1;
    if (!buckets.has(choice)) buckets.set(choice, []);
    buckets.get(choice).push(voter);
  }

  const entries = [];
  for (const [targetNim, voters] of buckets.entries()) {
    const target = byNim.get(targetNim);
    if (!target) continue;
    entries.push({ target, voters });
  }
  entries.sort((a, b) => {
    if (b.voters.length !== a.voters.length) return b.voters.length - a.voters.length;
    return String(a.target.nim).localeCompare(String(b.target.nim));
  });

  const topPlayerCount = entries[0]?.voters.length || 0;
  const isPlayerTie = entries.length > 1 && entries[1].voters.length === topPlayerCount;
  const skipCount = skipVoters.length;

  let outcome = 'EJECT';
  let ejected = entries[0]?.target || null;

  if (totalVotes === 0) {
    outcome = 'EMPTY';
    ejected = null;
  } else if (skipCount >= topPlayerCount || topPlayerCount === 0) {
    outcome = 'SKIP';
    ejected = null;
  } else if (isPlayerTie) {
    outcome = 'TIE';
    ejected = null;
  }

  return { entries, skipVoters, totalVotes, outcome, ejected };
}

/**
 * Picks up to maxSeats (default 12) non-spectator participants for the 2.5D amphitheater.
 * For classes <= maxSeats, everyone sits in stable NIM order.
 * For large classes (13..100), guarantees self, active victim, and recent speakers/voters appear on stage.
 */
export function selectStageSeats(
  players = [],
  { myNim = '', victimNim = '', recentSpeakerNims = [], maxSeats = 12 } = {}
) {
  const participants = (Array.isArray(players) ? players : [])
    .filter((p) => p.peran !== 'PENONTON')
    .sort((a, b) => String(a.nim).localeCompare(String(b.nim)));

  if (participants.length <= maxSeats) return participants;

  const picked = [];
  const seen = new Set();
  const tryAdd = (player) => {
    if (!player || seen.has(player.nim) || picked.length >= maxSeats) return;
    seen.add(player.nim);
    picked.push(player);
  };

  tryAdd(participants.find((p) => p.nim === myNim));
  tryAdd(participants.find((p) => p.nim === victimNim));

  for (const speakerNim of recentSpeakerNims) {
    tryAdd(participants.find((p) => p.nim === speakerNim));
  }

  for (const p of participants) {
    if (p.is_hidup && p.target_voting) tryAdd(p);
  }
  for (const p of participants) {
    if (p.is_hidup) tryAdd(p);
  }
  for (const p of participants) {
    tryAdd(p);
  }

  return picked.sort((a, b) => String(a.nim).localeCompare(String(b.nim)));
}

/**
 * Extracts the victim NIM from coordinator announcement text without requiring extra DB columns.
 */
export function findAnnouncedVictimNim(announcement, players = []) {
  const text = String(announcement || '');
  if (!text) return null;

  const morningMatch = text.match(/Kabar Kampus:\s*(.+?)\s+terkena DO semalam!/i);
  const execMatch = text.match(/Berdasarkan hasil sidang angkatan,\s*(.+?)\s+dikeluarkan\./i);
  const extractedName = (morningMatch?.[1] || execMatch?.[1] || '').trim();
  if (!extractedName) return null;

  const list = Array.isArray(players) ? players : [];
  const deadMatch = list.find((p) => !p.is_hidup && String(p.nama || '').trim() === extractedName);
  if (deadMatch) return deadMatch.nim;

  const anyMatch = list.find((p) => String(p.nama || '').trim() === extractedName);
  return anyMatch?.nim || null;
}
