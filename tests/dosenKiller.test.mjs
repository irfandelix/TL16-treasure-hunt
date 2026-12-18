import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SKIP_VOTE_VALUE,
  DK_ROLE_META,
  getRoleMeta,
  getDkPawnPalette,
  getPlayerShortName,
  getPlayerInitials,
  computeVoteTally,
  selectStageSeats,
  findAnnouncedVictimNim
} from '../src/lib/dosenKillerLogic.js';

import {
  setDosenKillerMuted,
  isDosenKillerMuted,
  playGavelKnock,
  playStampThud,
  playNightBell,
  playMorningChime,
  playVoteLock
} from '../src/lib/dosenKillerSfx.js';

const mkPlayer = (nim, nama, extra = {}) => ({
  nim,
  nama,
  peran: 'BIASA',
  is_hidup: true,
  target_malam: null,
  target_voting: null,
  siap_skip: false,
  ...extra
});

test('computeVoteTally handles clear majority ejection including post-flip dead victim', () => {
  const players = [
    mkPlayer('1', 'Budi Santoso', { target_voting: '2' }),
    // Naufal was just ejected (is_hidup flipped to false by coordinator) yet still has target_voting for this round
    mkPlayer('2', 'Naufal R.', { peran: 'DOSEN_KILLER', is_hidup: false, target_voting: '5' }),
    mkPlayer('3', 'Dina Laras', { target_voting: '2' }),
    mkPlayer('4', 'Raka Putra', { target_voting: '2' }),
    mkPlayer('5', 'Bagas Adi', { target_voting: '2' }),
    mkPlayer('6', 'Ayu Lestari', { target_voting: SKIP_VOTE_VALUE }),
    mkPlayer('7', 'Fajar Pratama', { target_voting: SKIP_VOTE_VALUE }),
    // Earlier round dead player with cleared vote must not appear
    mkPlayer('8', 'Sinta Dewi', { is_hidup: false, target_voting: null })
  ];

  const tally = computeVoteTally(players);
  assert.equal(tally.outcome, 'EJECT');
  assert.equal(tally.ejected?.nim, '2');
  assert.equal(tally.entries.length, 2);
  assert.equal(tally.entries[0].target.nim, '2');
  assert.equal(tally.entries[0].voters.length, 4);
  assert.equal(tally.entries[1].target.nim, '5');
  assert.equal(tally.entries[1].voters.length, 1);
  assert.equal(tally.skipVoters.length, 2);
  assert.equal(tally.totalVotes, 7);
});

test('computeVoteTally resolves SKIP when skip count >= top player count or zero votes', () => {
  const skipTie = [
    mkPlayer('1', 'Budi', { target_voting: '2' }),
    mkPlayer('2', 'Naufal', { target_voting: '3' }),
    mkPlayer('3', 'Dina', { target_voting: '2' }),
    mkPlayer('4', 'Raka', { target_voting: SKIP_VOTE_VALUE }),
    mkPlayer('5', 'Bagas', { target_voting: SKIP_VOTE_VALUE })
  ];
  const resTie = computeVoteTally(skipTie);
  assert.equal(resTie.outcome, 'SKIP');
  assert.equal(resTie.ejected, null);

  const emptyRes = computeVoteTally([mkPlayer('1', 'Budi'), mkPlayer('2', 'Naufal')]);
  assert.equal(emptyRes.outcome, 'EMPTY');
  assert.equal(emptyRes.ejected, null);

  // Orphaned vote targeting a player who left the room must resolve as EMPTY, not SKIP
  const orphanRes = computeVoteTally([mkPlayer('1', 'Budi', { target_voting: '999999' })]);
  assert.equal(orphanRes.outcome, 'EMPTY');
  assert.equal(orphanRes.totalVotes, 0);
});

test('computeVoteTally resolves TIE when top two players have equal votes above skip', () => {
  const players = [
    mkPlayer('1', 'Budi', { target_voting: '2' }),
    mkPlayer('2', 'Naufal', { target_voting: '3' }),
    mkPlayer('3', 'Dina', { target_voting: '2' }),
    mkPlayer('4', 'Raka', { target_voting: '3' }),
    mkPlayer('5', 'Bagas', { target_voting: SKIP_VOTE_VALUE })
  ];
  const tally = computeVoteTally(players);
  assert.equal(tally.outcome, 'TIE');
  assert.equal(tally.ejected, null);
  assert.equal(tally.entries[0].voters.length, 2);
  assert.equal(tally.entries[1].voters.length, 2);
});

test('selectStageSeats returns all players up to 12 and prioritizes self, victim, and active speakers for large classes', () => {
  const small = Array.from({ length: 8 }, (_, i) => mkPlayer(`1141600${i + 1}`, `Mhs ${i + 1}`));
  assert.equal(selectStageSeats(small, { myNim: '11416005' }).length, 8);

  const medium = Array.from({ length: 12 }, (_, i) => mkPlayer(`114160${i + 10}`, `Mhs ${i + 1}`));
  assert.equal(selectStageSeats(medium, { myNim: '11416015' }).length, 12);

  const large = Array.from({ length: 45 }, (_, i) =>
    mkPlayer(`11416${String(i + 1).padStart(3, '0')}`, `Alumni ${i + 1}`, {
      is_hidup: i !== 40,
      target_voting: i === 30 ? '11416002' : null
    })
  );
  const seats = selectStageSeats(large, {
    myNim: '11416044',
    victimNim: '11416041',
    recentSpeakerNims: ['11416035', '11416022'],
    maxSeats: 12
  });
  assert.equal(seats.length, 12);
  const nims = new Set(seats.map((p) => p.nim));
  assert.ok(nims.has('11416044'), 'Self must be seated on stage');
  assert.ok(nims.has('11416041'), 'Active DO victim must be seated on stage');
  assert.ok(nims.has('11416035'), 'Recent speaker should be prioritized');
  assert.ok(nims.has('11416022'), 'Second recent speaker should be prioritized');
  // Spectators (PENONTON) are excluded from desks
  const withSpectator = [...small, mkPlayer('999', 'Penonton Telat', { peran: 'PENONTON', is_hidup: false })];
  const seatedNoSpec = selectStageSeats(withSpectator, { myNim: '11416001' });
  assert.ok(!seatedNoSpec.some((p) => p.nim === '999'));
});

test('findAnnouncedVictimNim extracts victim NIM from morning and execution announcements safely', () => {
  const players = [
    mkPlayer('1', 'Sinta', { is_hidup: true }),
    mkPlayer('2', 'Sinta Dewi', { is_hidup: false }),
    mkPlayer('3', 'Naufal R.', { is_hidup: false })
  ];
  assert.equal(
    findAnnouncedVictimNim('Kabar Kampus: Sinta Dewi terkena DO semalam!', players),
    '2'
  );
  assert.equal(
    findAnnouncedVictimNim(
      'Berdasarkan hasil sidang angkatan, Naufal R. dikeluarkan. Ternyata perannya adalah seorang Dosen Killer.',
      players
    ),
    '3'
  );
  assert.equal(
    findAnnouncedVictimNim('Malam yang damai. Tidak ada mahasiswa yang terkena DO semalam.', players),
    null
  );
});

test('palettes, role metadata, short names, initials, and SSR-safe SFX behave deterministically', () => {
  assert.deepEqual(getDkPawnPalette('11416001'), getDkPawnPalette('11416001'));
  assert.ok(getDkPawnPalette('11416001').main.startsWith('#'));
  assert.equal(getRoleMeta('DOSEN_KILLER').name, DK_ROLE_META.DOSEN_KILLER.name);
  assert.equal(getRoleMeta('UNKNOWN').name, DK_ROLE_META.BIASA.name);
  assert.equal(getPlayerShortName('Budi Santoso', true), 'Kamu');
  assert.equal(getPlayerShortName('Budi Santoso', false), 'Budi');
  assert.equal(getPlayerInitials('Budi Santoso'), 'BS');
  assert.equal(getPlayerInitials('Sinta'), 'SI');

  setDosenKillerMuted(false);
  assert.equal(isDosenKillerMuted(), false);
  assert.doesNotThrow(() => {
    playGavelKnock();
    playStampThud();
    playNightBell();
    playMorningChime();
    playVoteLock();
  });
  setDosenKillerMuted(true);
  assert.equal(isDosenKillerMuted(), true);
});
