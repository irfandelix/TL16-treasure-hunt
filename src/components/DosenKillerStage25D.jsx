import React from 'react';
import {
  getDkPawnPalette,
  getPlayerShortName,
  getRoleMeta
} from '../lib/dosenKillerLogic';

const SEATS_8 = [
  { x: 174, y: 286 },
  { x: 294, y: 300 },
  { x: 414, y: 300 },
  { x: 534, y: 286 },
  { x: 132, y: 398 },
  { x: 274, y: 418 },
  { x: 434, y: 418 },
  { x: 576, y: 398 }
];

const SEATS_12 = [
  { x: 108, y: 288 },
  { x: 206, y: 298 },
  { x: 304, y: 304 },
  { x: 404, y: 304 },
  { x: 502, y: 298 },
  { x: 600, y: 288 },
  { x: 84, y: 400 },
  { x: 192, y: 414 },
  { x: 300, y: 420 },
  { x: 408, y: 420 },
  { x: 516, y: 414 },
  { x: 624, y: 400 }
];

const PHASE_LABELS = {
  MALAM: 'Malam',
  PAGI: 'Kabar Pagi',
  DISKUSI: 'Diskusi',
  VOTING: 'Voting',
  EKSEKUSI: 'Eksekusi'
};

function MonopoliPawnSvg({ nim, palette, mode = 'seated', scale = 1.12 }) {
  const safeId = `dk-pawn-${String(nim).replace(/[^a-zA-Z0-9_-]/g, '')}-${mode}`;

  if (mode === 'walking') {
    const tx = -28 * scale;
    const ty = -63 * scale;
    return (
      <g>
        <ellipse cx="0" cy="0" rx={12.5 * scale} ry={4.3 * scale} fill="rgba(10, 20, 15, 0.34)" />
        <g className="dk-walker-body">
          <g transform={`translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) scale(${scale})`}>
            <defs>
              <linearGradient id={safeId} x1="12" y1="8" x2="46" y2="62" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="38%" stopColor={palette.light} />
                <stop offset="100%" stopColor={palette.main} />
              </linearGradient>
            </defs>
            <path
              d="M21 44 L19 60 C19 63, 24 63, 25 60 L27 48 L29 48 L31 60 C32 63, 37 63, 37 60 L35 44 C39 42, 41 37, 39 32 C37 28, 34 26, 28 26 C22 26, 19 28, 17 32 C15 37, 17 42, 21 44 Z"
              fill={`url(#${safeId})`}
              stroke={palette.dark}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="28" cy="14" r="10" fill={`url(#${safeId})`} stroke={palette.dark} strokeWidth="1.8" />
            <ellipse cx="24.5" cy="10.5" rx="3" ry="2" fill="#FFFFFF" opacity="0.75" />
          </g>
        </g>
      </g>
    );
  }

  const tx = -28 * scale;
  const ty = -46.5 * scale;
  return (
    <g transform={`translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) scale(${scale})`}>
      <defs>
        <linearGradient id={safeId} x1="12" y1="8" x2="46" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="38%" stopColor={palette.light} />
          <stop offset="100%" stopColor={palette.main} />
        </linearGradient>
      </defs>
      <path
        d="M19 46 L17 32 C19 28, 22 26, 28 26 C34 26, 37 28, 39 32 L37 46 Z"
        fill={`url(#${safeId})`}
        stroke={palette.dark}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="28" cy="14" r="10" fill={`url(#${safeId})`} stroke={palette.dark} strokeWidth="1.8" />
      <ellipse cx="24.5" cy="10.5" rx="3" ry="2" fill="#FFFFFF" opacity="0.75" />
    </g>
  );
}

export default function DosenKillerStage25D({
  faseGame,
  ronde = 1,
  roomCode = '',
  sisaWaktu = 0,
  peranKu,
  isHidup,
  myNim,
  seatPlayers = [],
  totalParticipants = 0,
  aliveCount = 0,
  deadCount = 0,
  selectedTargetNim = '',
  isVoteLocked = false,
  voteCountsMap = {},
  victimNim = null,
  doAnimKey = 0,
  pesanPengumuman = '',
  muted = false,
  onToggleMute,
  onOpenRoleModal,
  onSelectDesk
}) {
  const isNight = faseGame === 'MALAM';
  const roleMeta = getRoleMeta(peranKu);
  const useCompact12 = seatPlayers.length > 8;
  const seatCoords = useCompact12 ? SEATS_12 : SEATS_8;
  const deskScale = useCompact12 ? 0.82 : 1;
  const pawnScale = useCompact12 ? 0.94 : 1.12;

  const canClickDesks =
    isHidup &&
    ((faseGame === 'MALAM' && (peranKu === 'DOSEN_KILLER' || peranKu === 'AHLI')) ||
      (faseGame === 'VOTING' && !isVoteLocked));

  const isDoSceneActive = Boolean(victimNim && (faseGame === 'EKSEKUSI' || faseGame === 'PAGI'));
  const victimIndex = isDoSceneActive ? seatPlayers.findIndex((p) => p.nim === victimNim) : -1;
  const victimPlayer = victimIndex >= 0 ? seatPlayers[victimIndex] : null;
  const victimPos = victimIndex >= 0 ? seatCoords[victimIndex] : null;

  const boardTitle =
    faseGame === 'MALAM'
      ? `Malam · Ronde ${ronde}`
      : faseGame === 'PAGI'
      ? 'Kabar Pagi Kampus'
      : faseGame === 'DISKUSI'
      ? 'Sidang Diskusi Kelas'
      : faseGame === 'VOTING'
      ? 'Pemungutan Suara'
      : 'Keputusan Sidang';

  const boardSub =
    faseGame === 'MALAM'
      ? 'Kelas gelap. Peran khusus memilih target secara rahasia.'
      : faseGame === 'PAGI'
      ? (pesanPengumuman || 'Pengumuman kejadian semalam.').slice(0, 62)
      : faseGame === 'DISKUSI'
      ? 'Amati jawaban teman dan cari Dosen Killer yang menyamar.'
      : faseGame === 'VOTING'
      ? 'Pilih 1 nama yang paling mencurigakan sebelum waktu habis.'
      : 'Hasil suara diumumkan dan peran dibuka.';

  const deskTop = isNight ? '#5C3F28' : '#C99B6B';
  const deskFront = isNight ? '#3E2918' : '#9B6F42';
  const deskSide = isNight ? '#2B1C10' : '#7C5630';

  return (
    <section
      aria-label="Panggung Ruang Sidang 2.5D"
      className="relative flex flex-col justify-between overflow-hidden h-full transition-colors duration-300"
      style={{
        background: isNight
          ? 'linear-gradient(180deg, #0E2118 0%, #0A1812 56%, #07120D 100%)'
          : 'linear-gradient(180deg, #EFE7D6 0%, #DFD3BC 52%, #CFC0A3 100%)'
      }}
    >
      {/* Top Editorial Plaque Strip */}
      <header className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-4 pt-2.5 sm:pt-3.5 pb-1">
        <div
          className={`inline-flex items-center gap-2 min-h-[44px] px-3 sm:px-3.5 rounded-[10px] border min-w-0 ${
            isNight
              ? 'bg-[#11231B] border-[#254637] text-[#F5EFE4]'
              : 'bg-[#FFFDF9] border-[#D6CBB6] text-[#1C1917]'
          }`}
        >
          <span className="font-bold text-sm sm:text-base leading-none truncate">
            {PHASE_LABELS[faseGame] || faseGame}
          </span>
          <span
            aria-hidden="true"
            className={`w-px h-3.5 shrink-0 ${isNight ? 'bg-[#254637]' : 'bg-[#D6CBB6]'}`}
          />
          <span
            className={`font-mono text-[11px] sm:text-xs font-semibold tabular-nums whitespace-nowrap ${
              isNight ? 'text-[#B6C7BD]' : 'text-[#57534E]'
            }`}
          >
            <span className="sm:hidden">R{ronde}</span>
            <span className="hidden sm:inline">Ronde {ronde} · #{roomCode}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenRoleModal}
            aria-label="Buka kartu peran rahasia"
            className={`min-h-[44px] max-w-[110px] sm:max-w-none truncate px-2.5 sm:px-3.5 rounded-[10px] border text-xs sm:text-[13px] font-bold transition-colors whitespace-nowrap ${
              peranKu === 'DOSEN_KILLER'
                ? isNight
                  ? 'bg-[#11231B] border-[#E11D48] text-[#FDA4AF] hover:bg-[#172E24]'
                  : 'bg-[#FFFDF9] border-[#9F1239] text-[#9F1239] hover:bg-[#FCE7EC]'
                : isNight
                ? 'bg-[#11231B] border-[#254637] text-[#F5EFE4] hover:bg-[#172E24]'
                : 'bg-[#FFFDF9] border-[#D6CBB6] text-[#1C1917] hover:bg-[#F6F0E4]'
            }`}
          >
            {roleMeta.name}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Aktifkan efek suara' : 'Matikan efek suara'}
            aria-pressed={muted}
            className={`min-h-[44px] min-w-[44px] px-2.5 rounded-[10px] border text-xs font-bold transition-colors ${
              isNight
                ? 'bg-[#172E24] border-[#254637] text-[#F5EFE4] hover:bg-[#1F3C2F]'
                : 'bg-[#F6F0E4] border-[#D6CBB6] text-[#1C1917] hover:bg-[#EAE1CE]'
            }`}
          >
            {muted ? 'Senyap' : 'Suara'}
          </button>

          <div
            role="timer"
            aria-label={`Sisa waktu ${sisaWaktu} detik`}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[48px] px-2.5 sm:px-3 rounded-[10px] bg-[#FEF3C7] border border-[#D97706] text-[#78350F] font-mono text-xs sm:text-[13px] font-bold tabular-nums"
          >
            {sisaWaktu}d
          </div>
        </div>
      </header>

      {/* 2.5D Lecture Hall Amphitheater SVG */}
      <div className="flex-1 min-h-0 flex items-center justify-center px-2 sm:px-3.5 py-1">
        <svg
          className="w-full h-full max-w-[820px] max-h-[540px] block"
          viewBox="0 0 708 468"
          fill="none"
          role="group"
          aria-label="Ruang sidang kuliah amphitheater 2.5D"
        >
          <defs>
            <clipPath id="dk-classroom-door-clip">
              <rect x="38" y="80" width="670" height="388" />
            </clipPath>
          </defs>

          {/* Back Wall & Timber Wainscoting */}
          <rect x="0" y="0" width="708" height="214" fill={isNight ? '#10221A' : '#EFE7D6'} />
          <rect x="0" y="198" width="708" height="16" fill={isNight ? '#24180F' : '#B5895A'} />

          {/* Stepped Amphitheater Risers */}
          <polygon points="0,214 708,214 708,468 0,468" fill={isNight ? '#0B1812' : '#DFD3BC'} />
          <polygon
            points="24,252 684,252 708,348 0,348"
            fill={isNight ? '#11241B' : '#D4C5AA'}
            stroke={isNight ? '#1E3C2E' : '#BAA88A'}
            strokeWidth="1.2"
          />
          <polygon
            points="0,348 708,348 708,468 0,468"
            fill={isNight ? '#152C21' : '#C9B899'}
            stroke={isNight ? '#234636' : '#AE9B7B'}
            strokeWidth="1.2"
          />

          {/* Left Exit Door (92px tall flush on floor y=212 -> 72% pawn-to-door ratio) & Right Window */}
          <g>
            <rect
              x="36"
              y="120"
              width="54"
              height="92"
              rx="2.5"
              fill="#1C1917"
              stroke={isNight ? '#2B4A3C' : '#8C5E34'}
              strokeWidth="3.5"
            />
            <rect x="37" y="96" width="52" height="18" rx="4" fill="#9F1239" />
            <text
              x="63"
              y="108.5"
              textAnchor="middle"
              fontFamily="JetBrains Mono, ui-monospace, monospace"
              fontSize="9.5"
              fontWeight="700"
              fill="#FFFDF9"
            >
              KELUAR
            </text>
            <g
              key={isDoSceneActive ? `door-${victimNim}-${doAnimKey}` : 'door-idle'}
              className={isDoSceneActive ? 'dk-door-open' : ''}
            >
              <rect
                x="38"
                y="122"
                width="50"
                height="88"
                rx="1.5"
                fill={isNight ? '#462C17' : '#9B6F42'}
                stroke="#3E240F"
                strokeWidth="1.4"
              />
              <rect
                x="45"
                y="130"
                width="36"
                height="32"
                rx="1.5"
                fill={isNight ? '#142E3F' : '#DCECF7'}
                stroke="#3E240F"
                strokeWidth="1.4"
              />
              <circle cx="81" cy="176" r="2.8" fill="#D97706" />
            </g>

            {/* Classroom Window */}
            <rect
              x="604"
              y="34"
              width="78"
              height="122"
              rx="5"
              fill={isNight ? '#142E3F' : '#DCECF7'}
              stroke={isNight ? '#2B4A3C' : '#9B7349'}
              strokeWidth="4"
            />
            <line
              x1="643"
              y1="34"
              x2="643"
              y2="156"
              stroke={isNight ? '#2B4A3C' : '#9B7349'}
              strokeWidth="3"
            />
            <line
              x1="604"
              y1="95"
              x2="682"
              y2="95"
              stroke={isNight ? '#2B4A3C' : '#9B7349'}
              strokeWidth="3"
            />
            {isNight ? (
              <circle cx="660" cy="60" r="9" fill="#FEF3C7" opacity="0.88" />
            ) : (
              <polygon points="604,156 682,156 644,214 536,214" fill="#FFFDF9" opacity="0.24" />
            )}
          </g>

          {/* Center Wooden-Framed Slate Chalkboard */}
          <g>
            <rect x="138" y="24" width="432" height="138" rx="6" fill="#6F4926" />
            <rect x="148" y="34" width="412" height="118" rx="3" fill={isNight ? '#102C20' : '#164530'} />
            <rect x="134" y="160" width="440" height="10" rx="3" fill="#8C5E34" />
            <rect x="210" y="157" width="22" height="4" rx="1.5" fill="#FAF6EE" />
            <rect x="466" y="156" width="32" height="5" rx="1.5" fill="#B45309" />
            <text
              x="354"
              y="82"
              textAnchor="middle"
              fontFamily="Fredoka, system-ui, sans-serif"
              fontSize="22"
              fontWeight="700"
              fill="#FAF6EE"
            >
              {boardTitle}
            </text>
            <text
              x="354"
              y="110"
              textAnchor="middle"
              fontFamily="DM Sans, system-ui, sans-serif"
              fontSize="13"
              fontWeight="600"
              fill="#D4E8DC"
            >
              {boardSub}
            </text>
            {totalParticipants > 12 && (
              <g>
                <rect x="242" y="122" width="224" height="20" rx="5" fill="rgba(255,253,249,0.14)" />
                <text
                  x="354"
                  y="135.5"
                  textAnchor="middle"
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="#FEF3C7"
                >
                  Kelas Besar · 12 Sorotan / {totalParticipants} Peserta
                </text>
              </g>
            )}
          </g>

          {/* Lecturer 3D Podium, Gavel & Brass Lamp */}
          <g transform="translate(354, 206)">
            {isNight && <polygon points="24,-34 -128,74 150,74" fill="#FBBF24" opacity="0.11" />}
            <ellipse cx="0" cy="26" rx="68" ry="14" fill={`rgba(0,0,0,${isNight ? 0.56 : 0.16})`} />
            <polygon
              points="-60,-4 0,-22 60,-4 0,14"
              fill={isNight ? '#684426' : '#B48250'}
              stroke="#3E240F"
              strokeWidth="1.3"
            />
            <polygon points="-60,-4 0,14 0,36 -60,18" fill={isNight ? '#462C17' : '#8A5D34'} />
            <polygon points="60,-4 0,14 0,36 60,18" fill={isNight ? '#301E0F' : '#6E4725'} />
            <g
              key={isDoSceneActive ? `gavel-${victimNim}-${doAnimKey}` : 'gavel-idle'}
              className={isDoSceneActive ? 'dk-gavel' : ''}
            >
              <rect x="-26" y="-8" width="20" height="4.5" rx="2" fill="#451A03" transform="rotate(-12 -16 -6)" />
              <rect x="-12" y="-14" width="12" height="7" rx="2" fill="#B45309" transform="rotate(-12 -6 -10)" />
            </g>
            <line x1="26" y1="-6" x2="26" y2="-28" stroke="#1C1917" strokeWidth="2.8" />
            <path
              d="M 14 -26 Q 26 -40 38 -26 Z"
              fill={isNight ? '#D97706' : '#14532D'}
              stroke="#1C1917"
              strokeWidth="1.3"
            />
          </g>

          {/* Tiered Isometric Student Desks */}
          {seatPlayers.map((st, idx) => {
            const pos = seatCoords[idx];
            if (!pos) return null;
            const isMe = st.nim === myNim;
            const isEjectedSeat = Boolean(isDoSceneActive && victimNim === st.nim);
            const isNightPicked =
              faseGame === 'MALAM' &&
              selectedTargetNim === st.nim &&
              (peranKu === 'DOSEN_KILLER' || peranKu === 'AHLI');
            const isVotePicked = faseGame === 'VOTING' && selectedTargetNim === st.nim;
            const hasVotedBadge = faseGame === 'VOTING' && st.is_hidup && Boolean(st.target_voting);
            const seatVotesCount = faseGame === 'EKSEKUSI' ? voteCountsMap[st.nim] || 0 : 0;
            const isPicked = isNightPicked || isVotePicked || isEjectedSeat;
            const isProtect = isNightPicked && peranKu === 'AHLI';
            const clickable = canClickDesks && st.is_hidup && !isMe;
            const palette = getDkPawnPalette(st.nim, idx);
            const shortName = getPlayerShortName(st.nama, isMe);
            const strokeCol = isPicked
              ? isProtect
                ? '#22C55E'
                : '#E11D48'
              : isNight
              ? '#25170D'
              : '#6A4726';
            const seatOpacity = isDoSceneActive && !isEjectedSeat && st.is_hidup ? 0.82 : 1;
            const badgeY = useCompact12 ? -54 : -61;

            return (
              <g
                key={st.nim}
                className={`dk-iso-seat ${clickable ? 'cursor-pointer' : 'dk-is-dead cursor-default'}`}
                transform={`translate(${pos.x}, ${pos.y}) scale(${deskScale})`}
                opacity={seatOpacity}
                role={clickable ? 'button' : undefined}
                tabIndex={clickable ? 0 : undefined}
                aria-label={clickable ? `Pilih ${st.nama}` : `${st.nama}${st.is_hidup ? '' : ' (DO)'}`}
                onClick={clickable ? () => onSelectDesk?.(st.nim) : undefined}
                onKeyDown={
                  clickable
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectDesk?.(st.nim);
                        }
                      }
                    : undefined
                }
              >
                <ellipse
                  cx="0"
                  cy="27"
                  rx="46"
                  ry="12"
                  fill={`rgba(7, 16, 12, ${isNight ? 0.56 : 0.16})`}
                />

                {!isEjectedSeat && st.is_hidup && (
                  <MonopoliPawnSvg nim={st.nim} palette={palette} mode="seated" scale={pawnScale / deskScale} />
                )}

                <g>
                  <polygon
                    className="dk-desk-top"
                    points="-44,2 0,-12 44,2 0,16"
                    fill={deskTop}
                    stroke={strokeCol}
                    strokeWidth={isPicked ? 2.4 : 1.3}
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="-44,2 0,16 0,34 -44,20"
                    fill={deskFront}
                    stroke={isNight ? '#24160C' : '#6E4B28'}
                    strokeWidth="0.9"
                  />
                  <polygon
                    points="44,2 0,16 0,34 44,20"
                    fill={deskSide}
                    stroke={isNight ? '#1A1008' : '#5C3E20'}
                    strokeWidth="0.9"
                  />

                  {isEjectedSeat ? (
                    <>
                      <polygon points="-18,1 4,-6 22,1 0,8" fill="#FFFDF9" stroke="#9F1239" strokeWidth="1.2" />
                      <g key={`seal-${st.nim}-${doAnimKey}`} className="dk-do-seal">
                        <rect
                          x="-22"
                          y="-10"
                          width="44"
                          height="19"
                          rx="4"
                          fill="#FCE7EC"
                          stroke="#9F1239"
                          strokeWidth="1.9"
                        />
                        <text
                          x="0"
                          y="2.5"
                          textAnchor="middle"
                          fontFamily="JetBrains Mono, ui-monospace, monospace"
                          fontSize="10.5"
                          fontWeight="700"
                          fill="#9F1239"
                        >
                          DO · E
                        </text>
                      </g>
                    </>
                  ) : st.is_hidup ? (
                    <polygon points="-16,2 2,-4 18,2 0,8" fill="#FFFDF9" opacity="0.92" />
                  ) : (
                    <>
                      <polygon points="-18,1 4,-6 22,1 0,8" fill="#FFFDF9" stroke="#9F1239" strokeWidth="1" />
                      <g transform="translate(0, -16) rotate(-4)">
                        <rect
                          x="-18"
                          y="-10"
                          width="36"
                          height="18"
                          rx="4"
                          fill="#FCE7EC"
                          stroke="#9F1239"
                          strokeWidth="1.8"
                        />
                        <text
                          x="0"
                          y="2.5"
                          textAnchor="middle"
                          fontFamily="JetBrains Mono, ui-monospace, monospace"
                          fontSize="10.5"
                          fontWeight="700"
                          fill="#9F1239"
                        >
                          DO
                        </text>
                      </g>
                    </>
                  )}
                </g>

                {/* Status / Vote Count Marker */}
                {isPicked && !isEjectedSeat ? (
                  <g transform={`translate(0, ${badgeY})`}>
                    <rect x="-36" y="-10" width="72" height="19" rx="5" fill={isProtect ? '#14532D' : '#9F1239'} />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, ui-monospace, monospace"
                      fontSize="10"
                      fontWeight="700"
                      fill="#FFFDF9"
                    >
                      {isProtect ? 'LINDUNGI' : faseGame === 'VOTING' ? 'TERTUDUH' : 'TARGET E'}
                    </text>
                  </g>
                ) : isEjectedSeat && seatVotesCount > 0 ? (
                  <g transform="translate(0, -44)">
                    <rect x="-34" y="-10" width="68" height="19" rx="5" fill="#9F1239" />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, ui-monospace, monospace"
                      fontSize="10"
                      fontWeight="700"
                      fill="#FFFDF9"
                    >
                      {seatVotesCount} SUARA
                    </text>
                  </g>
                ) : seatVotesCount > 0 ? (
                  <g transform={`translate(0, ${badgeY})`}>
                    <rect x="-30" y="-10" width="60" height="18" rx="5" fill="#1C1917" />
                    <text
                      x="0"
                      y="2.5"
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, ui-monospace, monospace"
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#FFFDF9"
                    >
                      {seatVotesCount} Suara
                    </text>
                  </g>
                ) : hasVotedBadge ? (
                  <g transform={`translate(0, ${badgeY})`}>
                    <rect x="-26" y="-10" width="52" height="18" rx="5" fill="#14532D" />
                    <text
                      x="0"
                      y="2.5"
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, ui-monospace, monospace"
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#FFFDF9"
                    >
                      VOTED
                    </text>
                  </g>
                ) : null}

                {/* Seminar Desk Name Placard */}
                <rect
                  x="-34"
                  y="22"
                  width="68"
                  height="17"
                  rx="4"
                  fill={isEjectedSeat ? '#9F1239' : isMe ? '#14532D' : isNight ? '#152A21' : '#FFFDF9'}
                  stroke={isEjectedSeat ? '#9F1239' : isMe ? '#14532D' : isNight ? '#2C5140' : '#C9BCA6'}
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y="34"
                  textAnchor="middle"
                  fontFamily="DM Sans, system-ui, sans-serif"
                  fontSize="11"
                  fontWeight="700"
                  fill={isEjectedSeat || isMe || isNight ? '#FFFDF9' : '#1C1917'}
                >
                  {shortName}
                </text>
              </g>
            );
          })}

          {/* Grounded Aisle Walk-Out Layer (clipped cleanly behind KELUAR doorframe at x=38) */}
          {victimPlayer && victimPos && (
            <g clipPath="url(#dk-classroom-door-clip)">
              <g
                key={`walk-${victimPlayer.nim}-${doAnimKey}`}
                className="dk-aisle-walker"
                style={{
                  '--dk-sx': `${victimPos.x}px`,
                  '--dk-sy': `${victimPos.y + 8}px`,
                  '--dk-ay': '228px',
                  '--dk-dx': '63px',
                  '--dk-dy': '212px',
                  '--dk-exitx': '18px'
                }}
              >
                <MonopoliPawnSvg
                  nim={victimPlayer.nim}
                  palette={getDkPawnPalette(victimPlayer.nim, victimIndex)}
                  mode="walking"
                  scale={pawnScale}
                />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* Bottom Footnote Plaque Strip */}
      <footer
        className={`relative z-10 flex items-center justify-between gap-3 px-3 sm:px-4 pb-2.5 sm:pb-3.5 pt-1 text-xs font-semibold ${
          isNight ? 'text-[#B6C7BD]' : 'text-[#292524]'
        }`}
      >
        <div
          className={`inline-flex items-center gap-2.5 px-3 py-1.5 rounded-[9px] border font-mono text-xs font-bold tabular-nums ${
            isNight
              ? 'bg-[#11231B] border-[#254637] text-[#F5EFE4]'
              : 'bg-[#FFFDF9] border-[#D6CBB6] text-[#1C1917]'
          }`}
        >
          <span className={isNight ? 'text-[#86EFAC]' : 'text-[#14532D]'}>{aliveCount} Bertahan</span>
          <span aria-hidden="true">·</span>
          <span className={isNight ? 'text-[#FDA4AF]' : 'text-[#9F1239]'}>{deadCount} DO</span>
        </div>

        <span className="hidden md:inline truncate">
          {!isHidup
            ? 'Mode Penonton · memantau jalannya sidang'
            : canClickDesks
            ? 'Klik langsung meja peserta di panggung atau pilih di panel kanan'
            : 'Ikuti alur sidang dan catatan di panel kanan'}
        </span>
      </footer>
    </section>
  );
}
