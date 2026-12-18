import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import {
  SKIP_VOTE_VALUE,
  getRoleMeta,
  getPlayerInitials,
  getPlayerShortName
} from '../lib/dosenKillerLogic';

export default function DosenKillerSidangRail({
  faseGame,
  roomCode,
  pemain = [],
  myNim,
  myName,
  peranKu,
  isHidup,
  intelSuspects = [],
  pesanPengumuman = '',
  tally = null,
  victimNim = null,
  selectedNightTarget = '',
  pendingVote = '',
  lockedVote = '',
  dkChat = [],
  onSendDkChat,
  onPickNightTarget,
  onSetPendingVote,
  onConfirmVote,
  onToggleSiapSkip,
  onReplayDo,
  onRecentSpeaker
}) {
  const isNight = faseGame === 'MALAM';
  const [search, setSearch] = useState('');
  const [dkInput, setDkInput] = useState('');
  const [dayChat, setDayChat] = useState([]);
  const [dayInput, setDayInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');

  const dayChatEndRef = useRef(null);
  const dkChatEndRef = useRef(null);
  const onRecentSpeakerRef = useRef(onRecentSpeaker);
  onRecentSpeakerRef.current = onRecentSpeaker;

  useEffect(() => {
    setSearch('');
  }, [faseGame]);

  // Live class discussion chat via Supabase Postgres Changes during DISKUSI
  useEffect(() => {
    if (!roomCode || faseGame !== 'DISKUSI') return;
    let cancelled = false;

    const loadChat = async () => {
      setChatLoading(true);
      setChatError('');
      try {
        const { data, error } = await supabase
          .from('dosen_killer_chat')
          .select('*')
          .eq('room_code', roomCode)
          .order('created_at', { ascending: true });
        if (error) throw error;
        if (!cancelled && data) {
          setDayChat(data);
          data.slice(-5).forEach((row) => {
            if (row.nim) onRecentSpeakerRef.current?.(row.nim);
          });
        }
      } catch {
        if (!cancelled) setChatError('Gagal memuat riwayat percakapan kelas.');
      } finally {
        if (!cancelled) setChatLoading(false);
      }
    };
    loadChat();

    const chatSub = supabase
      .channel(`dosen_killer_chat:${roomCode}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'dosen_killer_chat',
          filter: `room_code=eq.${roomCode}`
        },
        (payload) => {
          setDayChat((prev) =>
            payload.new?.id && prev.some((m) => m.id === payload.new.id)
              ? prev
              : [...prev, payload.new]
          );
          if (payload.new?.nim) onRecentSpeakerRef.current?.(payload.new.nim);
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(chatSub);
    };
  }, [roomCode, faseGame]);

  useEffect(() => {
    dayChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [dayChat.length]);

  useEffect(() => {
    dkChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [dkChat.length]);

  const participants = pemain.filter((p) => p.peran !== 'PENONTON');
  const alivePlayers = participants.filter((p) => p.is_hidup);
  const myPlayer = pemain.find((p) => p.nim === myNim);
  const sayaSiapSkip = Boolean(myPlayer?.siap_skip);
  const skipReadyCount = alivePlayers.filter((p) => p.siap_skip).length;
  const votedCount = alivePlayers.filter((p) => Boolean(p.target_voting)).length;
  const query = search.trim().toLowerCase();

  const selectableTargets = alivePlayers.filter(
    (p) => p.nim !== myNim && (!query || String(p.nama || '').toLowerCase().includes(query))
  );

  const handleSendDayMessage = async (e) => {
    e.preventDefault();
    const trimmed = dayInput.trim();
    if (!trimmed || !isHidup || !roomCode) return;
    setDayInput('');
    await supabase.from('dosen_killer_chat').insert([
      {
        room_code: roomCode,
        nim: myNim,
        nama: myName,
        pesan: trimmed
      }
    ]);
  };

  const handleSendDkSubmit = async (e) => {
    e.preventDefault();
    const trimmed = dkInput.trim();
    if (!trimmed) return;
    setDkInput('');
    await onSendDkChat?.(trimmed);
  };

  const renderIntelDossier = (compact = false) => {
    if (peranKu !== 'INTEL' || !isHidup || intelSuspects.length === 0) return null;
    return (
      <div className="rounded-[10px] border border-[#D6CBB6] bg-[#F6F0E4] px-3 py-2.5">
        <div className="flex items-baseline justify-between gap-2 mb-1.5">
          <span className="text-xs font-bold text-[#1C1917]">
            {compact ? 'Catatan Intel' : 'Catatan Penyelidikan Intel'}
          </span>
          <span className="font-mono text-[11px] font-bold text-[#92400E]">
            {compact ? '1 pasti DK' : '1 pasti Dosen Killer'}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {intelSuspects.map((s) => (
            <span
              key={s.nim}
              className="px-1.5 py-1.5 rounded-[7px] bg-[#FFFDF9] border border-[#D6CBB6] text-center text-xs font-bold text-[#1C1917] truncate"
              title={s.nama}
            >
              {getPlayerShortName(s.nama, s.nim === myNim)}
            </span>
          ))}
        </div>
      </div>
    );
  };

  const shellClass = isNight
    ? 'bg-[#11231B] border-[#254637] text-[#F5EFE4]'
    : 'bg-[#FFFDF9] border-[#D6CBB6] text-[#1C1917]';

  /* ── MALAM ─────────────────────────────────────────────────────────── */
  if (faseGame === 'MALAM') {
    const isDk = peranKu === 'DOSEN_KILLER';
    const isAction = isHidup && (isDk || peranKu === 'AHLI');
    const roleMeta = getRoleMeta(peranKu);

    return (
      <aside aria-label="Panel aksi malam" className={`flex flex-col h-full min-h-0 border-t lg:border-t-0 lg:border-l ${shellClass}`}>
        <div className="px-4 py-3.5 border-b border-[#254637]">
          <h2 className="font-bold text-lg leading-tight text-[#F5EFE4]">
            {!isHidup
              ? 'Kamu Sudah Terkena DO'
              : isDk
              ? 'Pilih Target Nilai E'
              : peranKu === 'AHLI'
              ? 'Lindungi Satu Teman'
              : 'Menunggu Fajar'}
          </h2>
          <p className="text-xs text-[#B6C7BD] mt-1 leading-relaxed">
            {!isHidup
              ? 'Pantau jalannya kelas dari bangku penonton hingga sidang selesai.'
              : isDk
              ? 'Suara terbanyak Dosen Killer menentukan korban malam ini.'
              : peranKu === 'AHLI'
              ? 'Pilih mahasiswa yang nilainya ingin kamu selamatkan malam ini.'
              : roleMeta.desc}
          </p>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3.5 flex flex-col gap-3">
          {isAction ? (
            <>
              {alivePlayers.length > 8 && (
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama mahasiswa..."
                  aria-label="Cari nama mahasiswa"
                  className="w-full min-h-[44px] px-3 rounded-[9px] border border-[#254637] bg-[#172E24] text-[#F5EFE4] text-sm placeholder:text-[#8CA89A]"
                />
              )}

              <div className="flex flex-col gap-1.5">
                {selectableTargets.map((s) => {
                  const picked = selectedNightTarget === s.nim;
                  return (
                    <button
                      key={s.nim}
                      type="button"
                      onClick={() => onPickNightTarget?.(s.nim)}
                      className={`w-full min-h-[48px] px-3 py-2 rounded-[10px] border flex items-center justify-between gap-2.5 text-left transition-colors ${
                        picked
                          ? isDk
                            ? 'border-[#E11D48] bg-[#9F1239]/25 text-[#FFFDF9]'
                            : 'border-[#22C55E] bg-[#14532D]/40 text-[#FFFDF9]'
                          : 'border-[#254637] bg-[#172E24] text-[#F5EFE4] hover:bg-[#1E3B2E]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                            picked
                              ? isDk
                                ? 'bg-[#9F1239] text-[#FFFDF9]'
                                : 'bg-[#14532D] text-[#FFFDF9]'
                              : 'bg-[#0B1913] text-[#F5EFE4]'
                          }`}
                        >
                          {getPlayerInitials(s.nama)}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-bold truncate">{s.nama}</span>
                          <span className="block font-mono text-[11px] text-[#B6C7BD]">{s.nim}</span>
                        </span>
                      </span>
                      <span className="font-mono text-xs font-bold shrink-0">
                        {picked ? (isDk ? 'Target E' : 'Dilindungi') : 'Pilih'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {isDk && (
                <div className="mt-1 rounded-[10px] border border-[#E11D48]/60 bg-[#0F1F18] p-3 flex flex-col gap-2">
                  <div className="font-mono text-xs font-bold text-[#FDA4AF]">
                    Obrolan Rahasia Dosen Killer
                  </div>
                  <div className="max-h-36 overflow-y-auto flex flex-col gap-2 pr-0.5">
                    {dkChat.length === 0 ? (
                      <p className="text-xs text-[#B6C7BD] py-2">
                        Sepakati target malam ini bersama rekan Dosen Killer...
                      </p>
                    ) : (
                      dkChat.map((m, idx) => (
                        <div key={`${m.sender}-${idx}`} className="flex flex-col gap-0.5">
                          <span className="text-[11px] font-bold text-[#FDA4AF]">{m.sender}</span>
                          <div className="rounded-[9px] border border-[#254637] bg-[#172E24] px-2.5 py-2 text-xs text-[#F5EFE4] leading-relaxed">
                            {m.text}
                          </div>
                        </div>
                      ))
                    )}
                    <div ref={dkChatEndRef} />
                  </div>
                  <form onSubmit={handleSendDkSubmit} className="flex gap-1.5">
                    <input
                      type="text"
                      value={dkInput}
                      onChange={(e) => setDkInput(e.target.value)}
                      placeholder="Bisikkan rencana..."
                      aria-label="Pesan rahasia Dosen Killer"
                      className="flex-1 min-w-0 min-h-[44px] px-3 rounded-[9px] border border-[#254637] bg-[#172E24] text-[#F5EFE4] text-xs placeholder:text-[#8CA89A]"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] px-3.5 rounded-[9px] bg-[#9F1239] hover:bg-[#BE123C] text-[#FFFDF9] text-xs font-bold shrink-0"
                    >
                      Kirim
                    </button>
                  </form>
                </div>
              )}
            </>
          ) : (
            <div className="my-auto rounded-xl border border-[#254637] bg-[#172E24] p-5 text-center space-y-2">
              <div className="font-bold text-base text-[#F5EFE4]">{roleMeta.name}</div>
              <p className="text-xs text-[#B6C7BD] leading-relaxed">
                {!isHidup
                  ? 'Peran malam sedang berjalan. Kamu akan langsung melihat pengumuman pagi saat kelas kembali terang.'
                  : roleMeta.desc}
              </p>
            </div>
          )}
        </div>
      </aside>
    );
  }

  /* ── PAGI ──────────────────────────────────────────────────────────── */
  if (faseGame === 'PAGI') {
    const isSafeMorning = !victimNim;
    return (
      <aside aria-label="Pengumuman pagi kampus" className={`flex flex-col h-full min-h-0 border-t lg:border-t-0 lg:border-l ${shellClass}`}>
        <div className="px-4 py-3.5 border-b border-[#D6CBB6]">
          <h2 className="font-bold text-lg leading-tight">Pengumuman Pagi</h2>
          <p className="text-xs text-[#57534E] mt-0.5">Ringkasan kejadian semalam sebelum diskusi dimulai.</p>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 flex flex-col gap-3">
          {renderIntelDossier(false)}

          <div className="my-auto rounded-xl border border-[#D6CBB6] bg-[#F6F0E4] px-4 py-6 text-center">
            <div
              className={`dk-rubber-stamp inline-block px-3.5 py-1 rounded-md border-2 font-mono text-xs font-bold mb-3 ${
                isSafeMorning
                  ? 'border-[#14532D] text-[#14532D]'
                  : 'border-[#9F1239] text-[#9F1239]'
              }`}
            >
              {isSafeMorning ? 'KELAS AMAN SEMALAM' : 'NILAI E · KELUAR KELAS'}
            </div>
            <p className="text-sm sm:text-base font-bold text-[#1C1917] leading-relaxed">
              {pesanPengumuman || 'Pagi tiba. Bersiap masuk ke ruang diskusi kelas.'}
            </p>
            <p className="font-mono text-xs text-[#57534E] mt-3">
              Diskusi kelas otomatis dimulai setelah hitung mundur selesai.
            </p>
          </div>
        </div>

        {victimNim && (
          <div className="px-4 py-3 border-t border-[#D6CBB6]">
            <button
              type="button"
              onClick={onReplayDo}
              className="w-full min-h-[44px] px-4 rounded-[10px] border border-[#D6CBB6] bg-[#F6F0E4] hover:bg-[#EAE1CE] text-[#1C1917] text-xs font-bold"
            >
              Putar Ulang Animasi Keluar
            </button>
          </div>
        )}
      </aside>
    );
  }

  /* ── DISKUSI ───────────────────────────────────────────────────────── */
  if (faseGame === 'DISKUSI') {
    const pct = alivePlayers.length > 0 ? Math.min(100, Math.round((skipReadyCount / alivePlayers.length) * 100)) : 0;

    return (
      <aside aria-label="Ruang diskusi kelas" className={`flex flex-col h-full min-h-0 border-t lg:border-t-0 lg:border-l ${shellClass}`}>
        <div className="px-4 py-3 border-b border-[#D6CBB6] flex items-start justify-between gap-2.5">
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-lg leading-tight">Ruang Diskusi Kelas</h2>
            <p className="text-xs text-[#57534E] mt-0.5 tabular-nums">
              {skipReadyCount} dari {alivePlayers.length} siap lanjut voting
            </p>
            <div className="h-1.5 rounded-full bg-[#EAE1CE] overflow-hidden mt-2">
              <div
                className="h-full bg-[#14532D] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {isHidup ? (
            <button
              type="button"
              onClick={onToggleSiapSkip}
              className={`min-h-[44px] px-3.5 rounded-[10px] text-xs font-bold shrink-0 transition-colors border ${
                sayaSiapSkip
                  ? 'bg-[#F6F0E4] border-[#D6CBB6] text-[#1C1917] hover:bg-[#EAE1CE]'
                  : 'bg-[#14532D] border-[#14532D] text-[#FFFDF9] hover:bg-[#166534]'
              }`}
            >
              {sayaSiapSkip ? 'Batal Siap' : 'Siap Voting'}
            </button>
          ) : (
            <span className="font-mono text-xs font-bold text-[#9F1239] pt-1 shrink-0">Penonton</span>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col gap-2.5">
          {renderIntelDossier(false)}

          {chatError && (
            <div role="alert" className="rounded-lg border border-[#9F1239]/30 bg-[#FCE7EC] px-3 py-2 text-xs font-semibold text-[#9F1239]">
              {chatError}
            </div>
          )}

          {chatLoading ? (
            <p className="text-xs text-[#57534E] my-auto text-center">Memuat obrolan kelas...</p>
          ) : dayChat.length === 0 ? (
            <p className="text-xs text-[#57534E] my-auto text-center leading-relaxed px-2">
              Belum ada argumen masuk. Mulai tanyakan alibi teman atau bagikan kecurigaanmu.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {dayChat.map((m, idx) => {
                const isMine = m.nim === myNim;
                return (
                  <div
                    key={m.id || `${m.nim}-${idx}`}
                    className={`max-w-[88%] flex flex-col gap-0.5 ${isMine ? 'self-end items-end' : 'self-start items-start'}`}
                  >
                    <span className="text-[11px] font-bold text-[#57534E]">{m.nama}</span>
                    <div
                      className={`px-3 py-2 rounded-[10px] text-[13px] leading-relaxed border ${
                        isMine
                          ? 'bg-[#14532D] border-[#14532D] text-[#FFFDF9]'
                          : 'bg-[#F6F0E4] border-[#D6CBB6] text-[#1C1917]'
                      }`}
                    >
                      {m.pesan}
                    </div>
                  </div>
                );
              })}
              <div ref={dayChatEndRef} />
            </div>
          )}
        </div>

        <form onSubmit={handleSendDayMessage} className="px-4 py-3 border-t border-[#D6CBB6] flex gap-2">
          <input
            type="text"
            value={dayInput}
            onChange={(e) => setDayInput(e.target.value)}
            disabled={!isHidup}
            placeholder={isHidup ? 'Tulis argumen atau petunjukmu...' : 'Mode penonton tidak bisa mengirim pesan'}
            aria-label="Tulis pesan diskusi kelas"
            className="flex-1 min-w-0 min-h-[44px] px-3 rounded-[9px] border border-[#D6CBB6] bg-[#F6F0E4] text-[#1C1917] text-[13px] placeholder:text-[#57534E] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!isHidup || !dayInput.trim()}
            className="min-h-[44px] px-4 rounded-[10px] bg-[#14532D] hover:bg-[#166534] text-[#FFFDF9] text-[13px] font-bold disabled:opacity-50 shrink-0"
          >
            Kirim
          </button>
        </form>
      </aside>
    );
  }

  /* ── VOTING (Among Us style + Skip Voting + Sudah Pilih) ───────────── */
  if (faseGame === 'VOTING') {
    const lockedTargetObj = lockedVote && lockedVote !== SKIP_VOTE_VALUE
      ? participants.find((p) => p.nim === lockedVote)
      : null;

    return (
      <aside aria-label="Pemungutan suara sidang" className={`flex flex-col h-full min-h-0 border-t lg:border-t-0 lg:border-l ${shellClass}`}>
        <div className="px-4 py-3.5 border-b border-[#D6CBB6]">
          <h2 className="font-bold text-lg leading-tight">Pemungutan Suara</h2>
          <p className="text-xs text-[#57534E] mt-0.5 tabular-nums">
            {votedCount} dari {alivePlayers.length} peserta sudah memilih · boleh pilih Lewati Voting (Skip).
          </p>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col gap-2.5">
          {renderIntelDossier(true)}

          {!isHidup ? (
            <div className="my-auto rounded-xl border border-[#D6CBB6] bg-[#F6F0E4] p-5 text-center">
              <p className="text-sm font-bold text-[#1C1917]">Mode Penonton</p>
              <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                Kamu sudah terkena DO sehingga tidak memiliki hak suara pada putaran ini.
              </p>
            </div>
          ) : (
            <>
              {lockedVote && (
                <div className="rounded-[10px] border border-[#14532D]/40 bg-[#14532D]/10 px-3 py-2.5 text-xs font-semibold text-[#14532D]">
                  Suaramu terkunci:{' '}
                  <strong>
                    {lockedVote === SKIP_VOTE_VALUE
                      ? 'Lewati Voting (Skip)'
                      : lockedTargetObj?.nama || 'Peserta terpilih'}
                  </strong>
                  . Menunggu peserta lain selesai memilih...
                </div>
              )}

              {alivePlayers.length > 8 && (
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama tersangka..."
                  aria-label="Cari nama tersangka"
                  className="w-full min-h-[44px] px-3 rounded-[9px] border border-[#D6CBB6] bg-[#F6F0E4] text-[#1C1917] text-sm placeholder:text-[#57534E]"
                />
              )}

              <div className="flex flex-col gap-1.5">
                {selectableTargets.map((s) => {
                  const isLockedHere = lockedVote === s.nim;
                  const isPendingHere = !lockedVote && pendingVote === s.nim;
                  const hasVoted = Boolean(s.target_voting);

                  return (
                    <div key={s.nim} className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        disabled={Boolean(lockedVote)}
                        onClick={() => onSetPendingVote?.(s.nim)}
                        className={`w-full min-h-[48px] px-3 py-2 rounded-[10px] border flex items-center justify-between gap-2 text-left transition-colors ${
                          isLockedHere || isPendingHere
                            ? 'border-[#9F1239] bg-[#FCE7EC] text-[#1C1917]'
                            : 'border-[#D6CBB6] bg-[#F6F0E4] text-[#1C1917] hover:bg-[#EAE1CE]'
                        } disabled:cursor-default`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                              isLockedHere || isPendingHere
                                ? 'bg-[#9F1239] text-[#FFFDF9]'
                                : 'bg-[#EAE1CE] text-[#1C1917]'
                            }`}
                          >
                            {getPlayerInitials(s.nama)}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[13px] font-bold truncate">{s.nama}</span>
                            <span className="block font-mono text-[11px] text-[#57534E]">{s.nim}</span>
                          </span>
                        </span>

                        <span className="inline-flex items-center gap-1.5 shrink-0">
                          {hasVoted && (
                            <span className="px-2 py-0.5 rounded bg-[#14532D]/12 border border-[#14532D]/35 font-mono text-[11px] font-bold text-[#14532D]">
                              Sudah Pilih
                            </span>
                          )}
                          <span className="font-mono text-xs font-bold text-[#9F1239]">
                            {isLockedHere ? 'Terkunci' : isPendingHere ? 'Konfirmasi' : lockedVote ? '' : 'Vote'}
                          </span>
                        </span>
                      </button>

                      {isPendingHere && (
                        <div className="rounded-[9px] border border-[#D6CBB6] bg-[#EAE1CE] px-3 py-2 flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1C1917] truncate">
                            Vote {s.nama}?
                          </span>
                          <div className="flex gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onSetPendingVote?.('')}
                              className="min-h-[44px] px-3 rounded-lg border border-[#D6CBB6] bg-[#FFFDF9] text-[#1C1917] text-xs font-bold"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => onConfirmVote?.(s.nim)}
                              className="min-h-[44px] px-3.5 rounded-lg bg-[#9F1239] hover:bg-[#BE123C] text-[#FFFDF9] text-xs font-bold"
                            >
                              Ya, Pilih
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Among Us-style Skip Voting Row */}
              <div className="pt-1 flex flex-col gap-1.5">
                <button
                  type="button"
                  disabled={Boolean(lockedVote)}
                  onClick={() => onSetPendingVote?.(SKIP_VOTE_VALUE)}
                  className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-[10px] border flex items-center justify-between gap-2 text-left transition-colors ${
                    lockedVote === SKIP_VOTE_VALUE || (!lockedVote && pendingVote === SKIP_VOTE_VALUE)
                      ? 'border-solid border-[#B45309] bg-[#FEF3C7] text-[#78350F]'
                      : 'border-dashed border-[#D6CBB6] bg-[#F6F0E4] text-[#1C1917] hover:bg-[#EAE1CE]'
                  } disabled:cursor-default`}
                >
                  <span className="text-[13px] font-bold">Lewati Voting (Skip)</span>
                  <span className="font-mono text-xs font-bold">
                    {lockedVote === SKIP_VOTE_VALUE
                      ? 'Terkunci'
                      : !lockedVote && pendingVote === SKIP_VOTE_VALUE
                      ? 'Konfirmasi'
                      : lockedVote
                      ? ''
                      : 'Skip'}
                  </span>
                </button>

                {!lockedVote && pendingVote === SKIP_VOTE_VALUE && (
                  <div className="rounded-[9px] border border-[#D6CBB6] bg-[#EAE1CE] px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1C1917]">Yakin lewati voting?</span>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSetPendingVote?.('')}
                        className="min-h-[44px] px-3 rounded-lg border border-[#D6CBB6] bg-[#FFFDF9] text-[#1C1917] text-xs font-bold"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => onConfirmVote?.(SKIP_VOTE_VALUE)}
                        className="min-h-[44px] px-3.5 rounded-lg bg-[#B45309] hover:bg-[#92400E] text-[#FFFDF9] text-xs font-bold"
                      >
                        Ya, Skip
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </aside>
    );
  }

  /* ── EKSEKUSI (Among Us Vote Tally Reveal + Verdict Sheet) ─────────── */
  const entries = tally?.entries || [];
  const skipVoters = tally?.skipVoters || [];
  const committedEjected = victimNim
    ? pemain.find((p) => p.nim === victimNim) || null
    : null;
  const outcome = committedEjected
    ? 'EJECT'
    : pesanPengumuman.includes('Lewati Voting')
    ? 'SKIP'
    : pesanPengumuman.includes('seri')
    ? 'TIE'
    : tally?.outcome === 'EJECT'
    ? 'EMPTY'
    : tally?.outcome || 'EMPTY';
  const ejected = committedEjected;
  const ejectedIsDk = ejected?.peran === 'DOSEN_KILLER';
  const ejectedRoleName = ejected ? getRoleMeta(ejected.peran).name : '';

  const stampLabel =
    outcome === 'EJECT'
      ? ejectedIsDk
        ? 'DIKELUARKAN · DOSEN KILLER'
        : `DIKELUARKAN · ${ejectedRoleName.toUpperCase()}`
      : outcome === 'SKIP'
      ? 'VOTING DILEWATI'
      : outcome === 'TIE'
      ? 'SUARA SERI'
      : 'TIDAK ADA SUARA';

  const stampSafe = outcome !== 'EJECT' || ejectedIsDk;

  return (
    <aside aria-label="Rekap suara dan keputusan sidang" className={`flex flex-col h-full min-h-0 border-t lg:border-t-0 lg:border-l ${shellClass}`}>
      <div className="px-4 py-3.5 border-b border-[#D6CBB6]">
        <h2 className="font-bold text-lg leading-tight">Rekap Suara Sidang</h2>
        <p className="text-xs text-[#57534E] mt-0.5">
          Seluruh pilihan pemilih dibuka sebelum keputusan dijalankan.
        </p>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col gap-2.5">
        {entries.length > 0 && (
          <div className="flex flex-col gap-2">
            {entries.map((entry) => {
              const isTopEjected = outcome === 'EJECT' && ejected?.nim === entry.target.nim;
              return (
                <div
                  key={entry.target.nim}
                  className={`rounded-[10px] border px-3 py-2.5 flex flex-col gap-2 ${
                    isTopEjected
                      ? 'border-[#9F1239] bg-[#FCE7EC]'
                      : 'border-[#D6CBB6] bg-[#F6F0E4]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-md bg-[#EAE1CE] text-[#1C1917] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                        {getPlayerInitials(entry.target.nama)}
                      </span>
                      <span className="text-[13px] font-bold text-[#1C1917] truncate">
                        {entry.target.nama}
                      </span>
                    </span>
                    <span className="font-mono text-xs font-bold text-[#1C1917] tabular-nums shrink-0">
                      {entry.voters.length} Suara
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {entry.voters.map((v, vIdx) => (
                      <span
                        key={v.nim}
                        className="dk-voter-chip px-2 py-0.5 rounded-md bg-[#FFFDF9] border border-[#D6CBB6] font-mono text-[11px] font-bold text-[#1C1917]"
                        style={{ animationDelay: `${vIdx * 70}ms` }}
                      >
                        {getPlayerShortName(v.nama, v.nim === myNim)}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Skip Tally Row */}
        <div
          className={`rounded-[10px] border px-3 py-2.5 flex flex-col gap-2 ${
            outcome === 'SKIP'
              ? 'border-solid border-[#B45309] bg-[#FEF3C7]'
              : 'border-dashed border-[#D6CBB6] bg-[#FFFDF9]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-bold text-[#1C1917]">Lewati Voting (Skip)</span>
            <span className="font-mono text-xs font-bold text-[#1C1917] tabular-nums">
              {skipVoters.length} Suara
            </span>
          </div>
          {skipVoters.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {skipVoters.map((v, vIdx) => (
                <span
                  key={v.nim}
                  className="dk-voter-chip px-2 py-0.5 rounded-md bg-[#FFFDF9] border border-[#D6CBB6] font-mono text-[11px] font-bold text-[#1C1917]"
                  style={{ animationDelay: `${vIdx * 70}ms` }}
                >
                  {getPlayerShortName(v.nama, v.nim === myNim)}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Verdict Sheet */}
        <div className="rounded-xl border border-[#D6CBB6] bg-[#F6F0E4] px-4 py-4 text-center mt-1">
          <div
            className={`dk-rubber-stamp inline-block px-3.5 py-1 rounded-md border-2 font-mono text-xs font-bold mb-2.5 ${
              stampSafe ? 'border-[#14532D] text-[#14532D]' : 'border-[#9F1239] text-[#9F1239]'
            }`}
          >
            {stampLabel}
          </div>
          <p className="text-base font-bold text-[#1C1917]">
            {outcome === 'EJECT' && ejected
              ? `${ejected.nama} Dikeluarkan!`
              : 'Tidak Ada yang Dikeluarkan'}
          </p>
          <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
            {outcome === 'EJECT' && ejected
              ? `Peran aslinya adalah ${ejectedRoleName}.`
              : pesanPengumuman || 'Sidang berlanjut ke malam berikutnya.'}
          </p>
        </div>
      </div>

      {victimNim && (
        <div className="px-4 py-3 border-t border-[#D6CBB6]">
          <button
            type="button"
            onClick={onReplayDo}
            className="w-full min-h-[44px] px-4 rounded-[10px] border border-[#D6CBB6] bg-[#F6F0E4] hover:bg-[#EAE1CE] text-[#1C1917] text-xs font-bold"
          >
            Putar Ulang Animasi DO
          </button>
        </div>
      )}
    </aside>
  );
}
