import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeOverviewZoom,
  getBoardIsoCenter,
  getHouseSlotOffsets,
  getIsoPawnSlotOffset,
  getPlayerIsoPalette,
  getTileIsoPos
} from '../lib/monopoliIso';

const TILE_TOP_PATH = 'M 83 12 Q 92 7 101 12 L 166 44 Q 175 49 166 54 L 101 86 Q 92 91 83 86 L 18 54 Q 9 49 18 44 Z';
const TILE_LEFT_WALL = 'M 13 51 L 83 86 Q 92 91 92 91 L 92 108 Q 88 108 83 105 L 17 72 Q 11 69 11 62 L 11 49 Z';
const TILE_RIGHT_WALL = 'M 171 51 L 101 86 Q 92 91 92 91 L 92 108 Q 96 108 101 105 L 167 72 Q 173 69 173 62 L 173 49 Z';
const TILE_SHADOW_PATH = 'M 92 22 L 178 65 L 92 114 L 6 65 Z';

const TRACK_ARROW_SPECS = [
  { from: 11, to: 14, dx: -76, dy: -40 },
  { from: 33, to: 36, dx: 74, dy: 42 },
  { from: 1, to: 4, dx: -70, dy: 44 },
  { from: 22, to: 25, dx: 70, dy: -44 }
];

const clampCameraCoords = (x, y) => ({
  x: Math.max(-1100, Math.min(1100, x)),
  y: Math.max(-160, Math.min(1120, y))
});

const getDefaultFollowZoom = (width) => {
  if (width <= 500) return 0.78;
  if (width <= 1024) return 0.94;
  return 1.12;
};

function HouseBlockSvg({ ox, oy, pal }) {
  return (
    <g transform={`translate(${ox}, ${oy})`}>
      <ellipse cx="0" cy="20" rx="26" ry="12" fill="rgba(0,0,0,0.28)" />
      <path
        d="M -25 2 L -25 13 C -25 17, -21 20, -16 22.5 L -5 28 C -2 29.5, 2 29.5, 5 28 L 16 22.5 C 21 20, 25 17, 25 13 L 25 2 Z"
        fill={pal.main}
        stroke={pal.dark}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M 0 15.5 L 0 28.8 C 2 29, 3.8 28.6, 5 28 L 16 22.5 C 21 20, 25 17, 25 13 L 25 2 L 0 15.5 Z"
        fill={pal.dark}
        opacity="0.55"
      />
      <path
        d="M -21 10 L -21 15"
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M -5 -13 C -2 -14.8, 2 -14.8, 5 -13 L 21 -4.5 C 26 -1.8, 26 3.2, 21 5.8 L 5 14.3 C 2 16, -2 16, -5 14.3 L -21 5.8 C -26 3.2, -26 -1.8, -21 -4.5 Z"
        fill={pal.light}
        stroke="#FFFDF8"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M -18 -2.5 L -4 -10 C -1.5 -11.3, 1.5 -11.3, 4 -10 L 18 -2.5"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <g transform="translate(0, 0.5) scale(1, 0.54) rotate(-45)">
        <path
          d="M -9 7 L -9 -2 L 0 -10 L 9 -2 L 9 7 C 9 8.5, 7.5 9, 6 9 L -6 9 C -7.5 9, -9 8.5, -9 7 Z"
          fill="#FFFDF8"
          opacity="0.95"
        />
      </g>
    </g>
  );
}

function ApartmentBlockSvg({ pal, width = 88, height = 96 }) {
  return (
    <svg width={width} height={height} viewBox="-44 -48 88 96" fill="none" aria-hidden="true">
      <ellipse cx="0" cy="34" rx="30" ry="12.5" fill="rgba(0,0,0,0.34)" />
      <path
        d="M -30 -12 L -30 19 C -30 24.5, -26 28, -20 31 L -6 38 C -2.2 40, 2.2 40, 6 38 L 20 31 C 26 28, 30 24.5, 30 19 L 30 -12 Z"
        fill={pal.main}
        stroke={pal.dark}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M 0 5 L 0 39.2 C 2.2 39.4, 4.4 38.9, 6 38 L 20 31 C 26 28, 30 24.5, 30 19 L 30 -12 L 0 5 Z"
        fill={pal.dark}
        opacity="0.55"
      />
      <path
        d="M -25 -2 L -25 20"
        stroke="#FFFFFF"
        strokeOpacity="0.42"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M -6 -29.5 C -2.2 -31.5, 2.2 -31.5, 6 -29.5 L 25 -19.2 C 31 -16.2, 31 -10.2, 25 -7 L 6 3.2 C 2.2 5.2, -2.2 5.2, -6 3.2 L -25 -7 C -31 -10.2, -31 -16.2, -25 -19.2 Z"
        fill={pal.light}
        stroke="#FFFDF8"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M -21 -15.8 L -5 -24.6 C -2 -26.2, 2 -26.2, 5 -24.6 L 21 -15.8"
        stroke="#FFFFFF"
        strokeOpacity="0.58"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <g transform="translate(0, -13) scale(1, 0.54) rotate(-45)">
        <rect x="-11" y="-12" width="13" height="22" rx="1.8" fill="none" stroke="#FFFDF8" strokeWidth="2.2" />
        <rect x="2" y="-6" width="9" height="16" rx="1.4" fill="none" stroke="#FFFDF8" strokeWidth="2.2" />
        <path
          d="M -7 -7 H -2 M -7 -2 H -2 M -7 3 H -2 M 5 -1 H 8 M 5 4 H 8"
          stroke="#FFFDF8"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function MonopoliBuildingPreview({ level = 1, colorId = 'bg-green-500', size = 34 }) {
  const pal = getPlayerIsoPalette(colorId);
  const lvl = Math.floor(Number(level) || 0);

  if (lvl <= 0) {
    return (
      <svg width={size} height={Math.round(size * 0.78)} viewBox="0 0 64 50" fill="none" aria-hidden="true">
        <path
          d="M 10 26 L 32 37 L 54 26 L 54 33 L 32 44 L 10 33 Z"
          fill={pal.main}
          stroke={pal.dark}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M 32 15 L 54 26 L 32 37 L 10 26 Z"
          fill={pal.pad}
          stroke="#FFFDF8"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (lvl >= 5) {
    return <ApartmentBlockSvg pal={pal} width={size} height={Math.round(size * 1.1)} />;
  }

  return (
    <svg width={size} height={Math.round(size * 0.88)} viewBox="-32 -20 64 56" fill="none" aria-hidden="true">
      <HouseBlockSvg ox={0} oy={0} pal={pal} />
    </svg>
  );
}

export function MonopoliMiniPawnIcon({ colorId, active = false, bankrupt = false }) {
  const pal = getPlayerIsoPalette(colorId);
  return (
    <svg
      width="28"
      height="30"
      viewBox="0 0 40 42"
      fill="none"
      aria-hidden="true"
      className={bankrupt ? 'opacity-45 grayscale' : ''}
    >
      {active ? (
        <path
          d="M20 26 L36 33 L20 40 L4 33 Z"
          fill={pal.main}
          opacity="0.3"
          stroke={pal.main}
          strokeWidth="1.4"
        />
      ) : (
        <path d="M20 28 L33 34 L20 39 L7 34 Z" fill="#E7DFCE" opacity="0.72" />
      )}
      <path
        d="M16 25 L15 33 C15 34.5, 18 34.5, 18.5 33 L19.5 27 L20.5 27 L21.5 33 C22 34.5, 25 34.5, 25 33 L24 25 C26.5 24, 27.5 21, 26.5 18 C25.5 15.5, 23 14.5, 20 14.5 C17 14.5, 14.5 15.5, 13.5 18 C12.5 21, 13.5 24, 16 25 Z"
        fill={active ? pal.light : '#F3EDE0'}
        stroke={active ? pal.dark : pal.main}
        strokeWidth="1.7"
      />
      <circle
        cx="20"
        cy="8.5"
        r="5.5"
        fill={active ? pal.light : '#FFFDF8'}
        stroke={active ? pal.dark : pal.main}
        strokeWidth="1.7"
      />
    </svg>
  );
}

function TileBaseSvg({ tile, ownerPal, isMeHere }) {
  let topFill = '#FFFDF8';
  let sideL = '#D6D3CB';
  let sideR = '#B8B3A7';
  let stroke = '#FFFFFF';

  if (tile.id === 10) {
    topFill = '#2D3136';
    sideL = '#1D2024';
    sideR = '#111316';
    stroke = 'rgba(255,255,255,0.22)';
  } else if (tile.id === 0) {
    topFill = '#DCFCE7';
    sideL = '#34D399';
    sideR = '#059669';
  } else if (tile.id === 20) {
    topFill = '#FEF3C7';
    sideL = '#FBBF24';
    sideR = '#D97706';
  } else if (tile.id === 30) {
    topFill = '#FFE4E6';
    sideL = '#FB7185';
    sideR = '#BE123C';
  } else if (ownerPal) {
    topFill = ownerPal.pad;
    sideL = ownerPal.main;
    sideR = ownerPal.dark;
  } else if (tile.type === 'event') {
    topFill = '#FAF5FF';
    sideL = '#D8B4FE';
    sideR = '#A855F7';
  } else if (tile.type === 'tod') {
    topFill = '#FFFBEB';
    sideL = '#FCD34D';
    sideR = '#D97706';
  } else if (tile.type === 'tax') {
    topFill = '#FFF1F2';
    sideL = '#FDA4AF';
    sideR = '#E11D48';
  }

  return (
    <svg viewBox="0 0 184 120" fill="none" className="w-full h-full overflow-visible block" aria-hidden="true">
      {tile.id === 10 && (
        <defs>
          <radialGradient id="monoSirenRad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FB923C" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#FB923C" stopOpacity="0" />
          </radialGradient>
        </defs>
      )}
      <path d={TILE_SHADOW_PATH} fill="rgba(0, 0, 0, 0.32)" />
      <g className="mono-iso-tile-hit">
        <path d={TILE_LEFT_WALL} fill={sideL} />
        <path d={TILE_RIGHT_WALL} fill={sideR} />
        <path d={TILE_TOP_PATH} fill={topFill} stroke={stroke} strokeWidth="1.6" />
        {isMeHere && (
          <path
            d="M 92 12 L 126 29 L 92 46 L 58 29 Z"
            fill="rgba(16, 185, 129, 0.22)"
            stroke="#14532D"
            strokeWidth="2"
          />
        )}
        {tile.id === 10 && (
          <g transform="translate(24, 34)">
            <ellipse cx="14" cy="18" rx="14" ry="8" fill="#18181B" opacity="0.5" />
            <ellipse cx="14" cy="16" rx="12" ry="7" fill="#52525B" />
            <ellipse cx="14" cy="14" rx="10" ry="6" fill="#E4E4E7" />
            <circle cx="14" cy="7" r="12" fill="url(#monoSirenRad)" />
            <path
              d="M7 13 L7 6 C7 1, 21 1, 21 6 L21 13 Z"
              fill="#F97316"
              stroke="#FED7AA"
              strokeWidth="1.3"
            />
            <ellipse cx="12" cy="5.5" rx="2.5" ry="1.8" fill="#FEF3C7" opacity="0.85" />
          </g>
        )}
      </g>
    </svg>
  );
}

function PawnFigureSvg({ pal, gradId, isMe }) {
  const size = isMe ? 54 : 46;
  return (
    <svg
      width={size}
      height={Math.round(size * 1.28)}
      viewBox="0 0 56 72"
      fill="none"
      className="block drop-shadow-[0_4px_5px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="8" x2="46" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="38%" stopColor={pal.light} />
          <stop offset="100%" stopColor={pal.main} />
        </linearGradient>
      </defs>
      <ellipse cx="28" cy="65" rx="14" ry="6" fill="rgba(0, 0, 0, 0.34)" />
      <path
        d="M21 44 L19 60 C19 63, 24 63, 25 60 L27 48 L29 48 L31 60 C32 63, 37 63, 37 60 L35 44 C39 42, 41 37, 39 32 C37 28, 34 26, 28 26 C22 26, 19 28, 17 32 C15 37, 17 42, 21 44 Z"
        fill={`url(#${gradId})`}
        stroke={pal.dark}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="28" cy="14" r="10" fill={`url(#${gradId})`} stroke={pal.dark} strokeWidth="2" />
      <ellipse cx="24.5" cy="10.5" rx="3" ry="2" fill="#FFFFFF" opacity="0.75" />
    </svg>
  );
}

function DoodleWallpaperSvg() {
  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none z-0"
      width="100%"
      height="100%"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <pattern id="tl16-doodle-bg" width="340" height="340" patternUnits="userSpaceOnUse">
          <g
            fill="none"
            stroke="#86EFAC"
            strokeOpacity="0.11"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <g transform="translate(36, 32) rotate(-10)">
              <path d="M12 0 H26 M15 0 V14 L4 34 C2 38, 5 42, 10 42 H28 C33 42, 36 38, 34 34 L23 14 V0" />
              <path d="M9 28 Q19 24 29 28" />
              <circle cx="16" cy="34" r="1.8" />
              <circle cx="23" cy="35" r="1.4" />
              <circle cx="20" cy="19" r="1.5" />
            </g>
            <g transform="translate(132, 24) rotate(16)">
              <path d="M6 34 C4 14, 18 2, 36 4 C34 22, 22 36, 6 34 Z" />
              <path d="M4 36 C14 26, 22 18, 30 10" />
              <path d="M16 24 L14 15 M22 18 L29 19" />
            </g>
            <g transform="translate(232, 30) rotate(-8)">
              <path d="M18 2 C18 2, 32 18, 32 28 C32 36, 26 42, 18 42 C10 42, 4 36, 4 28 C4 18, 18 2, 18 2 Z" />
              <path d="M12 28 C12 32, 15 35, 19 35" />
              <path d="M-2 50 Q8 45 18 50 T38 50" />
            </g>
            <g transform="translate(294, 106) rotate(8)">
              <path d="M0 44 V4" />
              <path d="M-8 44 H8" />
              <circle cx="0" cy="4" r="2.6" />
              <path d="M0 1 L-3 -16 C-1 -19, 2 -19, 3 -15 Z" />
              <path d="M2 6 L17 14 C18 16, 16 18, 13 17 Z" />
              <path d="M-2 6 L-17 14 C-18 16, -16 18, -13 17 Z" />
            </g>
            <g transform="translate(64, 138) rotate(-14)">
              <path d="M16 4 L28 4 L34 15" />
              <path d="M30 15 L35 16 L37 11" />
              <path d="M32 24 L26 35 L13 35" />
              <path d="M15 31 L12 35 L15 39" />
              <path d="M6 29 L0 18 L7 7" />
              <path d="M9 11 L8 6 L3 7" />
            </g>
            <g transform="translate(178, 126) rotate(12)">
              <path d="M6 24 C6 11, 14 4, 24 4 C34 4, 42 11, 42 24" />
              <path d="M2 24 H46 C46 28, 42 30, 36 30 H12 C6 30, 2 28, 2 24 Z" />
              <path d="M20 4 V16 M28 4 V16" />
            </g>
            <g transform="translate(28, 238) rotate(10)">
              <path d="M8 6 H42 L48 28 H2 Z" />
              <path d="M5 17 H45 M25 6 V28 M15 6 L13 28 M35 6 L37 28" />
              <path d="M25 28 V38 M16 38 H34" />
            </g>
            <g transform="translate(142, 224) rotate(-8)">
              <circle cx="22" cy="22" r="20" />
              <ellipse cx="22" cy="22" rx="9" ry="20" />
              <path d="M3 16 H41 M3 28 H41" />
            </g>
            <g transform="translate(248, 214) rotate(6)">
              <path d="M18 4 L6 22 H30 Z" />
              <path d="M18 16 L4 36 H32 Z" />
              <path d="M18 36 V44 M12 44 H24" />
            </g>
            <g transform="translate(292, 286) rotate(-12)">
              <rect x="0" y="0" width="24" height="24" rx="5" />
              <circle cx="7" cy="7" r="1.4" fill="#86EFAC" fillOpacity="0.14" />
              <circle cx="17" cy="17" r="1.4" fill="#86EFAC" fillOpacity="0.14" />
              <circle cx="12" cy="12" r="1.4" fill="#86EFAC" fillOpacity="0.14" />
            </g>
            <text
              x="96"
              y="314"
              fontSize="15"
              fontWeight="800"
              fill="#86EFAC"
              fillOpacity="0.11"
              stroke="none"
              transform="rotate(-11 96 314)"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              TL&apos;16
            </text>
            <text
              x="196"
              y="88"
              fontSize="13"
              fontWeight="800"
              fill="#86EFAC"
              fillOpacity="0.1"
              stroke="none"
              transform="rotate(14 196 88)"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              H2O
            </text>
            <circle cx="114" cy="96" r="2.2" />
            <circle cx="282" cy="182" r="2.2" />
            <path d="M16 186 l4 -4 l4 4 M206 296 l4 -4 l4 4" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#tl16-doodle-bg)" />
    </svg>
  );
}

export default function MonopoliIsoScene({
  boardData = [],
  players = [],
  properties = [],
  currentNim = '',
  getDisplayPos,
  pawnMotion = {},
  selectedTileId = null,
  stepHighlight = null,
  popBuildTileId = null,
  activeEmotes = {},
  cashFloat = null,
  cameraMode = 'follow',
  focusTileId = 0,
  focusStamp = 0,
  onCameraModeChange,
  onSelectTile,
  children
}) {
  const stageRef = useRef(null);
  const [stageSize, setStageSize] = useState({ width: 1024, height: 680 });
  const [camera, setCamera] = useState(() => {
    const pos = getTileIsoPos(focusTileId);
    return { x: pos.x, y: pos.y - 16, zoom: 1.0 };
  });
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    origCamX: 0,
    origCamY: 0,
    zoomAtStart: 1
  });
  const suppressTileClickRef = useRef(false);
  const lastHandledFocusStampRef = useRef(0);
  const cameraModeRef = useRef(cameraMode);
  cameraModeRef.current = cameraMode;
  const onCameraModeChangeRef = useRef(onCameraModeChange);
  onCameraModeChangeRef.current = onCameraModeChange;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    syncSize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (e.target && e.target.closest && e.target.closest('[data-hud-interactive="true"]')) return;
      e.preventDefault();
      if (cameraModeRef.current !== 'free') onCameraModeChangeRef.current?.('free');
      const factor = e.deltaY > 0 ? 0.92 : 1.08;
      setCamera((prev) => ({
        ...prev,
        zoom: Math.max(0.24, Math.min(1.55, Number((prev.zoom * factor).toFixed(3))))
      }));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    if (cameraMode === 'overview') {
      const center = getBoardIsoCenter();
      setCamera({
        x: center.x,
        y: center.y + 8,
        zoom: computeOverviewZoom(stageSize.width, stageSize.height)
      });
      return;
    }
    if (cameraMode === 'follow') {
      const pos = getTileIsoPos(focusTileId);
      setCamera({
        x: pos.x,
        y: pos.y - 16,
        zoom: getDefaultFollowZoom(stageSize.width)
      });
    }
  }, [cameraMode, focusTileId, stageSize.width, stageSize.height]);

  useEffect(() => {
    if (!focusStamp || focusStamp === lastHandledFocusStampRef.current) return;
    lastHandledFocusStampRef.current = focusStamp;
    if (cameraMode !== 'free') return;
    const pos = getTileIsoPos(focusTileId);
    setCamera({
      x: pos.x,
      y: pos.y - 16,
      zoom: getDefaultFollowZoom(stageSize.width)
    });
  }, [focusStamp, focusTileId, cameraMode, stageSize.width]);

  const sortedTiles = useMemo(
    () =>
      boardData
        .map((tile) => ({ tile, iso: getTileIsoPos(tile.id) }))
        .sort((a, b) => a.iso.depth - b.iso.depth),
    [boardData]
  );

  const trackArrows = useMemo(
    () =>
      TRACK_ARROW_SPECS.map((spec, idx) => {
        const p1 = getTileIsoPos(spec.from);
        const p2 = getTileIsoPos(spec.to);
        const mx = (p1.x + p2.x) / 2 + spec.dx;
        const my = (p1.y + p2.y) / 2 + spec.dy;
        const angle = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
        return { id: idx, mx, my, angle };
      }),
    []
  );

  const propByTileId = useMemo(() => {
    const map = new Map();
    for (const prop of properties) {
      if (prop && prop.tile_id !== undefined) map.set(prop.tile_id, prop);
    }
    return map;
  }, [properties]);

  const playerByNim = useMemo(() => {
    const map = new Map();
    for (const p of players) {
      if (p && p.nim) map.set(p.nim, p);
    }
    return map;
  }, [players]);

  const pawnRenderData = useMemo(() => {
    const buckets = new Map();
    const occupiedTiles = new Set();
    let myTilePos = -1;

    for (const p of players) {
      const pos = typeof getDisplayPos === 'function' ? getDisplayPos(p) : Number(p.pos ?? p.position) || 0;
      occupiedTiles.add(pos);
      if (p.nim === currentNim) myTilePos = pos;
      const list = buckets.get(pos) || [];
      list.push(p);
      buckets.set(pos, list);
    }

    const items = [];
    for (const [pos, group] of buckets.entries()) {
      const iso = getTileIsoPos(pos);
      group.forEach((p, slotIdx) => {
        const { ox, oy } = getIsoPawnSlotOffset(slotIdx, group.length);
        items.push({
          player: p,
          pos,
          iso,
          x: iso.x + ox,
          y: iso.y + oy,
          zIndex: iso.depth * 10 + 9 + slotIdx
        });
      });
    }
    items.sort((a, b) => a.zIndex - b.zIndex);
    return { items, occupiedTiles, myTilePos };
  }, [players, getDisplayPos, currentNim]);

  const handlePointerDown = (e) => {
    if (e.target.closest('[data-hud-interactive="true"]')) return;
    if (dragRef.current.active) return;
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origCamX: camera.x,
      origCamY: camera.y,
      zoomAtStart: camera.zoom
    };
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d.active || e.pointerId !== d.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true;
      setIsDragging(true);
      try {
        stageRef.current?.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
      if (cameraMode !== 'free') onCameraModeChange?.('free');
    }
    if (!d.moved) return;
    const nextPos = clampCameraCoords(d.origCamX - dx / d.zoomAtStart, d.origCamY - dy / d.zoomAtStart);
    setCamera((prev) => ({
      ...prev,
      x: nextPos.x,
      y: nextPos.y
    }));
  };

  const endDrag = (e) => {
    const d = dragRef.current;
    if (!d.active) return;
    if (e && e.pointerId !== undefined && e.pointerId !== d.pointerId) return;
    if (d.moved) {
      try {
        if (stageRef.current?.hasPointerCapture?.(d.pointerId)) {
          stageRef.current.releasePointerCapture(d.pointerId);
        }
      } catch {
        // Ignore release errors
      }
      suppressTileClickRef.current = true;
      setTimeout(() => {
        suppressTileClickRef.current = false;
      }, 60);
    }
    d.active = false;
    d.moved = false;
    d.pointerId = null;
    setIsDragging(false);
  };

  const handleStageKeyDown = (e) => {
    if (e.target.closest('input, textarea, select')) return;
    const panStep = 130 / Math.max(0.4, camera.zoom);
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (cameraMode !== 'free') onCameraModeChange?.('free');
      setCamera((prev) => ({ ...prev, ...clampCameraCoords(prev.x - panStep, prev.y) }));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (cameraMode !== 'free') onCameraModeChange?.('free');
      setCamera((prev) => ({ ...prev, ...clampCameraCoords(prev.x + panStep, prev.y) }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cameraMode !== 'free') onCameraModeChange?.('free');
      setCamera((prev) => ({ ...prev, ...clampCameraCoords(prev.x, prev.y - panStep) }));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (cameraMode !== 'free') onCameraModeChange?.('free');
      setCamera((prev) => ({ ...prev, ...clampCameraCoords(prev.x, prev.y + panStep) }));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      if (cameraMode !== 'free') onCameraModeChange?.('free');
      setCamera((prev) => ({ ...prev, zoom: Math.min(1.55, Number((prev.zoom * 1.12).toFixed(3))) }));
    } else if (e.key === '-') {
      e.preventDefault();
      if (cameraMode !== 'free') onCameraModeChange?.('free');
      setCamera((prev) => ({ ...prev, zoom: Math.max(0.24, Number((prev.zoom * 0.88).toFixed(3))) }));
    } else if (e.key === '0') {
      e.preventDefault();
      onCameraModeChange?.('follow');
    }
  };

  const handleTileClick = (tile) => {
    if (suppressTileClickRef.current) return;
    onSelectTile?.(tile);
  };

  const cameraTransform = `translate3d(${(-camera.x * camera.zoom).toFixed(1)}px, ${(-camera.y * camera.zoom).toFixed(1)}px, 0) scale(${camera.zoom.toFixed(3)})`;

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      role="region"
      aria-label="Papan Monopoli TL 2016 Isometrik 2.5D. Geser layar atau gunakan tombol panah untuk menggeser peta, plus minus untuk zoom, nol untuk kembali ke pion."
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onKeyDown={handleStageKeyDown}
      className={`relative w-full h-[calc(100dvh-96px)] sm:h-[calc(100dvh-116px)] min-h-[520px] sm:min-h-[540px] max-h-[880px] rounded-2xl overflow-hidden touch-none select-none border border-emerald-900/80 shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{
        background:
          'radial-gradient(circle 720px at 50% 46%, rgba(24, 76, 54, 0.52) 0%, rgba(12, 34, 24, 0.94) 58%, #07140E 100%)'
      }}
    >
      <DoodleWallpaperSvg />

      <div
        className={`mono-iso-camera ${isDragging ? 'mono-iso-camera-dragging' : ''}`}
        style={{ transform: cameraTransform }}
      >
        {trackArrows.map((arrow) => (
          <div
            key={arrow.id}
            aria-hidden="true"
            className="absolute pointer-events-none z-[1] opacity-40"
            style={{
              left: `${arrow.mx}px`,
              top: `${arrow.my}px`,
              transform: `translate(-50%, -50%) rotate(${arrow.angle.toFixed(1)}deg)`
            }}
          >
            <svg width="116" height="26" viewBox="0 0 120 28" fill="none">
              <path d="M6 14 H96" stroke="#34D399" strokeWidth="5" strokeLinecap="round" />
              <polygon points="114,14 90,3 95,14 90,25" fill="#34D399" />
            </svg>
          </div>
        ))}

        {sortedTiles.map(({ tile, iso }) => {
          const prop = propByTileId.get(tile.id) || null;
          const owner = prop ? playerByNim.get(prop.owner_nim) : null;
          const ownerPal = owner ? getPlayerIsoPalette(owner.color) : null;
          const isMeHere = tile.id === pawnRenderData.myTilePos;
          const hasPawn = pawnRenderData.occupiedTiles.has(tile.id);
          const hasBuilding = Boolean(prop && Number(prop.upgrade_level) > 0);
          const isSelected = selectedTileId === tile.id;
          const isLand = stepHighlight?.tileId === tile.id && stepHighlight?.kind === 'land';
          const isStep = stepHighlight?.tileId === tile.id && stepHighlight?.kind === 'step';
          const zTile = iso.depth * 10 + 2;

          let pillBg = '#27272A';
          let pillFg = '#FFFDF8';
          if (ownerPal) {
            pillBg = ownerPal.pillBg;
            pillFg = ownerPal.pillFg;
          } else if (tile.id === 0) {
            pillBg = '#14532D';
          } else if (tile.type === 'tax') {
            pillBg = '#BE123C';
          } else if (tile.type === 'event') {
            pillBg = '#6D28D9';
          } else if (tile.type === 'tod') {
            pillBg = '#92400E';
          }

          const pillText = tile.price
            ? `Rp ${tile.price}k`
            : tile.id === 0
            ? '+200k'
            : tile.type === 'tod'
            ? 'ToD'
            : tile.type === 'event'
            ? 'EVENT'
            : '';

          const textStyle =
            tile.id === 10
              ? { top: '47%', left: '56%', width: '104px' }
              : hasBuilding || hasPawn
              ? { top: '49%', left: '50%', width: '118px' }
              : { top: '42%', left: '50%', width: '118px' };

          const ariaLabel = `Petak ${tile.id}: ${tile.name}${tile.price ? `, Rp ${tile.price}k` : ''}`;

          return (
            <React.Fragment key={tile.id}>
              <button
                type="button"
                aria-label={ariaLabel}
                onClick={() => handleTileClick(tile)}
                className={`mono-iso-tile ${isSelected ? 'mono-iso-tile-selected' : ''} ${
                  isLand ? 'mono-iso-tile-land' : isStep ? 'mono-iso-tile-step' : ''
                }`}
                style={{ left: `${iso.x}px`, top: `${iso.y}px`, zIndex: zTile }}
              >
                <TileBaseSvg tile={tile} ownerPal={ownerPal} isMeHere={isMeHere} />
                <span
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center justify-center gap-0.5 text-center"
                  style={textStyle}
                >
                  <span
                    className={`font-display text-[11px] font-extrabold leading-[1.1] tracking-[-0.01em] max-w-[114px] ${
                      tile.id === 10
                        ? 'text-[#F8FAFC] [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]'
                        : 'text-[#171513] [text-shadow:0_1px_0_rgba(255,255,255,0.85)]'
                    }`}
                  >
                    {tile.name}
                  </span>
                  {pillText && (
                    <span
                      className="font-mono text-[10px] font-extrabold leading-[1.1] px-2 py-[2px] rounded-full shadow-sm whitespace-nowrap"
                      style={{ backgroundColor: pillBg, color: pillFg }}
                    >
                      {pillText}
                    </span>
                  )}
                </span>
              </button>

              {hasBuilding && ownerPal && (
                <div
                  aria-hidden="true"
                  className={`absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 ${
                    popBuildTileId === tile.id ? 'mono-iso-build-pop' : ''
                  }`}
                  style={{
                    left: `${iso.x}px`,
                    top: `${Number(prop.upgrade_level) >= 5 ? iso.y - 52 : iso.y - 40}px`,
                    zIndex: zTile + 4
                  }}
                >
                  {Number(prop.upgrade_level) >= 5 ? (
                    <ApartmentBlockSvg pal={ownerPal} />
                  ) : (
                    <svg width="144" height="110" viewBox="-72 -66 144 110" fill="none">
                      <g transform="scale(0.78)">
                        {getHouseSlotOffsets(prop.upgrade_level, tile.side).map((slot, sIdx) => (
                          <HouseBlockSvg key={sIdx} ox={slot.ox} oy={slot.oy} pal={ownerPal} />
                        ))}
                      </g>
                    </svg>
                  )}
                </div>
              )}
            </React.Fragment>
          );
        })}

        {pawnRenderData.items.map(({ player, x, y, zIndex }) => {
          const isMe = player.nim === currentNim;
          const pal = getPlayerIsoPalette(player.color);
          const motion = pawnMotion[player.nim];
          const isSwoop = motion?.mode === 'swoop';
          const hopClass =
            motion?.mode === 'swoop'
              ? 'mono-iso-swoop'
              : motion?.mode === 'step'
              ? (motion.tick || 0) % 2 === 0
                ? 'mono-iso-hop-a'
                : 'mono-iso-hop-b'
              : '';
          const activeEmote = activeEmotes[player.nim];
          const gradId = `mono-pawn-g-${String(player.nim).replace(/[^a-zA-Z0-9_-]/g, '')}`;

          return (
            <div
              key={player.nim}
              className={`mono-iso-pawn ${isSwoop ? 'mono-iso-pawn-swoop' : ''} ${
                player.is_bankrupt ? 'opacity-45 grayscale' : ''
              }`}
              style={{ left: `${x}px`, top: `${y}px`, zIndex }}
            >
              {isMe && !player.is_bankrupt && (
                <div
                  aria-hidden="true"
                  className="mono-iso-pointer absolute -top-5 left-1/2 pointer-events-none"
                >
                  <svg width="18" height="14" viewBox="0 0 18 14" fill="none">
                    <path
                      d="M9 13 L2 3 H16 Z"
                      fill="#FCD34D"
                      stroke="#78350F"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              )}

              {activeEmote && (
                <div
                  key={activeEmote.ts}
                  className="mono-iso-emote-float absolute -top-11 left-1/2 px-2.5 py-1 rounded-full bg-[#FFFDF8] text-[#171513] border-2 font-display text-[11px] font-extrabold whitespace-nowrap shadow-md"
                  style={{ borderColor: activeEmote.color || '#F59E0B' }}
                >
                  {activeEmote.label}
                </div>
              )}

              {isMe && cashFloat && (
                <div
                  key={cashFloat.ts}
                  className={`mono-iso-cash-float absolute -top-10 left-1/2 font-mono text-[13px] font-extrabold px-2.5 py-0.5 rounded-full whitespace-nowrap shadow-lg border-2 ${
                    cashFloat.kind === 'gain'
                      ? 'bg-[#14532D] text-[#FDE68A] border-[#34D399]'
                      : 'bg-[#9F1239] text-[#FFFDF8] border-[#FDA4AF]'
                  }`}
                >
                  {cashFloat.text}
                </div>
              )}

              <div className={hopClass}>
                <PawnFigureSvg pal={pal} gradId={gradId} isMe={isMe} />
              </div>

              <div
                className="absolute left-1/2 -bottom-2.5 -translate-x-1/2 px-1.5 py-[1px] rounded-full text-[9px] font-mono font-bold whitespace-nowrap shadow-sm border"
                style={{
                  backgroundColor: isMe ? '#14532D' : 'rgba(9, 24, 17, 0.88)',
                  color: isMe ? '#FDE68A' : '#FFFDF8',
                  borderColor: isMe ? '#F59E0B' : 'rgba(255,255,255,0.22)'
                }}
              >
                {isMe ? 'Kamu' : String(player.nama || '').split(' ')[0].slice(0, 10)}
              </div>
            </div>
          );
        })}
      </div>

      <div className="absolute inset-0 z-20 pointer-events-none">{children}</div>
    </div>
  );
}
