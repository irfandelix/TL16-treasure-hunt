import React from 'react';
import { MonopoliBuildingPreview, MonopoliMiniPawnIcon } from './MonopoliIsoScene';
import { computePropertyRent, getPlayerIsoPalette } from '../lib/monopoliIso';

const getTierName = (level) => {
  const lvl = Math.floor(Number(level) || 0);
  if (lvl >= 5) return 'Apartemen';
  if (lvl > 0) return `Rumah Lvl ${lvl}`;
  return 'Tanah';
};

export default function MonopoliActionModals({
  boardData = [],
  players = [],
  properties = [],
  currentUser = { nim: '' },
  myState = null,
  playerColorOptions = [],
  showColorModal = false,
  onSelectColor,
  showAssetsModal = false,
  onCloseAssets,
  onSellProperty,
  showUpgradeModal = false,
  onCloseUpgrade,
  onUpgradeProperty,
  showBuyModal = false,
  onCloseBuy,
  onBuyProperty,
  activeTile = null,
  activeProp = null,
  showToD = false,
  todType = '',
  todQuestion = '',
  isSpinning = false,
  spinningText = 'SIAP?',
  onStartSpin,
  onStopSpin,
  onCloseToD,
  showEventCard = false,
  activeCard = { title: '', text: '' },
  onCloseEventCard
}) {
  const myProperties = properties.filter((p) => p.owner_nim === currentUser.nim);
  const myColorId = myState?.color || 'bg-green-500';

  const curUpgradeLevel = Number(activeProp?.upgrade_level) || 0;
  const nextUpgradeLevel = Math.min(5, curUpgradeLevel + 1);
  const currentRent = activeTile ? computePropertyRent(activeTile.rent, curUpgradeLevel) : 0;
  const nextRent = activeTile ? computePropertyRent(activeTile.rent, nextUpgradeLevel) : 0;
  const upgradeCost = activeTile ? Math.floor((activeTile.price || 0) * 0.5) : 0;

  return (
    <>
      {/* MODAL 1: PILIH WARNA BIDAK */}
      {showColorModal && (
        <div
          data-hud-interactive="true"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#040E09]/75 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="color-modal-title"
        >
          <div className="w-full max-w-sm rounded-2xl overflow-hidden bg-[#FFFDF8] border-2 border-[#F59E0B] shadow-2xl">
            <div className="px-5 py-4 bg-gradient-to-r from-[#0F2F20] to-[#14532D] text-[#FFFDF8]">
              <p className="font-mono text-[10px] font-bold uppercase text-[#FCD34D]">Persiapan Pion</p>
              <h2 id="color-modal-title" className="font-display text-xl font-extrabold">
                Pilih Warna Bidak
              </h2>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#57534E] mb-4">
                Warna bidakmu otomatis menandai pion, petak properti, rumah, dan apartemen di papan.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {playerColorOptions.map((c) => {
                  const takenBy = players.find((p) => p.nim !== currentUser.nim && p.color === c.id);
                  const pal = getPlayerIsoPalette(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={Boolean(takenBy)}
                      aria-label={`Pilih warna bidak ${c.label}`}
                      onClick={() => onSelectColor?.(c.id)}
                      className="min-h-[54px] px-3 py-2 rounded-xl border-2 flex items-center gap-2 font-display font-extrabold text-sm shadow-sm transition-opacity hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed"
                      style={{
                        backgroundColor: pal.pillBg,
                        color: pal.pillFg,
                        borderColor: pal.light
                      }}
                    >
                      <MonopoliMiniPawnIcon colorId={c.id} active={!takenBy} />
                      <span className="truncate">
                        {takenBy ? `${c.label} (${String(takenBy.nama || '').split(' ')[0]})` : c.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ASET PROPERTI */}
      {showAssetsModal && (
        <div
          data-hud-interactive="true"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#040E09]/75 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assets-modal-title"
          onClick={onCloseAssets}
        >
          <div
            className="w-full max-w-sm rounded-2xl overflow-hidden bg-[#FFFDF8] border-2 border-[#14532D] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#0F2F20] to-[#14532D] text-[#FFFDF8] flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase text-[#A7F3D0]">
                  Portofolio Kampus ({myProperties.length})
                </p>
                <h2 id="assets-modal-title" className="font-display text-lg font-extrabold">
                  Aset Properti Kamu
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseAssets}
                aria-label="Tutup daftar aset"
                className="w-11 h-11 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold flex items-center justify-center"
              >
                X
              </button>
            </div>

            <div className="p-4">
              <div className="max-h-[48dvh] overflow-y-auto mb-4 flex flex-col gap-2">
                {myProperties.map((prop) => {
                  const tile = boardData.find((t) => t.id === prop.tile_id);
                  if (!tile) return null;
                  const sellPrice = Math.floor((tile.price || 0) * 0.75);
                  const rentNow = computePropertyRent(tile.rent, prop.upgrade_level);
                  return (
                    <div
                      key={prop.id || prop.tile_id}
                      className="flex items-center justify-between gap-2 bg-[#F3EDE0] p-2.5 rounded-xl border border-[#DED6C6]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="shrink-0">
                          <MonopoliBuildingPreview level={prop.upgrade_level} colorId={myColorId} size={32} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display text-sm font-extrabold text-[#171513] truncate">
                            {tile.name}
                          </p>
                          <p className="font-mono text-[11px] text-[#57534E]">
                            {getTierName(prop.upgrade_level)} · Sewa Rp {rentNow}k
                          </p>
                        </div>
                      </div>
                      {!myState?.is_bankrupt && (
                        <button
                          type="button"
                          onClick={(e) => onSellProperty?.(prop, e)}
                          className="shrink-0 px-3 py-2 min-h-[44px] bg-[#BE123C] hover:bg-[#9F1239] text-xs font-extrabold rounded-xl text-white transition-colors"
                        >
                          Jual (+{sellPrice}k)
                        </button>
                      )}
                    </div>
                  );
                })}
                {myProperties.length === 0 && (
                  <p className="text-sm text-[#57534E] text-center py-7 px-4 bg-[#F3EDE0] rounded-xl border border-[#DED6C6]">
                    Kamu belum memiliki properti. Lempar dadu dan beli petak kampus!
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onCloseAssets}
                className="w-full min-h-[44px] py-2.5 bg-[#E7DFCE] hover:bg-[#DED6C6] rounded-xl font-display font-extrabold text-sm text-[#171513] transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: BELI PROPERTI */}
      {showBuyModal && activeTile && (
        <div
          data-hud-interactive="true"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#040E09]/75 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="buy-modal-title"
          onClick={onCloseBuy}
        >
          <div
            className="w-full max-w-sm rounded-2xl overflow-hidden bg-[#FFFDF8] border-2 border-[#34D399] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#0F2F20] to-[#14532D] text-[#FFFDF8] flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase text-[#A7F3D0]">
                  Petak #{activeTile.id} · Properti Bebas
                </p>
                <h2 id="buy-modal-title" className="font-display text-xl font-extrabold leading-tight">
                  Beli {activeTile.name}?
                </h2>
              </div>
              <div className="shrink-0">
                <MonopoliBuildingPreview level={0} colorId={myColorId} size={46} />
              </div>
            </div>

            <div className="p-5">
              <div className="grid grid-cols-2 gap-2.5 mb-5 p-3 rounded-xl bg-[#F3EDE0] border border-[#DED6C6] text-center">
                <div>
                  <span className="block text-[11px] text-[#57534E]">Harga Beli</span>
                  <span className="font-mono text-lg font-extrabold text-[#14532D]">
                    Rp {activeTile.price}k
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#57534E]">Sewa Awal</span>
                  <span className="font-mono text-lg font-extrabold text-[#171513]">
                    Rp {activeTile.rent}k
                  </span>
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={onBuyProperty}
                  className="flex-1 min-h-[48px] py-3 bg-[#FBBF24] hover:bg-[#F59E0B] text-[#171513] font-display font-extrabold rounded-xl shadow-[0_3px_0_#92400E] transition-colors"
                >
                  Beli Properti
                </button>
                <button
                  type="button"
                  onClick={onCloseBuy}
                  className="flex-1 min-h-[48px] py-3 bg-[#E7DFCE] hover:bg-[#DED6C6] text-[#171513] font-display font-extrabold rounded-xl transition-colors"
                >
                  Lewati
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: UPGRADE PROPERTI */}
      {showUpgradeModal && activeTile && activeProp && (
        <div
          data-hud-interactive="true"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#040E09]/75 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-modal-title"
          onClick={onCloseUpgrade}
        >
          <div
            className="w-full max-w-sm rounded-2xl overflow-hidden bg-[#FFFDF8] border-2 border-[#F59E0B] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#0F2F20] to-[#14532D] text-[#FFFDF8]">
              <p className="font-mono text-[10px] font-bold uppercase text-[#FCD34D]">
                {activeTile.name} · {getTierName(curUpgradeLevel)}
              </p>
              <h2 id="upgrade-modal-title" className="font-display text-lg font-extrabold leading-tight">
                {curUpgradeLevel >= 5
                  ? 'Apartemen Sudah Maksimal'
                  : `Tingkatkan ke ${getTierName(nextUpgradeLevel)}?`}
              </h2>
            </div>

            <div className="p-5 text-center">
              <div className="flex justify-center mb-3">
                <MonopoliBuildingPreview
                  level={curUpgradeLevel >= 5 ? 5 : nextUpgradeLevel}
                  colorId={myColorId}
                  size={64}
                />
              </div>

              {curUpgradeLevel < 5 ? (
                <>
                  <div className="flex items-center justify-center gap-3 mb-3 p-2.5 rounded-xl bg-[#F3EDE0] border border-[#DED6C6] font-mono text-xs">
                    <div>
                      <span className="block text-[10px] text-[#57534E]">Sewa Kini</span>
                      <strong className="text-[#171513]">Rp {currentRent}k</strong>
                    </div>
                    <span className="font-extrabold text-[#14532D]">&rarr;</span>
                    <div>
                      <span className="block text-[10px] text-[#57534E]">Sewa Baru</span>
                      <strong className="text-[#14532D]">Rp {nextRent}k</strong>
                    </div>
                  </div>
                  <p className="font-mono font-extrabold text-base text-[#92400E] mb-5">
                    Biaya Upgrade: Rp {upgradeCost}k
                  </p>
                </>
              ) : (
                <p className="text-sm text-[#57534E] mb-5">
                  Properti ini sudah mencapai Apartemen dengan sewa maksimal Rp {currentRent}k.
                </p>
              )}

              <div className="flex gap-2.5">
                {curUpgradeLevel < 5 && (
                  <button
                    type="button"
                    onClick={onUpgradeProperty}
                    className="flex-1 min-h-[48px] py-3 bg-[#FBBF24] hover:bg-[#F59E0B] text-[#171513] font-display font-extrabold rounded-xl shadow-[0_3px_0_#92400E] transition-colors"
                  >
                    Tingkatkan
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCloseUpgrade}
                  className="flex-1 min-h-[48px] py-3 bg-[#E7DFCE] hover:bg-[#DED6C6] text-[#171513] font-display font-extrabold rounded-xl transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: TRUTH OR DARE (LAB LINGKUNGAN) */}
      {showToD && (
        <div
          data-hud-interactive="true"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#040E09]/80 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tod-modal-title"
        >
          <div className="w-full max-w-sm rounded-2xl overflow-hidden bg-[#FFFDF8] border-2 border-[#F59E0B] shadow-2xl flex flex-col max-h-[90dvh]">
            <div className="px-5 py-4 bg-gradient-to-r from-[#0B2318] to-[#14532D] text-[#FFFDF8] flex items-center gap-3 shrink-0">
              <div className="w-11 h-11 rounded-xl bg-white/10 border border-[#FCD34D]/40 flex items-center justify-center shrink-0">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FCD34D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 3h6" />
                  <path d="M10 3v6.5L4.5 19a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9.5V3" />
                  <path d="M7.5 15h9" />
                </svg>
              </div>
              <div>
                <p className="font-mono text-[10px] font-bold tracking-wider uppercase text-[#FCD34D]">
                  Lab Lingkungan · ToD
                </p>
                <h2 id="tod-modal-title" className="font-display text-lg font-extrabold leading-tight">
                  {!todType
                    ? 'Pilih Tantanganmu'
                    : !todQuestion
                    ? 'Acak Kartu Tantangan'
                    : 'Kartu Tantangan Terbuka'}
                </h2>
              </div>
            </div>

            <div className="p-5 flex flex-col gap-4">
              {!todType ? (
                <>
                  <p className="text-sm text-[#57534E] text-center leading-relaxed">
                    Kamu berhenti di <strong className="text-[#171513]">Lab Lingkungan</strong>. Pilih kartu tantanganmu bareng teman satu ruangan:
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onStartSpin?.('TRUTH')}
                      className="min-h-[108px] p-4 rounded-2xl bg-gradient-to-b from-[#166534] to-[#14532D] hover:brightness-110 text-[#FFFDF8] border-2 border-[#34D399]/60 shadow-[0_4px_0_#092B16] flex flex-col items-center justify-center gap-1.5 transition-all"
                    >
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                      <span className="font-display text-base font-extrabold leading-none">Jujur</span>
                      <span className="font-mono text-[10px] text-[#D1FAE5]">Kartu Truth</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartSpin?.('DARE')}
                      className="min-h-[108px] p-4 rounded-2xl bg-gradient-to-b from-[#E11D48] to-[#BE123C] hover:brightness-110 text-[#FFFDF8] border-2 border-[#FDA4AF]/60 shadow-[0_4px_0_#7F0D2A] flex flex-col items-center justify-center gap-1.5 transition-all"
                    >
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                      </svg>
                      <span className="font-display text-base font-extrabold leading-none">Berani</span>
                      <span className="font-mono text-[10px] text-[#FFE4E6]">Kartu Dare</span>
                    </button>
                  </div>
                </>
              ) : !todQuestion ? (
                <>
                  <div className="tod-slot-box rounded-2xl bg-[#0B2318] border-2 border-[#F59E0B] p-4 min-h-[144px] max-h-[42dvh] overflow-y-auto flex flex-col items-center text-center shadow-inner">
                    <div className="my-auto flex flex-col items-center gap-2.5 w-full">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-extrabold uppercase shrink-0 ${
                          todType === 'TRUTH'
                            ? 'bg-[#14532D] text-[#A7F3D0] border border-[#34D399]/50'
                            : 'bg-[#9F1239] text-[#FFE4E6] border border-[#FDA4AF]/50'
                        }`}
                      >
                        Mengacak {todType}...
                      </span>
                      <p className="font-display text-base font-bold text-[#FFFDF8] leading-snug">
                        {spinningText}
                      </p>
                    </div>
                  </div>
                  {isSpinning && (
                    <button
                      type="button"
                      onClick={onStopSpin}
                      className="w-full min-h-[48px] py-3 rounded-xl bg-[#FBBF24] hover:bg-[#F59E0B] text-[#171513] font-display font-extrabold text-sm shadow-[0_4px_0_#92400E] transition-colors shrink-0"
                    >
                      Berhenti &amp; Buka Kartu
                    </button>
                  )}
                </>
              ) : (
                <>
                  <div className="tod-slot-box rounded-2xl bg-[#0B2318] border-2 border-[#34D399]/60 p-4 min-h-[144px] max-h-[42dvh] overflow-y-auto flex flex-col items-center text-center shadow-inner">
                    <div className="my-auto flex flex-col items-center gap-3 w-full">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-extrabold uppercase shrink-0 ${
                          todType === 'TRUTH'
                            ? 'bg-[#14532D] text-[#A7F3D0] border border-[#34D399]/50'
                            : 'bg-[#9F1239] text-[#FFE4E6] border border-[#FDA4AF]/50'
                        }`}
                      >
                        {todType === 'TRUTH' ? 'Jujur (Truth)' : 'Berani (Dare)'}
                      </span>
                      <p className="text-[15px] font-semibold text-[#FFFDF8] leading-relaxed">
                        {todQuestion}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseToD}
                    className="w-full min-h-[48px] py-3 rounded-xl bg-[#14532D] hover:bg-[#166534] text-[#FFFDF8] font-display font-extrabold text-sm shadow-[0_4px_0_#092B16] transition-colors shrink-0"
                  >
                    Selesai &amp; Lanjutkan
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: KARTU EVENT (DANA UMUM / KESEMPATAN) */}
      {showEventCard && (
        <div
          data-hud-interactive="true"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#040E09]/75 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
          onClick={onCloseEventCard}
        >
          <div
            className="w-full max-w-sm rounded-2xl overflow-hidden bg-[#FFFDF8] border-2 border-[#F59E0B] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#581C87] to-[#6D28D9] text-[#FFFDF8]">
              <p className="font-mono text-[10px] font-bold uppercase text-[#FDE68A]">Kartu Kejutan Kampus</p>
              <h2 id="event-modal-title" className="font-display text-xl font-extrabold">
                {activeCard.title}
              </h2>
            </div>
            <div className="p-5 text-center">
              <div className="p-4 rounded-xl bg-[#F3EDE0] border border-[#DED6C6] mb-5 max-h-[42dvh] overflow-y-auto">
                <p className="text-sm font-medium text-[#171513] leading-relaxed">{activeCard.text}</p>
              </div>
              <button
                type="button"
                onClick={onCloseEventCard}
                className="w-full min-h-[48px] py-3 rounded-xl bg-[#FBBF24] hover:bg-[#F59E0B] text-[#171513] font-display font-extrabold text-sm shadow-[0_3px_0_#92400E] transition-colors"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
