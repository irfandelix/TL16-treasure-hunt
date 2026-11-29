import React, { useEffect, useMemo, useState } from 'react';
import { ATHLETE_CHARACTERS, TRACK_TILES } from '../data/athleteCharacters';
import {
  ATHLETE_EMOTES,
  ATHLETE_TILE_SHORT_NAMES,
  getMedalStandings,
  getPlayerPalette
} from '../lib/athleteIso';
import { AthleteSkillCallout } from './AthleteSkillVfx';
import { getLocalAvatarConfig } from '../lib/avatarHelper';
import InviteLinkButton from './InviteLinkButton';
import StoryShareButton from './StoryShareButton';

const CHAR_BY_ID = Object.fromEntries(ATHLETE_CHARACTERS.map((c) => [c.id, c]));

const DIE_PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

function HighContrastDie({ value, rolling }) {
  const safeVal = Math.max(1, Math.min(6, Number(value) || 1));
  const pips = DIE_PIPS[safeVal] || DIE_PIPS[1];

  return (
    <div
      aria-hidden="true"
      className={`grid h-10 w-10 shrink-0 grid-cols-3 grid-rows-3 place-items-center rounded-[10px] border border-[#D4CBB8] bg-[#FAF6EE] p-1.5 sm:h-11 sm:w-11 sm:p-[7px] ${
        rolling ? 'ath-iso-die-spin' : ''
      }`}
    >
      {Array.from({ length: 9 }, (_, i) =>
        pips.includes(i) ? (
          <span
            key={i}
            className="h-[6px] w-[6px] rounded-full sm:h-[7px] sm:w-[7px]"
            style={{ backgroundColor: safeVal === 1 && i === 4 ? '#BE123C' : '#1C1917' }}
          />
        ) : (
          <span key={i} />
        )
      )}
    </div>
  );
}

export default function AthleteGameHud({
  roomData,
  players = [],
  myPlayer,
  currentUser,
  isTrialSession = false,
  isHost,
  isAdmin,
  isRolling,
  isStepping,
  diceValue,
  activeSkillFx,
  toastMessage,
  cameraMode,
  focusPlayerId,
  selectedTileIdx,
  sfxEnabled,
  canClarifierFixed3,
  canCompactorCrush,
  canLeachatePull,
  gravitySlideTarget,
  onRollDice,
  onClarifierFixed3,
  onCompactorCrush,
  onLeachatePull,
  onGravitySlide,
  onTriggerBotTurn,
  onStartNextRound,
  onResetGame,
  onLeaveRoom,
  onToggleOverview,
  onRefocusActive,
  onFocusPlayer,
  onToggleSfx,
  onSendEmote,
  onCloseTilePopover
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('race');
  const [emoteOpen, setEmoteOpen] = useState(false);
  const getName = (p) => p?.nama || p?.player_name || `P${p?.slot_number || 1}`;

  const standings = useMemo(() => getMedalStandings(players), [players]);

  const activeTurnPlayer = useMemo(
    () => players.find((p) => p.slot_number === roomData?.current_turn_slot) || players[0] || null,
    [players, roomData?.current_turn_slot]
  );

  const activeTurnChar = activeTurnPlayer?.active_character_id
    ? CHAR_BY_ID[activeTurnPlayer.active_character_id]
    : null;

  const myChar = myPlayer?.active_character_id ? CHAR_BY_ID[myPlayer.active_character_id] : null;

  const isMyTurn =
    roomData?.status === 'RACING' &&
    Boolean(myPlayer) &&
    roomData?.current_turn_slot === myPlayer.slot_number;

  const isBotTurn =
    roomData?.status === 'RACING' &&
    Boolean(activeTurnPlayer) &&
    Boolean(activeTurnPlayer.is_bot);

  const showRefocus =
    roomData?.status === 'RACING' &&
    (cameraMode !== 'follow' || (focusPlayerId && activeTurnPlayer && focusPlayerId !== activeTurnPlayer.id));

  const selectedTile =
    selectedTileIdx !== null && selectedTileIdx !== undefined
      ? TRACK_TILES[selectedTileIdx] || null
      : null;

  const selectedTileRunners = useMemo(() => {
    if (!selectedTile) return [];
    return players.filter((p) => {
      if (!p.active_character_id) return false;
      const pos = p.position >= 24 ? 0 : Math.max(0, p.position || 0);
      return pos === selectedTile.index;
    });
  }, [players, selectedTile]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setEmoteOpen(false);
        onCloseTilePopover?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCloseTilePopover]);

  const myRank = useMemo(() => {
    if (!myPlayer) return 1;
    const idx = standings.findIndex((p) => p.id === myPlayer.id);
    return idx >= 0 ? idx + 1 : 1;
  }, [standings, myPlayer]);

  const champion = standings[0] || null;
  const actionDisabled = isRolling || isStepping;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Bar */}
      <header className="flex items-start justify-between gap-2 sm:gap-3">
        <div data-hud="true" className="pointer-events-auto flex max-w-[58%] flex-col gap-1.5 sm:max-w-[70%]">
          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#DED6C6] bg-[#FFFDF9] px-2.5 py-1.5 text-[11px] font-semibold text-[#1C1917] shadow-sm sm:px-3 sm:text-xs">
            <span className="tabular-nums">
              Ronde {roomData?.current_round || 1} / {roomData?.total_rounds || 4}
            </span>
            <span aria-hidden="true" className="h-3 w-px bg-[#DED6C6]" />
            <span className="font-mono text-[11px] font-bold text-[#14532D]">#{roomData?.room_code}</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {players.map((p) => {
              const ch = p.active_character_id ? CHAR_BY_ID[p.active_character_id] : null;
              const pct = Math.min(100, Math.round(((p.position || 0) / 24) * 100));
              const isFocused = focusPlayerId === p.id || (cameraMode === 'follow' && !focusPlayerId && activeTurnPlayer?.id === p.id);
              const palette = getPlayerPalette(p.slot_number);
              const shortName = getName(p).split(' ')[0];

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onFocusPlayer?.(p.id)}
                  aria-label={`Fokus ke ${getName(p)}, progres ${pct} persen, ${p.score || 0} medali`}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl border bg-[#FFFDF9] px-2 py-1 text-left shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#14532D] sm:px-2.5 sm:py-1.5 ${
                    isFocused ? 'border-[#14532D] ring-1 ring-[#14532D]/30' : 'border-[#DED6C6] hover:bg-[#FAF6EE]'
                  }`}
                >
                  {ch ? (
                    <img src={ch.image} alt={ch.name} width={30} height={30} className="h-7 w-7 shrink-0 object-contain sm:h-8 sm:w-8" />
                  ) : (
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold"
                      style={{ backgroundColor: palette.pillBg, color: palette.pillFg }}
                    >
                      P{p.slot_number}
                    </span>
                  )}
                  <span className="hidden min-w-0 flex-col sm:flex">
                    <span className="max-w-[96px] truncate text-xs font-bold leading-tight text-[#1C1917]">
                      P{p.slot_number} {shortName}
                    </span>
                    <span className="font-mono text-[11px] font-semibold leading-tight text-[#57534E] tabular-nums">
                      {pct}% · {p.score || 0} Medali
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Turn Card */}
        {activeTurnPlayer && (
          <div
            data-hud="true"
            className="pointer-events-auto flex max-w-[42%] shrink-0 items-center gap-2 rounded-[14px] border border-[#DED6C6] bg-[#FFFDF9] py-1.5 pl-2 pr-2.5 shadow-sm sm:max-w-none sm:gap-2.5 sm:py-2 sm:pl-2.5 sm:pr-3.5"
          >
            {activeTurnChar && (
              <img
                src={activeTurnChar.image}
                alt={activeTurnChar.name}
                width={36}
                height={36}
                className="h-8 w-8 shrink-0 object-contain sm:h-9 sm:w-9"
              />
            )}
            <div className="min-w-0">
              <div
                className="max-w-[96px] truncate text-[13px] font-bold leading-tight text-[#1C1917] sm:max-w-[160px] sm:text-sm"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isMyTurn ? 'Giliran Kamu' : `Giliran ${getName(activeTurnPlayer).split(' ')[0]}`}
              </div>
              <div className="max-w-[96px] truncate text-[11px] font-semibold leading-tight text-[#57534E] sm:max-w-[160px]">
                {activeTurnChar ? activeTurnChar.name : 'Menyiapkan Atlet'}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Center-Top Notifications & Refocus Pill */}
      <div className="pointer-events-none absolute left-1/2 top-[96px] z-30 flex -translate-x-1/2 flex-col items-center gap-2 sm:top-[92px]">
        <AthleteSkillCallout key={activeSkillFx?.id || 'none'} effect={activeSkillFx} />

        {toastMessage && !activeSkillFx && (
          <div
            role="status"
            aria-live="polite"
            className="max-w-[min(360px,calc(100vw-28px))] rounded-xl border border-[#DED6C6] bg-[#FFFDF9] px-3.5 py-2 text-center text-xs font-semibold text-[#1C1917] shadow-md"
          >
            {toastMessage}
          </div>
        )}

        {showRefocus && (
          <button
            type="button"
            data-hud="true"
            onClick={onRefocusActive}
            className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DED6C6] bg-[#FFFDF9] px-3.5 py-2 text-xs font-bold text-[#14532D] shadow-md transition-colors hover:bg-[#FAF6EE] focus-visible:outline-2 focus-visible:outline-[#14532D]"
          >
            Fokus ke Pelari Aktif
          </button>
        )}
      </div>

      {/* Right Control Rail */}
      <nav
        data-hud="true"
        aria-label="Kontrol stadion"
        className="pointer-events-auto absolute right-2.5 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-1.5 sm:right-4 sm:gap-2"
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setEmoteOpen((v) => !v)}
            aria-label="Kirim reaksi cepat"
            aria-expanded={emoteOpen}
            className={`flex min-h-[46px] min-w-[46px] flex-col items-center justify-center gap-0.5 rounded-[13px] border px-1.5 py-1 text-[11px] font-bold shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#14532D] sm:min-h-[50px] sm:min-w-[50px] ${
              emoteOpen
                ? 'border-[#14532D] bg-[#14532D] text-[#FFFDF9]'
                : 'border-[#DED6C6] bg-[#FFFDF9] text-[#1C1917] hover:bg-[#FAF6EE]'
            }`}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span>Emote</span>
          </button>

          {emoteOpen && (
            <div
              role="menu"
              aria-label="Pilih reaksi cepat"
              className="absolute right-[56px] top-0 z-30 grid w-[196px] grid-cols-2 gap-1.5 rounded-[14px] border border-[#DED6C6] bg-[#FFFDF9] p-2 shadow-lg"
            >
              {ATHLETE_EMOTES.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSendEmote?.(em.text);
                    setEmoteOpen(false);
                  }}
                  className="min-h-[44px] rounded-[10px] border border-[#DED6C6] bg-[#FAF6EE] px-2 py-1.5 text-xs font-bold text-[#1C1917] transition-colors hover:bg-[#14532D] hover:text-[#FFFDF9] focus-visible:outline-2 focus-visible:outline-[#14532D]"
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
          aria-label={cameraMode === 'overview' ? 'Fokus ke pelari aktif' : 'Lihat satu stadion penuh'}
          className={`flex min-h-[46px] min-w-[46px] flex-col items-center justify-center gap-0.5 rounded-[13px] border px-1.5 py-1 text-[11px] font-bold shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#14532D] sm:min-h-[50px] sm:min-w-[50px] ${
            cameraMode === 'overview'
              ? 'border-[#14532D] bg-[#14532D] text-[#FFFDF9]'
              : 'border-[#DED6C6] bg-[#FFFDF9] text-[#1C1917] hover:bg-[#FAF6EE]'
          }`}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
            <line x1="8" y1="2" x2="8" y2="18" />
            <line x1="16" y1="6" x2="16" y2="22" />
          </svg>
          <span>{cameraMode === 'overview' ? 'Fokus' : 'Peta'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSfx}
          aria-label={sfxEnabled ? 'Matikan suara efek' : 'Aktifkan suara efek'}
          className={`flex min-h-[46px] min-w-[46px] flex-col items-center justify-center gap-0.5 rounded-[13px] border px-1.5 py-1 text-[11px] font-bold shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#14532D] sm:min-h-[50px] sm:min-w-[50px] ${
            !sfxEnabled
              ? 'border-[#14532D] bg-[#14532D] text-[#FFFDF9]'
              : 'border-[#DED6C6] bg-[#FFFDF9] text-[#1C1917] hover:bg-[#FAF6EE]'
          }`}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            {sfxEnabled ? (
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            ) : (
              <>
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </>
            )}
          </svg>
          <span>{sfxEnabled ? 'Suara' : 'Senyap'}</span>
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Buka info atlet dan klasemen medali"
          className="flex min-h-[46px] min-w-[46px] flex-col items-center justify-center gap-0.5 rounded-[13px] border border-[#DED6C6] bg-[#FFFDF9] px-1.5 py-1 text-[11px] font-bold text-[#1C1917] shadow-sm transition-colors hover:bg-[#FAF6EE] focus-visible:outline-2 focus-visible:outline-[#14532D] sm:min-h-[50px] sm:min-w-[50px]"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <line x1="3" y1="6" x2="3.01" y2="6" />
            <line x1="3" y1="12" x2="3.01" y2="12" />
            <line x1="3" y1="18" x2="3.01" y2="18" />
          </svg>
          <span>Info</span>
        </button>
      </nav>

      {/* Selected Tile Detail Popover */}
      {selectedTile && roomData?.status === 'RACING' && (
        <div
          data-hud="true"
          role="dialog"
          aria-label={`Detail petak ${selectedTile.index}`}
          className="pointer-events-auto absolute bottom-[148px] left-1/2 z-30 w-[min(320px,calc(100vw-24px))] -translate-x-1/2 rounded-[14px] border border-[#DED6C6] bg-[#FFFDF9] p-3 shadow-lg sm:bottom-[94px]"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[13px] font-bold text-[#1C1917]" style={{ fontFamily: 'var(--font-display)' }}>
                Petak #{selectedTile.index} · {ATHLETE_TILE_SHORT_NAMES[selectedTile.index] || 'Lintasan Atletik'}
              </div>
              <p className="mt-0.5 text-xs text-[#57534E]">
                {selectedTile.desc || 'Lintasan standar tanpa bonus atau penalti.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseTilePopover}
              aria-label="Tutup info petak"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[#DED6C6] bg-[#FAF6EE] text-base font-bold text-[#1C1917] hover:bg-[#F3EDE0]"
            >
              ×
            </button>
          </div>
          {selectedTileRunners.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[#DED6C6] pt-2">
              {selectedTileRunners.map((r) => {
                const pal = getPlayerPalette(r.slot_number);
                return (
                  <span
                    key={r.id}
                    className="rounded-md px-2 py-0.5 font-mono text-[11px] font-bold"
                    style={{ backgroundColor: pal.pillBg, color: pal.pillFg }}
                  >
                    P{r.slot_number} {getName(r).split(' ')[0]}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Bottom Dock */}
      {roomData?.status === 'RACING' && (
        <footer className="flex flex-col items-stretch justify-between gap-2 sm:flex-row sm:items-end sm:gap-3">
          {myChar ? (
            <div
              data-hud="true"
              className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-[14px] border border-[#DED6C6] bg-[#FFFDF9] px-2.5 py-2 shadow-sm sm:max-w-[360px] sm:px-3"
            >
              <img src={myChar.image} alt={myChar.name} width={38} height={38} className="h-8 w-8 shrink-0 object-contain sm:h-10 sm:w-10" />
              <div className="min-w-0">
                <div className="truncate text-[13px] font-bold leading-tight text-[#1C1917]">
                  {myChar.name} · {myChar.skillName}
                </div>
                <div className="hidden text-[11px] leading-snug text-[#57534E] sm:line-clamp-2 sm:block">
                  {myChar.skillDesc}
                </div>
              </div>
            </div>
          ) : (
            <div />
          )}

          <div
            data-hud="true"
            className="pointer-events-auto flex w-full items-center justify-between gap-2 rounded-2xl border border-[#DED6C6] bg-[#FFFDF9] p-1.5 shadow-md sm:w-auto sm:justify-end sm:p-2"
          >
            <div className="flex items-center gap-2 px-1">
              <HighContrastDie value={diceValue} rolling={isRolling} />
              <span className="font-mono text-xs font-bold text-[#1C1917] tabular-nums">
                {isRolling ? 'Acak...' : `${diceValue || 1} Petak`}
              </span>
            </div>

            {isMyTurn && (
              <div className="flex flex-1 items-center justify-end gap-1.5 sm:flex-none">
                {canClarifierFixed3 && (
                  <button
                    type="button"
                    disabled={actionDisabled}
                    onClick={onClarifierFixed3}
                    className="min-h-[46px] rounded-xl bg-[#115E59] px-3 py-2 text-xs font-bold text-[#FFFDF9] transition-colors hover:bg-[#134E4A] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#14532D] sm:text-[13px]"
                  >
                    Maju 3
                  </button>
                )}
                {canCompactorCrush && (
                  <button
                    type="button"
                    disabled={actionDisabled}
                    onClick={onCompactorCrush}
                    className="min-h-[46px] rounded-xl bg-[#115E59] px-3 py-2 text-xs font-bold text-[#FFFDF9] transition-colors hover:bg-[#134E4A] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#14532D] sm:text-[13px]"
                  >
                    Crush -1
                  </button>
                )}
                {canLeachatePull && (
                  <button
                    type="button"
                    disabled={actionDisabled}
                    onClick={onLeachatePull}
                    className="min-h-[46px] rounded-xl bg-[#115E59] px-3 py-2 text-xs font-bold text-[#FFFDF9] transition-colors hover:bg-[#134E4A] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#14532D] sm:text-[13px]"
                  >
                    Tarik -2
                  </button>
                )}
                {gravitySlideTarget && (
                  <button
                    type="button"
                    disabled={actionDisabled}
                    onClick={() => onGravitySlide?.(gravitySlideTarget)}
                    className="min-h-[46px] rounded-xl bg-[#115E59] px-3 py-2 text-xs font-bold text-[#FFFDF9] transition-colors hover:bg-[#134E4A] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#14532D] sm:text-[13px]"
                  >
                    Luncur +{gravitySlideTarget.position - (myPlayer?.position || 0)}
                  </button>
                )}

                <button
                  type="button"
                  disabled={actionDisabled}
                  onClick={onRollDice}
                  className="min-h-[46px] flex-1 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-bold text-[#FFFDF9] transition-colors hover:bg-[#166534] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#14532D] sm:flex-none sm:px-5 sm:text-[15px]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {isRolling ? 'Melempar...' : isStepping ? 'Melaju...' : 'Lempar Dadu'}
                </button>
              </div>
            )}

            {!isMyTurn && isBotTurn && isHost && (
              <button
                type="button"
                disabled={actionDisabled}
                onClick={onTriggerBotTurn}
                className="min-h-[46px] rounded-xl bg-[#115E59] px-4 py-2 text-xs font-bold text-[#FFFDF9] transition-colors hover:bg-[#134E4A] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#14532D] sm:text-sm"
              >
                {actionDisabled ? 'Bot Melaju...' : 'Jalankan Bot'}
              </button>
            )}

            {!isMyTurn && !(isBotTurn && isHost) && (
              <div className="px-2 text-xs font-semibold text-[#57534E]">
                Menunggu {getName(activeTurnPlayer).split(' ')[0]}...
              </div>
            )}
          </div>
        </footer>
      )}

      {/* ROUND_OVER Centered Warm Paper Summary Card */}
      {roomData?.status === 'ROUND_OVER' && (
        <div
          data-hud="true"
          className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#0A160F]/55 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Hasil Ronde ${roomData.current_round}`}
            className="max-h-[calc(100%-16px)] w-full max-w-[420px] overflow-y-auto rounded-2xl border border-[#DED6C6] bg-[#FFFDF9] p-5 shadow-xl"
          >
            <h2
              className="text-xl font-bold text-[#14532D]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Ronde {roomData.current_round} Selesai
            </h2>
            <p className="mt-1 text-sm font-medium text-[#57534E]">
              {roomData.last_action || 'Balapan ronde ini telah berakhir.'}
            </p>

            <div className="mt-4 flex flex-col gap-2">
              {standings.map((p, idx) => {
                const pal = getPlayerPalette(p.slot_number);
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-[#DED6C6] bg-[#FAF6EE] px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold"
                        style={{ backgroundColor: pal.pillBg, color: pal.pillFg }}
                      >
                        #{idx + 1}
                      </span>
                      <span className="text-sm font-bold text-[#1C1917]">{getName(p)}</span>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#14532D] tabular-nums">
                      {p.score || 0} Medali
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4">
              {isHost ? (
                <button
                  type="button"
                  onClick={onStartNextRound}
                  className="min-h-[48px] w-full rounded-xl bg-[#14532D] px-4 py-2.5 text-sm font-bold text-[#FFFDF9] transition-colors hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Lanjut ke Ronde {(roomData.current_round || 1) + 1}
                </button>
              ) : (
                <p className="rounded-xl border border-[#DED6C6] bg-[#FAF6EE] py-3 text-center text-xs font-semibold text-[#57534E]">
                  Menunggu Host memulai Ronde {(roomData.current_round || 1) + 1}...
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* GAME_OVER Unified Modal */}
      {roomData?.status === 'GAME_OVER' && (
        <div
          data-hud="true"
          className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#0A160F]/65 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Hasil Akhir Olimpiade TL 2016"
            className="max-h-[calc(100%-16px)] w-full max-w-[440px] overflow-y-auto rounded-2xl border border-[#DED6C6] bg-[#FFFDF9] p-5 shadow-xl"
          >
            <h2
              className="text-2xl font-bold text-[#14532D]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Juara Olimpiade TL 2016
            </h2>
            <p className="mt-1 text-sm font-medium text-[#57534E]">
              {champion
                ? `${getName(champion)} menjuarai Eco-Olimpiade dengan ${champion.score || 0} medali.`
                : 'Seluruh ronde balapan selesai.'}
            </p>

            <div className="mt-4 flex flex-col gap-2">
              {standings.map((p, idx) => {
                const pal = getPlayerPalette(p.slot_number);
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${
                      idx === 0
                        ? 'border-[#D97706] bg-[#FEF3C7]/60'
                        : 'border-[#DED6C6] bg-[#FAF6EE]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold"
                        style={{ backgroundColor: pal.pillBg, color: pal.pillFg }}
                      >
                        #{idx + 1}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-[#1C1917]">{getName(p)}</div>
                        <div className="font-mono text-[11px] text-[#57534E]">
                          {p.is_bot ? 'Bot Simulasi' : `NIM ${p.nim || '-'}`}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-xs font-bold text-[#14532D] tabular-nums">
                        {p.score || 0} Medali
                      </div>
                      {!p.is_bot && idx < 3 && (
                        <div className="font-mono text-[11px] font-semibold text-[#B45309]">
                          {isTrialSession ? 'Mode Uji Coba' : `+${[3000, 1500, 750][idx]} Poin`}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <StoryShareButton
                label="Bagikan Hasil Turnamen ke IG Story"
                variant="primary"
                className="w-full"
                getPayload={() => {
                  const winner = standings[0];
                  const isMeWinner = winner?.nim === currentUser?.nim;
                  const myEntry = standings.find((p) => p.nim === currentUser?.nim);
                  const rankNum = myEntry ? standings.indexOf(myEntry) + 1 : myRank;
                  return {
                    variant: 'session',
                    badge: 'MAGICAL ATHLETE TL16',
                    name: currentUser?.nama || 'Alumni TL 2016',
                    subtitle: `Ruang ${roomData?.room_code || '-'}  |  Turnamen 4 Ronde`,
                    nim: currentUser?.nim || '',
                    avatarConfig: getLocalAvatarConfig(currentUser?.nim || ''),
                    accent: isMeWinner ? '#B45309' : '#14532D',
                    ringColor: isMeWinner ? '#D97706' : '#14532D',
                    scoreText: isMeWinner
                      ? 'JUARA OLIMPIADE TL16!'
                      : rankNum
                      ? `PERINGKAT #${rankNum}`
                      : 'TURNAMEN SELESAI',
                    scoreLabel: winner
                      ? `Juara sesi: ${getName(winner)} (${winner.score || 0} Medali)`
                      : 'Turnamen 4 Ronde Selesai',
                    sessionTitle: 'PESERTA BALAPAN SESI INI',
                    sessionPlayers: standings.map((p, idx) => ({
                      rank: `#${idx + 1}`,
                      nama: getName(p),
                      meta: p.is_bot ? 'Bot Simulasi' : `NIM ${p.nim}`,
                      scoreText: `${p.score || 0} Medali`,
                      isMe: p.nim === currentUser?.nim
                    })),
                    filename: `magical-athlete-tl16-${roomData?.room_code || 'turnamen'}.png`,
                    shareTitle: 'Hasil Turnamen Magical Athlete TL16',
                    shareText: `Turnamen 4 ronde Magical Athlete TL16 di ruang ${roomData?.room_code || ''} selesai!`
                  };
                }}
              />

              {(isHost || isAdmin) && (
                <button
                  type="button"
                  onClick={onResetGame}
                  className="min-h-[46px] w-full rounded-xl bg-[#14532D] px-4 py-2 text-sm font-bold text-[#FFFDF9] transition-colors hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Mulai Pertandingan Baru
                </button>
              )}

              <button
                type="button"
                onClick={onLeaveRoom}
                className="min-h-[44px] w-full rounded-xl border border-[#DED6C6] bg-[#FAF6EE] px-4 py-2 text-xs font-bold text-[#1C1917] transition-colors hover:bg-[#F3EDE0] focus-visible:outline-2 focus-visible:outline-[#14532D]"
              >
                Kembali ke Lobby
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2-Tab Info Drawer */}
      {drawerOpen && (
        <div
          data-hud="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
          className="pointer-events-auto absolute inset-0 z-40 flex justify-end bg-[#0A160F]/55"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Info Atlet dan Klasemen Medali"
            className="flex h-full w-[min(360px,92vw)] flex-col border-l border-[#DED6C6] bg-[#FFFDF9] shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#DED6C6] px-4 py-3">
              <div className="text-base font-bold text-[#1C1917]" style={{ fontFamily: 'var(--font-display)' }}>
                Stadion TL 2016
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup panel info"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#DED6C6] bg-[#FAF6EE] text-lg font-bold text-[#1C1917] hover:bg-[#F3EDE0]"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 border-b border-[#DED6C6] bg-[#FAF6EE] p-2.5">
              <button
                type="button"
                onClick={() => setDrawerTab('race')}
                className={`min-h-[44px] rounded-[10px] border text-xs font-bold transition-colors ${
                  drawerTab === 'race'
                    ? 'border-[#14532D] bg-[#14532D] text-[#FFFDF9]'
                    : 'border-[#DED6C6] bg-[#FFFDF9] text-[#57534E]'
                }`}
              >
                Atlet Ronde Ini
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('medals')}
                className={`min-h-[44px] rounded-[10px] border text-xs font-bold transition-colors ${
                  drawerTab === 'medals'
                    ? 'border-[#14532D] bg-[#14532D] text-[#FFFDF9]'
                    : 'border-[#DED6C6] bg-[#FFFDF9] text-[#57534E]'
                }`}
              >
                Klasemen Medali
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-3">
              {drawerTab === 'race' &&
                players.map((p) => {
                  const ch = p.active_character_id ? CHAR_BY_ID[p.active_character_id] : null;
                  const pal = getPlayerPalette(p.slot_number);
                  return (
                    <div
                      key={p.id}
                      className="flex items-start gap-2.5 rounded-xl border border-[#DED6C6] bg-[#FAF6EE] p-2.5"
                    >
                      {ch ? (
                        <img src={ch.image} alt={ch.name} width={40} height={40} className="h-10 w-10 shrink-0 object-contain" />
                      ) : (
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold"
                          style={{ backgroundColor: pal.pillBg, color: pal.pillFg }}
                        >
                          P{p.slot_number}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13px] font-bold text-[#1C1917]">
                            P{p.slot_number} {getName(p)}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] font-bold text-[#14532D] tabular-nums">
                            Petak #{p.position || 0}
                          </span>
                        </div>
                        {ch && (
                          <>
                            <div className="mt-0.5 text-xs font-semibold text-[#14532D]">
                              {ch.name} · {ch.skillName}
                            </div>
                            <p className="mt-0.5 text-[11px] leading-snug text-[#57534E]">{ch.skillDesc}</p>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}

              {drawerTab === 'medals' &&
                standings.map((p, idx) => {
                  const pal = getPlayerPalette(p.slot_number);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-[#DED6C6] bg-[#FAF6EE] px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-bold"
                          style={{ backgroundColor: pal.pillBg, color: pal.pillFg }}
                        >
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="text-[13px] font-bold text-[#1C1917]">{getName(p)}</div>
                          <div className="text-[11px] text-[#57534E]">
                            Petak #{p.position || 0} / 24
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#14532D] tabular-nums">
                        {p.score || 0} Medali
                      </span>
                    </div>
                  );
                })}
            </div>

            <div className="flex flex-col gap-2 border-t border-[#DED6C6] bg-[#FAF6EE] p-3">
              {roomData?.room_code && (
                <InviteLinkButton
                  gameKey="athlete"
                  roomCode={roomData.room_code}
                  label="Salin Link Room"
                  className="w-full"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onLeaveRoom?.();
                }}
                className="min-h-[44px] w-full rounded-xl border border-[#DED6C6] bg-[#FFFDF9] px-3 py-2 text-xs font-bold text-[#BE123C] transition-colors hover:bg-[#FEF2F2]"
              >
                Keluar dari Arena
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
