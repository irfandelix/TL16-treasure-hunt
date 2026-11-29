import React, { useEffect, useMemo, useState } from 'react';
import PlayerAvatar from './PlayerAvatar';
import InviteLinkButton from './InviteLinkButton';
import { MonopoliBuildingPreview, MonopoliMiniPawnIcon } from './MonopoliIsoScene';
import {
  computePropertyRent,
  countPlayerPropertyTiers,
  getPlayerIsoPalette,
  rankRoomPlayers
} from '../lib/monopoliIso';

export const MONOPOLI_EMOTES = [
  { id: 'gas', label: 'Gas!', color: '#F59E0B' },
  { id: 'sultan', label: 'Sultan', color: '#10B981' },
  { id: 'ampun', label: 'Ampun!', color: '#F43F5E' },
  { id: 'ngakak', label: 'Ngakak', color: '#38BDF8' },
  { id: 'waduh', label: 'Waduh', color: '#A855F7' },
  { id: 'mantap', label: 'Mantap', color: '#22C55E' }
];

const DICE_PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

function DieFace({ value = 1, rolling = false }) {
  const safeVal = DICE_PIPS[value] ? value : 1;
  const pips = DICE_PIPS[safeVal];
  return (
    <div
      aria-hidden="true"
      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#FFFDF8] border-2 border-[#C7BDA8] p-1.5 sm:p-2 shadow-[0_4px_0_#A89D85,0_6px_12px_rgba(0,0,0,0.35)] grid grid-cols-3 grid-rows-3 gap-0.5 ${
        rolling ? 'mono-iso-die-roll border-[#F59E0B]' : ''
      }`}
    >
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) =>
        pips.includes(idx) ? (
          <span
            key={idx}
            className={`w-full h-full rounded-full ${
              safeVal === 1 && idx === 4 ? 'bg-[#BE123C]' : 'bg-[#171513]'
            }`}
          />
        ) : (
          <span key={idx} className="w-full h-full" />
        )
      )}
    </div>
  );
}

const getBuildingLabel = (level) => {
  const lvl = Number(level) || 0;
  if (lvl >= 5) return 'Apartemen';
  if (lvl > 0) return `Rumah Lvl ${lvl}`;
  return 'Tanah';
};

export default function MonopoliGameHud({
  roomId = '',
  connectionStatus = 'online',
  boardData = [],
  players = [],
  properties = [],
  currentUser = { nim: '', nama: '' },
  myState = null,
  getPlayerAvatarConfig,
  getDisplayPos,
  focusPlayerNim = '',
  cameraMode = 'follow',
  onFocusPlayer,
  onRefocusMe,
  onToggleOverview,
  soundEnabled = true,
  onToggleSound,
  onSendEmote,
  activeEmotes = {},
  opponentActivity = null,
  onPeekOpponent,
  eventToast = null,
  selectedInfo = null,
  onSelectTile,
  onCloseSelectedTile,
  onBuySelectedTile,
  onOpenAssets,
  onDeclareBankrupt,
  dice = [1, 1],
  isRolling = false,
  isAnimating = false,
  journeyIdx = 0,
  journeyTotal = 0,
  rollCooldownSec = 0,
  hasPendingActionModal = false,
  onRollDice
}) {
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('tiles');
  const [tileSearch, setTileSearch] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (emoteOpen) setEmoteOpen(false);
      if (drawerOpen) setDrawerOpen(false);
      if (selectedInfo) onCloseSelectedTile?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [emoteOpen, drawerOpen, selectedInfo, onCloseSelectedTile]);

  const myTiers = useMemo(
    () => countPlayerPropertyTiers(properties, currentUser.nim),
    [properties, currentUser.nim]
  );

  const rankedPlayers = useMemo(
    () => rankRoomPlayers(players, properties, boardData),
    [players, properties, boardData]
  );

  const filteredTiles = useMemo(() => {
    const q = tileSearch.trim().toLowerCase();
    if (!q) return boardData;
    return boardData.filter(
      (t) => t.name.toLowerCase().includes(q) || String(t.id) === q
    );
  }, [boardData, tileSearch]);

  const propByTileId = useMemo(() => {
    const m = new Map();
    for (const p of properties) m.set(p.tile_id, p);
    return m;
  }, [properties]);

  const playerByNim = useMemo(() => {
    const m = new Map();
    for (const p of players) m.set(p.nim, p);
    return m;
  }, [players]);

  const myPosTile = boardData[myState?.pos ?? 0];
  const showRefocus = cameraMode !== 'follow' || (focusPlayerNim && focusPlayerNim !== currentUser.nim);
  const goDisabled =
    isRolling || isAnimating || Boolean(myState?.is_bankrupt) || rollCooldownSec > 0 || hasPendingActionModal;

  let goMainLabel = 'GO';
  let goSubLabel = 'Lempar';
  if (myState?.is_bankrupt) {
    goMainLabel = 'KALAH';
    goSubLabel = 'Bangkrut';
  } else if (hasPendingActionModal) {
    goMainLabel = 'AKSI';
    goSubLabel = 'Selesaikan';
  } else if (isRolling) {
    goMainLabel = '...';
    goSubLabel = 'Mengocok';
  } else if (isAnimating) {
    const stepNum = Math.min(journeyIdx + 1, Math.max(1, journeyTotal));
    goMainLabel = `${stepNum}/${Math.max(1, journeyTotal)}`;
    goSubLabel = 'Melangkah';
  } else if (rollCooldownSec > 0) {
    goMainLabel = `${rollCooldownSec}d`;
    goSubLabel = 'Jeda';
  } else if (myState?.skip_turn) {
    goMainLabel = 'LEWATI';
    goSubLabel = 'Interogasi';
  }

  const toastToneClass =
    eventToast?.kind === 'gain'
      ? 'bg-[#14532D]/95 border-[#34D399] text-[#FEF3C7]'
      : eventToast?.kind === 'loss'
      ? 'bg-[#881337]/95 border-[#FDA4AF] text-[#FFFDF8]'
      : eventToast?.kind === 'alert'
      ? 'bg-[#92400E]/95 border-[#FCD34D] text-[#FFFDF8]'
      : 'bg-[#0C261B]/95 border-[#34D399]/60 text-[#FFFDF8]';

  const myCashText = `Rp ${Number(myState?.cash ?? 0).toLocaleString('id-ID')}k`;
  const myColorId = myState?.color || 'bg-green-500';
  const liveSelectedProp = selectedInfo ? propByTileId.get(selectedInfo.id) || null : null;
  const liveSelectedOwner = liveSelectedProp ? playerByNim.get(liveSelectedProp.owner_nim) || null : null;

  return (
    <>
      {/* TOP HUD BAR */}
      <header className="absolute top-0 inset-x-0 p-2.5 sm:p-3.5 flex items-start justify-between gap-2 pointer-events-none z-20">
        {/* TOP-LEFT: Room badge + Player strip + Opponent ticker */}
        <div
          data-hud-interactive="true"
          className="flex flex-col gap-1.5 min-w-0 max-w-[60%] sm:max-w-[56%] pointer-events-auto"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#091D14]/90 border border-[#34D399]/40 text-[#ECFDF5] font-mono text-[11px] font-bold shadow-md">
              <span className="w-2 h-2 rounded-full bg-[#34D399]" aria-hidden="true" />
              Ruang #{roomId}
            </span>
            {myPosTile && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#091D14]/85 border border-white/15 text-[#D1FAE5] text-[11px] font-semibold truncate max-w-[230px]">
                Posisi: #{myPosTile.id} {myPosTile.name}
              </span>
            )}
            {connectionStatus !== 'online' && (
              <span
                role="status"
                className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#78350F] border border-[#F59E0B] font-mono text-[10px] font-bold"
              >
                {connectionStatus === 'offline' ? 'Koneksi terputus' : 'Menyinkronkan...'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto uno-no-scrollbar pb-0.5">
            {players.map((p, idx) => {
              const isMe = p.nim === currentUser.nim;
              const isFocused = focusPlayerNim === p.nim;
              const emote = activeEmotes[p.nim];
              const pal = getPlayerIsoPalette(p.color);
              return (
                <button
                  key={p.nim}
                  type="button"
                  onClick={() => onFocusPlayer?.(p.nim)}
                  aria-label={`Lihat pion ${p.nama}${isMe ? ' (Kamu)' : ''}`}
                  className={`relative shrink-0 min-w-[46px] min-h-[44px] px-2 py-1 rounded-xl border-2 flex items-center gap-1 transition-colors shadow-md ${
                    isFocused
                      ? 'bg-[#123726] border-[#FCD34D] text-[#FFFDF8]'
                      : 'bg-[#0A1F16]/90 border-white/15 text-[#E2E8F0] hover:border-[#6EE7B7]/60'
                  }`}
                >
                  <MonopoliMiniPawnIcon colorId={p.color} active={isFocused} bankrupt={p.is_bankrupt} />
                  <div className="hidden sm:flex flex-col text-left leading-tight pr-0.5">
                    <span className="text-[10px] font-bold truncate max-w-[60px]">
                      {isMe ? 'Kamu' : String(p.nama || `${idx + 1}P`).split(' ')[0]}
                    </span>
                    <span className="font-mono text-[9px] text-[#A7F3D0]">
                      {p.is_bankrupt ? 'Kalah' : `${p.cash ?? 0}k`}
                    </span>
                  </div>
                  {emote && (
                    <span
                      className="absolute -bottom-1.5 right-0.5 px-1.5 py-[1px] rounded-full text-[9px] font-bold bg-[#FFFDF8] text-[#171513] border shadow-sm whitespace-nowrap"
                      style={{ borderColor: pal.main }}
                    >
                      {emote.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {opponentActivity && (
            <button
              type="button"
              onClick={() => onPeekOpponent?.(opponentActivity)}
              className="self-start inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-full bg-[#091D14]/90 hover:bg-[#123726] border border-[#F59E0B]/50 text-[#FEF3C7] text-[11px] font-semibold shadow-md transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#FBBF24]" aria-hidden="true" />
              <span className="truncate max-w-[200px] sm:max-w-[260px]">
                {opponentActivity.nama} &rarr; {opponentActivity.tileName}
              </span>
            </button>
          )}
        </div>

        {/* TOP-RIGHT: Local Player Profile Card (Opeeps Avatar + 1-line Cash) */}
        <div
          data-hud-interactive="true"
          className="pointer-events-auto shrink-0 flex items-center gap-2 sm:gap-2.5 px-2.5 sm:px-3.5 py-2 rounded-2xl bg-gradient-to-b from-[#133A28] to-[#0A2217] border-2 border-[#F59E0B]/70 shadow-lg max-w-[44%] sm:max-w-none"
        >
          <div className="avatar-photo-lock rounded-full p-0.5 bg-[#FFFDF8] border border-[#FCD34D] shrink-0">
            <PlayerAvatar
              config={getPlayerAvatarConfig?.(currentUser.nim)}
              seed={currentUser.nim}
              className="w-8 h-8 sm:w-10 sm:h-10"
              alt={currentUser.nama || 'Pemain'}
            />
          </div>
          <div className="min-w-0 flex flex-col items-end text-right">
            <span className="text-[11px] sm:text-xs font-bold text-[#ECFDF5] truncate max-w-[92px] sm:max-w-[140px]">
              {currentUser.nama || 'Pemain'}
            </span>
            <span
              className={`font-mono text-xs sm:text-base font-extrabold whitespace-nowrap leading-tight ${
                (myState?.cash ?? 0) < 0 ? 'text-[#FDA4AF]' : 'text-[#FDE68A]'
              }`}
            >
              {myCashText}
            </span>
            {(myState?.is_bankrupt || myState?.skip_turn) && (
              <span className="mt-0.5 px-1.5 py-[1px] rounded bg-[#BE123C] text-white font-mono text-[9px] font-bold">
                {myState?.is_bankrupt ? 'Bangkrut' : 'Interogasi'}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* CENTER-TOP: 3s Event Toast + Refocus Button */}
      <div className="absolute top-[96px] sm:top-[92px] inset-x-0 flex flex-col items-center gap-1.5 px-4 pointer-events-none z-20">
        {eventToast && (
          <div
            key={eventToast.ts}
            role="status"
            aria-live="polite"
            className={`mono-iso-toast-in px-3.5 py-2 rounded-full border-2 text-xs sm:text-[13px] font-bold shadow-lg max-w-[90%] sm:max-w-md text-center ${toastToneClass}`}
          >
            {eventToast.text}
          </div>
        )}

        {showRefocus && (
          <button
            type="button"
            data-hud-interactive="true"
            onClick={onRefocusMe}
            className="pointer-events-auto min-h-[44px] px-3.5 py-2 rounded-full bg-[#FFFDF8] hover:bg-[#FEF3C7] text-[#14532D] border-2 border-[#14532D] font-display text-xs font-extrabold shadow-lg transition-colors"
          >
            Kembali ke Pionku
          </button>
        )}
      </div>

      {/* RIGHT VERTICAL RAIL (4 tactile buttons >= 44x44px) */}
      <nav
        aria-label="Kontrol papan monopoli"
        data-hud-interactive="true"
        className="absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 flex flex-col gap-2 pointer-events-auto z-20"
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setEmoteOpen((prev) => !prev)}
            aria-expanded={emoteOpen}
            aria-label="Kirim reaksi cepat"
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border-2 flex flex-col items-center justify-center gap-0.5 shadow-lg transition-colors ${
              emoteOpen
                ? 'bg-[#FBBF24] border-[#FEF3C7] text-[#171513]'
                : 'bg-[#0C261B]/95 border-[#34D399]/40 text-[#ECFDF5] hover:border-[#FCD34D]'
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span className="text-[9px] font-bold leading-none">Emote</span>
          </button>

          {emoteOpen && (
            <div
              role="menu"
              aria-label="Pilih reaksi cepat"
              className="absolute right-14 top-0 w-44 p-2 rounded-2xl bg-[#FFFDF8] border-2 border-[#14532D] shadow-2xl grid grid-cols-2 gap-1.5 z-30"
            >
              {MONOPOLI_EMOTES.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSendEmote?.(em);
                    setEmoteOpen(false);
                  }}
                  className="min-h-[44px] px-2 py-1.5 rounded-xl bg-[#F3EDE0] hover:bg-[#FEF3C7] text-[#171513] border border-[#D6D3CB] font-display text-xs font-extrabold transition-colors"
                >
                  {em.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleOverview}
          aria-pressed={cameraMode === 'overview'}
          aria-label={cameraMode === 'overview' ? 'Kembali ke mode fokus pion' : 'Lihat peta penuh 40 petak'}
          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border-2 flex flex-col items-center justify-center gap-0.5 shadow-lg transition-colors ${
            cameraMode === 'overview'
              ? 'bg-[#FBBF24] border-[#FEF3C7] text-[#171513]'
              : 'bg-[#0C261B]/95 border-[#34D399]/40 text-[#ECFDF5] hover:border-[#FCD34D]'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
            <line x1="8" y1="2" x2="8" y2="18" />
            <line x1="16" y1="6" x2="16" y2="22" />
          </svg>
          <span className="text-[9px] font-bold leading-none">
            {cameraMode === 'overview' ? 'Fokus' : 'Peta'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Bisukan efek suara' : 'Aktifkan efek suara'}
          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border-2 flex flex-col items-center justify-center gap-0.5 shadow-lg transition-colors ${
            soundEnabled
              ? 'bg-[#0C261B]/95 border-[#34D399]/40 text-[#ECFDF5] hover:border-[#FCD34D]'
              : 'bg-[#27272A]/95 border-white/25 text-[#D4D4D8]'
          }`}
        >
          {soundEnabled ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          )}
          <span className="text-[9px] font-bold leading-none">
            {soundEnabled ? 'Suara' : 'Bisu'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
          aria-label="Buka daftar 40 petak dan klasemen Sultan Kampus"
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#0C261B]/95 border-2 border-[#34D399]/40 text-[#ECFDF5] hover:border-[#FCD34D] flex flex-col items-center justify-center gap-0.5 shadow-lg transition-colors"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <line x1="3" y1="6" x2="3.01" y2="6" />
            <line x1="3" y1="12" x2="3.01" y2="12" />
            <line x1="3" y1="18" x2="3.01" y2="18" />
          </svg>
          <span className="text-[9px] font-bold leading-none">Petak</span>
        </button>
      </nav>

      {/* FLOATING SELECTED TILE POPOVER */}
      {selectedInfo && (
        <div
          data-hud-interactive="true"
          role="region"
          aria-label={`Detail petak ${selectedInfo.name}`}
          className="pointer-events-auto absolute bottom-[154px] sm:bottom-[104px] left-3 right-16 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[340px] bg-[#FFFDF8] text-[#171513] rounded-2xl border-2 border-[#14532D] shadow-2xl p-3.5 z-25"
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="min-w-0">
              <span className="inline-block font-mono text-[10px] font-extrabold text-[#14532D] uppercase">
                Petak #{selectedInfo.id}
              </span>
              <h3 className="font-display text-base font-extrabold text-[#171513] leading-tight truncate">
                {selectedInfo.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={onCloseSelectedTile}
              aria-label="Tutup detail petak"
              className="w-11 h-11 -mr-1.5 -mt-1.5 rounded-xl bg-[#F3EDE0] hover:bg-[#E7DFCE] text-[#171513] font-bold flex items-center justify-center shrink-0"
            >
              X
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs bg-[#F3EDE0] rounded-xl p-2.5 border border-[#DED6C6]">
            {selectedInfo.price && (
              <div>
                <span className="block text-[10px] text-[#57534E]">Harga</span>
                <span className="font-mono font-extrabold text-[#171513]">Rp {selectedInfo.price}k</span>
              </div>
            )}
            {selectedInfo.rent && (
              <div>
                <span className="block text-[10px] text-[#57534E]">Sewa Aktif</span>
                <span className="font-mono font-extrabold text-[#14532D]">
                  Rp {computePropertyRent(selectedInfo.rent, liveSelectedProp?.upgrade_level || 0)}k
                </span>
              </div>
            )}
            {liveSelectedProp ? (
              <>
                <div>
                  <span className="block text-[10px] text-[#57534E]">Pemilik</span>
                  <span className="font-bold text-[#171513] truncate block">
                    {liveSelectedOwner?.nama || '...'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-[#57534E]">Bangunan</span>
                  <span className="font-bold text-[#14532D]">
                    {getBuildingLabel(liveSelectedProp.upgrade_level)}
                  </span>
                </div>
              </>
            ) : selectedInfo.type === 'property' ? (
              <div className="col-span-2 text-[#57534E] font-medium">
                Belum dimiliki. Bisa dibeli saat pionmu berhenti di petak ini.
              </div>
            ) : (
              <div className="col-span-2 text-[#57534E] font-medium">
                {selectedInfo.id === 0
                  ? 'Lewati atau berhenti di START untuk bonus KRS-an +Rp 200k.'
                  : selectedInfo.id === 10
                  ? 'Ruang Interogasi: tempat tahanan bagi yang ketahuan Titip Absen.'
                  : selectedInfo.id === 20
                  ? 'Sekre Himpunan: singgah santai bebas biaya.'
                  : selectedInfo.id === 30
                  ? 'Ketahuan Titip Absen langsung digiring ke Ruang Interogasi.'
                  : selectedInfo.type === 'tod'
                  ? 'Lab Lingkungan: pilih kartu Truth atau Dare bareng teman ruangan.'
                  : selectedInfo.type === 'event'
                  ? 'Kartu acak Dana Umum atau Kesempatan.'
                  : 'Bayar biaya pajak kampus sesuai nominal petak.'}
              </div>
            )}
          </div>

          {!liveSelectedProp &&
            selectedInfo.type === 'property' &&
            myState?.pos === selectedInfo.id &&
            !myState?.is_bankrupt && (
              <button
                type="button"
                onClick={() => onBuySelectedTile?.(selectedInfo)}
                className="mt-2.5 w-full min-h-[44px] py-2.5 rounded-xl bg-[#14532D] hover:bg-[#166534] text-[#FFFDF8] font-display font-extrabold text-xs transition-colors"
              >
                Beli Properti Ini (Rp {selectedInfo.price}k)
              </button>
            )}
        </div>
      )}

      {/* BOTTOM DOCK: Stacked cleanly on mobile (< 640px), side-by-side on sm+ */}
      <footer className="absolute bottom-0 inset-x-0 p-2.5 sm:p-3.5 flex flex-col items-stretch sm:flex-row sm:items-end sm:justify-between gap-2 pointer-events-none z-20">
        {/* BOTTOM-LEFT: Propertiku Summary */}
        <button
          type="button"
          data-hud-interactive="true"
          onClick={onOpenAssets}
          aria-label={`Buka aset propertiku: ${myTiers.house} rumah, ${myTiers.land} tanah, ${myTiers.apartment} apartemen`}
          className="pointer-events-auto self-start min-h-[48px] sm:min-h-[54px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl bg-[#0A2217]/95 hover:bg-[#123726] border-2 border-[#34D399]/45 text-[#ECFDF5] shadow-xl flex flex-col gap-0.5 sm:gap-1 text-left transition-colors"
        >
          <span className="font-mono text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#A7F3D0]">
            Propertiku
          </span>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold">
              <MonopoliBuildingPreview level={1} colorId={myColorId} size={20} />
              <span>x{myTiers.house}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold">
              <MonopoliBuildingPreview level={0} colorId={myColorId} size={20} />
              <span>x{myTiers.land}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold">
              <MonopoliBuildingPreview level={5} colorId={myColorId} size={18} />
              <span>x{myTiers.apartment}</span>
            </span>
          </div>
        </button>

        {/* BOTTOM-RIGHT: Clean 2-Dice Strip + Chunky 3D Gold GO Button (no '= N' badge) */}
        <div
          data-hud-interactive="true"
          className="pointer-events-auto self-end flex items-center gap-2 sm:gap-3"
        >
          <div
            aria-label={`Hasil dadu ${dice[0]} dan ${dice[1]}`}
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 rounded-2xl bg-[#091D14]/90 border border-white/20 shadow-xl"
          >
            <DieFace value={dice[0]} rolling={isRolling} />
            <DieFace value={dice[1]} rolling={isRolling} />
          </div>

          <button
            type="button"
            disabled={goDisabled}
            onClick={onRollDice}
            aria-label={`Lempar dadu: ${goMainLabel} (${goSubLabel})`}
            className={`min-w-[78px] sm:min-w-[98px] min-h-[56px] sm:min-h-[64px] px-3.5 sm:px-5 py-2 rounded-2xl border-2 font-display flex flex-col items-center justify-center leading-none transition-transform active:translate-y-0.5 ${
              goDisabled
                ? 'bg-[#27272A] border-[#52525B] text-[#D4D4D8] shadow-[0_4px_0_#18181B]'
                : myState?.skip_turn
                ? 'bg-gradient-to-b from-[#FB7185] to-[#E11D48] border-[#FFE4E6] text-[#FFFDF8] shadow-[0_5px_0_#881337,0_10px_20px_rgba(0,0,0,0.4)] hover:brightness-105'
                : 'bg-gradient-to-b from-[#FDE68A] via-[#FBBF24] to-[#F59E0B] border-[#FFFDF8] text-[#171513] shadow-[0_5px_0_#92400E,0_10px_20px_rgba(0,0,0,0.4)] hover:brightness-105'
            }`}
          >
            <span className="text-base sm:text-xl font-black tracking-tight">{goMainLabel}</span>
            <span className="font-mono text-[9px] sm:text-[10px] font-extrabold uppercase mt-0.5 opacity-90">
              {goSubLabel}
            </span>
          </button>
        </div>
      </footer>

      {/* 2-TAB SLIDE-OVER DRAWER: Daftar 40 Petak + Sultan Kampus Leaderboard */}
      {drawerOpen && (
        <div
          data-hud-interactive="true"
          className="pointer-events-auto absolute inset-0 z-40 bg-black/55 backdrop-blur-[1px] flex justify-end"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Daftar 40 Petak dan Klasemen Sultan Kampus"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[340px] h-full bg-[#FFFDF8] text-[#171513] border-l-2 border-[#14532D] shadow-2xl flex flex-col"
          >
            <div className="px-4 py-3 bg-[#102B20] text-[#FFFDF8] flex items-center justify-between gap-2 shrink-0">
              <div>
                <p className="font-mono text-[10px] text-[#A7F3D0] font-bold uppercase">
                  Ruang #{roomId}
                </p>
                <h2 className="font-display text-base font-extrabold leading-tight">
                  Info Papan &amp; Sultan Kampus
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup panel info papan"
                className="w-11 h-11 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold flex items-center justify-center"
              >
                X
              </button>
            </div>

            <div className="p-2.5 bg-[#F3EDE0] border-b border-[#DED6C6] grid grid-cols-2 gap-2 shrink-0" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === 'tiles'}
                onClick={() => setDrawerTab('tiles')}
                className={`min-h-[44px] rounded-xl font-display text-xs font-extrabold transition-colors ${
                  drawerTab === 'tiles'
                    ? 'bg-[#14532D] text-[#FFFDF8]'
                    : 'bg-[#FFFDF8] text-[#171513] border border-[#DED6C6]'
                }`}
              >
                40 Petak
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === 'rank'}
                onClick={() => setDrawerTab('rank')}
                className={`min-h-[44px] rounded-xl font-display text-xs font-extrabold transition-colors ${
                  drawerTab === 'rank'
                    ? 'bg-[#14532D] text-[#FFFDF8]'
                    : 'bg-[#FFFDF8] text-[#171513] border border-[#DED6C6]'
                }`}
              >
                Sultan Kampus
              </button>
            </div>

            {drawerTab === 'tiles' ? (
              <div className="flex-1 min-h-0 flex flex-col p-3 gap-2.5">
                <input
                  type="text"
                  value={tileSearch}
                  onChange={(e) => setTileSearch(e.target.value)}
                  placeholder="Cari nama atau nomor petak..."
                  aria-label="Cari petak papan"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F3EDE0] border border-[#C7BDA8] text-sm text-[#171513] placeholder:text-[#57534E] shrink-0"
                />
                <div className="flex-1 overflow-y-auto divide-y divide-[#EDE6D8] border border-[#DED6C6] rounded-xl bg-white">
                  {filteredTiles.map((t) => {
                    const prop = propByTileId.get(t.id);
                    const owner = prop ? playerByNim.get(prop.owner_nim) : null;
                    const pal = owner ? getPlayerIsoPalette(owner.color) : null;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onSelectTile?.(t);
                          setDrawerOpen(false);
                        }}
                        className="w-full min-h-[44px] px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#FAF6EE] transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-5 rounded-sm shrink-0 border border-black/15"
                            style={{ backgroundColor: pal ? pal.main : '#E7DFCE' }}
                          />
                          <span className="font-mono text-[11px] text-[#57534E] shrink-0">#{t.id}</span>
                          <span className="text-xs font-bold text-[#171513] truncate">{t.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {owner && (
                            <span
                              className="px-1.5 py-0.5 rounded-full font-mono text-[10px] font-bold"
                              style={{ backgroundColor: pal.pillBg, color: pal.pillFg }}
                            >
                              {String(owner.nama || '').split(' ')[0]}
                            </span>
                          )}
                          {t.price && (
                            <span className="font-mono text-[11px] font-extrabold text-[#14532D]">
                              {t.price}k
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
                {rankedPlayers.map((row) => {
                  const isMe = row.nim === currentUser.nim;
                  const pal = getPlayerIsoPalette(row.color);
                  return (
                    <button
                      key={row.nim}
                      type="button"
                      onClick={() => {
                        onFocusPlayer?.(row.nim);
                        setDrawerOpen(false);
                      }}
                      className={`w-full min-h-[54px] p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                        isMe
                          ? 'bg-[#ECFDF5] border-[#14532D]'
                          : 'bg-[#FAF6EE] border-[#DED6C6] hover:bg-[#F3EDE0]'
                      } ${row.is_bankrupt ? 'opacity-60' : ''}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-7 h-7 rounded-full font-mono text-xs font-extrabold flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: row.rank === 1 && !row.is_bankrupt ? '#FBBF24' : pal.pillBg,
                            color: row.rank === 1 && !row.is_bankrupt ? '#171513' : pal.pillFg
                          }}
                        >
                          #{row.rank}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#171513] truncate">
                            {row.nama} {isMe ? '(Kamu)' : ''}
                          </p>
                          <p className="font-mono text-[10px] text-[#57534E]">
                            {row.is_bankrupt
                              ? 'Bangkrut'
                              : `Kas Rp ${row.cash}k · ${row.propCount} Properti`}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="block font-mono text-xs font-extrabold text-[#14532D]">
                          {row.is_bankrupt ? '-' : `Rp ${row.netWorth}k`}
                        </span>
                        <span className="block font-mono text-[9px] text-[#57534E]">Kekayaan</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="p-3 bg-[#F3EDE0] border-t border-[#DED6C6] flex flex-col gap-2 shrink-0">
              {roomId && <InviteLinkButton gameKey="monopoli" roomCode={roomId} className="w-full" />}
              {!myState?.is_bankrupt && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onDeclareBankrupt?.();
                  }}
                  className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#BE123C] hover:bg-[#9F1239] text-white font-display text-xs font-extrabold transition-colors"
                >
                  Menyerah dari Permainan
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
