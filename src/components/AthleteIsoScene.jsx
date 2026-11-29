import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { TRACK_TILES, ATHLETE_CHARACTERS } from '../data/athleteCharacters';
import {
  ISO_W,
  ISO_H,
  ATHLETE_TILE_SHORT_NAMES,
  gridToIso,
  getAthleteTileIsoPos,
  getStadiumIsoCenter,
  computeStadiumOverviewZoom,
  getRunnerSlotOffset,
  getPlayerPalette
} from '../lib/athleteIso';
import { AthleteSkillBoardFx } from './AthleteSkillVfx';

const CHAR_BY_ID = Object.fromEntries(ATHLETE_CHARACTERS.map((c) => [c.id, c]));

function StartFinishTileDetail() {
  const C = { x: 102, y: 56 };
  const T = { x: 102, y: 12 };
  const R = { x: 190, y: 56 };
  const B = { x: 102, y: 100 };
  const L = { x: 14, y: 56 };
  const inset = (p, f = 0.16) => ({ x: p.x + (C.x - p.x) * f, y: p.y + (C.y - p.y) * f });
  const Ti = inset(T);
  const Ri = inset(R);
  const Bi = inset(B);
  const Li = inset(L);
  const lerpPt = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const ptStr = (pts) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const N = 8;
  const edges = [
    { key: 'lt', a: L, b: T, ai: Li, bi: Ti, wall: null, startOdd: 0 },
    { key: 'tr', a: T, b: R, ai: Ti, bi: Ri, wall: null, startOdd: 0 },
    { key: 'lb', a: L, b: B, ai: Li, bi: Bi, wall: 'left', startOdd: 1 },
    { key: 'br', a: B, b: R, ai: Bi, bi: Ri, wall: 'right', startOdd: 1 }
  ];

  const rimElements = [];
  const wallElements = [];
  edges.forEach(({ key, a, b, ai, bi, wall, startOdd }) => {
    for (let i = 0; i < N; i++) {
      const t0 = i / N;
      const t1 = (i + 1) / N;
      const p0 = lerpPt(a, b, t0);
      const p1 = lerpPt(a, b, t1);
      const q0 = lerpPt(ai, bi, t0);
      const q1 = lerpPt(ai, bi, t1);
      const isDark = (i + startOdd) % 2 === 0;
      rimElements.push(
        <polygon key={`r-${key}-${i}`} points={ptStr([p0, p1, q1, q0])} fill={isDark ? '#1C1917' : '#FFFDF9'} />
      );
      if (wall === 'left') {
        wallElements.push(
          <polygon
            key={`wl-${i}`}
            points={ptStr([p0, p1, { x: p1.x, y: p1.y + 18 }, { x: p0.x, y: p0.y + 18 }])}
            fill={isDark ? '#1C1917' : '#F3EFE6'}
          />
        );
      } else if (wall === 'right') {
        wallElements.push(
          <polygon
            key={`wr-${i}`}
            points={ptStr([p0, p1, { x: p1.x, y: p1.y + 18 }, { x: p0.x, y: p0.y + 18 }])}
            fill={isDark ? '#0F0E0D' : '#D6D1C7'}
          />
        );
      }
    }
  });

  return (
    <g>
      {wallElements}
      <path d="M 14 74 L 102 118 L 190 74" stroke="#1C1917" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
      <line x1="102" y1="100" x2="102" y2="118" stroke="rgba(28,25,23,0.45)" strokeWidth="1.2" />
      {rimElements}
      <polygon points={ptStr([T, R, B, L])} fill="none" stroke="#1C1917" strokeWidth="1.3" strokeLinejoin="round" />
      <polygon points={ptStr([Ti, Ri, Bi, Li])} fill="#FAF6EE" stroke="#D97706" strokeWidth="1.6" strokeLinejoin="round" />

      {/* Left 3D Stadium Gantry Tower */}
      <g>
        <ellipse cx="44" cy="48" rx="10" ry="5" fill="rgba(28,25,23,0.28)" />
        <polygon points="36,44 44,48 44,52 36,48" fill="#D97706" />
        <polygon points="52,44 44,48 44,52 52,48" fill="#92400E" />
        <polygon points="38,4 44,7 44,47 38,44" fill="#FFFDF9" stroke="#14532D" strokeWidth="1.2" />
        <polygon points="50,4 44,7 44,47 50,44" fill="#D1FAE5" stroke="#14532D" strokeWidth="1.2" />
        <line x1="44" y1="-10" x2="44" y2="5" stroke="#B45309" strokeWidth="2" />
        <polygon points="44,-10 58,-6 44,-2" fill="#F59E0B" stroke="#92400E" strokeWidth="1" />
      </g>

      {/* Right 3D Stadium Gantry Tower */}
      <g>
        <ellipse cx="160" cy="48" rx="10" ry="5" fill="rgba(28,25,23,0.28)" />
        <polygon points="152,44 160,48 160,52 152,48" fill="#D97706" />
        <polygon points="168,44 160,48 160,52 168,48" fill="#92400E" />
        <polygon points="154,4 160,7 160,47 154,44" fill="#FFFDF9" stroke="#14532D" strokeWidth="1.2" />
        <polygon points="166,4 160,7 160,47 166,44" fill="#D1FAE5" stroke="#14532D" strokeWidth="1.2" />
        <line x1="160" y1="-10" x2="160" y2="5" stroke="#B45309" strokeWidth="2" />
        <polygon points="160,-10 174,-6 160,-2" fill="#F59E0B" stroke="#92400E" strokeWidth="1" />
      </g>

      {/* 3D Overhead Truss Banner */}
      <path d="M 38 4 Q 102 -13 166 4 L 166 -1 Q 102 -18 38 -1 Z" fill="#F59E0B" />
      <path d="M 38 4 Q 102 -13 166 4 L 166 20 Q 102 3 38 20 Z" fill="#14532D" stroke="#FCD34D" strokeWidth="1.4" strokeLinejoin="round" />
      <text
        x="102"
        y="10"
        textAnchor="middle"
        fontFamily="JetBrains Mono, monospace"
        fontSize="8.2"
        fontWeight="700"
        fill="#FEF3C7"
        letterSpacing="0.8"
      >
        START · FINISH
      </text>
    </g>
  );
}

const TrackTileSvg = React.memo(function TrackTileSvg({ tile, dir, selected }) {
  let topFill = '#C85E3D';
  let sideL = '#9F4226';
  let sideR = '#7E311B';
  let stroke = selected ? '#FEF08A' : 'rgba(255, 253, 249, 0.38)';

  if (tile.type === 'start_finish') {
    topFill = '#FAF6EE';
    sideL = '#1C1917';
    sideR = '#0F0E0D';
    stroke = '#FFFDF9';
  } else if (tile.type === 'boost') {
    topFill = '#E0F2FE';
    sideL = '#0284C7';
    sideR = '#0369A1';
    stroke = selected ? '#FEF08A' : '#FFFDF9';
  } else if (tile.type === 'halfway') {
    topFill = '#FEF3C7';
    sideL = '#D97706';
    sideR = '#92400E';
    stroke = selected ? '#14532D' : '#FFFDF9';
  } else if (tile.index === 6) {
    topFill = '#B45334';
    sideL = '#78350F';
    sideR = '#451A03';
    stroke = selected ? '#FEF08A' : 'rgba(254, 243, 199, 0.45)';
  } else if (tile.index === 14) {
    topFill = '#3F473E';
    sideL = '#365314';
    sideR = '#1A2E05';
    stroke = selected ? '#FEF08A' : 'rgba(217, 249, 157, 0.5)';
  } else if (tile.index === 19) {
    topFill = '#C85E3D';
    sideL = '#881337';
    sideR = '#4C0519';
    stroke = selected ? '#FEF08A' : 'rgba(254, 205, 211, 0.5)';
  } else if (tile.index === 23) {
    topFill = '#9F1239';
    sideL = '#881337';
    sideR = '#4C0519';
    stroke = '#FDE68A';
  }

  const topPath = 'M 94 14 Q 102 10 110 14 L 186 52 Q 194 56 186 60 L 110 98 Q 102 102 94 98 L 18 60 Q 10 56 18 52 Z';
  const leftWall = 'M 14 57 L 94 98 Q 102 102 102 102 L 102 120 Q 98 120 94 118 L 18 79 Q 12 76 12 69 L 12 56 Z';
  const rightWall = 'M 190 57 L 110 98 Q 102 102 102 102 L 102 120 Q 106 120 110 118 L 186 79 Q 192 76 192 69 L 192 56 Z';
  const shadowPath = 'M 102 26 L 196 73 L 102 126 L 8 73 Z';

  const isHorizLane = dir === 'Kanan' || dir === 'Kiri';
  const boostAngle = dir === 'Kanan' ? 27 : dir === 'Turun' ? 153 : dir === 'Kiri' ? -153 : -27;

  return (
    <svg viewBox="0 0 204 132" fill="none" aria-hidden="true" className="pointer-events-none block h-full w-full overflow-visible">
      <path d={shadowPath} fill="rgba(5, 14, 10, 0.42)" />
      <g className="pointer-events-auto">
        {tile.type !== 'start_finish' && (
          <>
            <path d={leftWall} fill={sideL} />
            <path d={rightWall} fill={sideR} />
            <path d={topPath} fill={topFill} stroke={stroke} strokeWidth={selected ? 2.4 : 1.4} />
          </>
        )}

        {tile.type === 'normal' && (
          <path
            d={isHorizLane ? 'M 46 39 L 124 78 M 80 22 L 158 61' : 'M 158 39 L 80 78 M 124 22 L 46 61'}
            stroke="#FAF6EE"
            strokeOpacity="0.34"
            strokeWidth="1.6"
          />
        )}

        {tile.type === 'start_finish' && <StartFinishTileDetail />}

        {tile.type === 'boost' && (
          <g>
            <path
              d="M 96 20 Q 102 17 108 20 L 172 52 Q 178 56 172 59 L 108 91 Q 102 94 96 91 L 32 59 Q 26 56 32 52 Z"
              fill="#0284C7"
              stroke="#0369A1"
              strokeWidth="1.6"
            />
            <path
              d="M 32 52 L 96 20 Q 102 17 108 20 L 172 52"
              stroke="#075985"
              strokeWidth="3.2"
              fill="none"
              strokeLinecap="round"
            />
            <g transform={`translate(102, 43) scale(1, 0.5) rotate(${boostAngle})`}>
              <path d="M -28 -16 L -12 0 L -28 16" stroke="#BAE6FD" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
              <path d="M -6 -16 L 10 0 L -6 16" stroke="#E0F2FE" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.88" />
              <path d="M 16 -16 L 32 0 L 16 16" stroke="#FFFDF9" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        )}

        {tile.type === 'halfway' && (
          <g>
            <path d="M 52 79 L 152 29" stroke="#D97706" strokeWidth="4" strokeDasharray="7 5" strokeLinecap="round" />
            <path d="M 46 76 L 146 26" stroke="#FFFDF9" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}

        {tile.index === 6 && (
          <g>
            <path
              d="M 44 50 C 56 32, 92 22, 126 28 C 154 33, 174 47, 166 61 C 158 76, 118 89, 82 85 C 50 81, 32 66, 44 50 Z"
              fill="#5C3415"
              stroke="#3B1D08"
              strokeWidth="2.2"
            />
            <path
              d="M 46 52 C 58 35, 92 26, 126 31 C 150 35, 166 46, 164 56"
              stroke="#2C1304"
              strokeWidth="3.5"
              fill="none"
              strokeLinecap="round"
              opacity="0.72"
            />
            <ellipse cx="116" cy="44" rx="28" ry="13" fill="#78441E" />
            <ellipse cx="80" cy="56" rx="22" ry="10" fill="#6D3D1A" />
            <path d="M 102 38 Q 118 33 132 40" stroke="#B47A4B" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
            <ellipse cx="138" cy="48" rx="6" ry="3.2" fill="#925A2E" stroke="#3B1D08" strokeWidth="1.2" />
            <ellipse cx="66" cy="48" rx="4.5" ry="2.4" fill="#925A2E" stroke="#3B1D08" strokeWidth="1.2" />
          </g>
        )}

        {tile.index === 14 && (
          <g>
            <path d="M 96 22 L 164 56 L 108 84 L 40 50 Z" fill="#1F241E" stroke="#4D7C0F" strokeWidth="1.8" />
            <path d="M 62 42 L 122 72 M 76 35 L 136 65 M 90 28 L 150 58" stroke="#65A30D" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
            <ellipse cx="122" cy="36" rx="16" ry="8" fill="#84CC16" opacity="0.35" />
            <ellipse cx="136" cy="30" rx="10" ry="5" fill="#BEF264" opacity="0.45" />
          </g>
        )}

        {tile.index === 19 && (
          <g>
            <polygon
              points="48,38 78,40 72,47 104,47 98,55 154,53 145,59 91,59 96,51 64,51 69,44 42,43"
              fill="#1C1917"
              stroke="#450A0A"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="M 48 38 L 78 40 L 72 47 L 104 47 L 98 55 L 154 53"
              stroke="#FDE68A"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.78"
            />
          </g>
        )}

        {tile.index === 23 && (
          <g>
            <path d="M 32 50 L 96 18 Q 102 15 108 18 L 172 50" stroke="#FBBF24" strokeWidth="6.5" strokeLinecap="round" fill="none" />
            <path d="M 32 50 L 96 18 Q 102 15 108 18 L 172 50" stroke="#1C1917" strokeWidth="6.5" strokeDasharray="7 7" strokeLinecap="round" fill="none" />
            <g transform="translate(124, 14)">
              <ellipse cx="16" cy="24" rx="15" ry="6" fill="rgba(0,0,0,0.34)" />
              <line x1="6" y1="14" x2="4" y2="24" stroke="#1C1917" strokeWidth="2.6" strokeLinecap="round" />
              <line x1="26" y1="14" x2="28" y2="24" stroke="#1C1917" strokeWidth="2.6" strokeLinecap="round" />
              <rect x="2" y="4" width="28" height="11" rx="2.5" fill="#FBBF24" stroke="#1C1917" strokeWidth="1.5" />
              <path d="M 7 4 L 13 15 M 16 4 L 22 15 M 25 4 L 29 12" stroke="#1C1917" strokeWidth="3.2" />
            </g>
          </g>
        )}
      </g>
    </svg>
  );
});

const StadiumInfieldSvg = React.memo(function StadiumInfieldSvg() {
  const tl = gridToIso(0.55, 0.55);
  const tr = gridToIso(0.55, 6.45);
  const br = gridToIso(4.45, 6.45);
  const bl = gridToIso(4.45, 0.55);
  const center = getStadiumIsoCenter();

  const bands = [];
  const steps = 6;
  for (let i = 0; i < steps; i += 2) {
    const c1 = 0.55 + (5.9 / steps) * i;
    const c2 = 0.55 + (5.9 / steps) * (i + 1);
    const p1 = gridToIso(0.55, c1);
    const p2 = gridToIso(0.55, c2);
    const p3 = gridToIso(4.45, c2);
    const p4 = gridToIso(4.45, c1);
    bands.push(
      <polygon
        key={i}
        points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y} ${p4.x},${p4.y}`}
        fill="#1E5C3E"
        opacity="0.55"
      />
    );
  }

  return (
    <svg aria-hidden="true" className="pointer-events-none absolute left-0 top-0 overflow-visible" style={{ zIndex: 1 }}>
      <polygon
        points={`${tl.x},${tl.y + 12} ${tr.x},${tr.y + 12} ${br.x},${br.y + 12} ${bl.x},${bl.y + 12}`}
        fill="rgba(5, 14, 10, 0.42)"
      />
      <polygon points={`${tl.x},${tl.y} ${tr.x},${tr.y} ${br.x},${br.y} ${bl.x},${bl.y}`} fill="#174931" />
      {bands}
      <polygon
        points={`${tl.x},${tl.y} ${tr.x},${tr.y} ${br.x},${br.y} ${bl.x},${bl.y}`}
        fill="none"
        stroke="#FAF6EE"
        strokeOpacity="0.55"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <g transform={`translate(${center.x}, ${center.y})`}>
        <ellipse cx="0" cy="0" rx="88" ry="44" fill="#14402A" stroke="#FAF6EE" strokeOpacity="0.32" strokeWidth="1.6" />
        <text x="0" y="-2" textAnchor="middle" fontFamily="Fredoka, sans-serif" fontSize="20" fontWeight="700" fill="#FAF6EE" fillOpacity="0.82">
          TL 2016
        </text>
        <text x="0" y="15" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600" fill="#D1FAE5" fillOpacity="0.72">
          24 PETAK
        </text>
      </g>
    </svg>
  );
});

export default function AthleteIsoScene({
  players = [],
  currentTurnSlot,
  roomStatus,
  runnerMotionMap = {},
  activeSkillFx = null,
  activeEmotes = [],
  selectedTileIdx = null,
  onSelectTile,
  cameraMode = 'follow',
  onCameraModeChange,
  focusPlayerId = null,
  focusStamp = 0,
  children
}) {
  const stageRef = useRef(null);
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 });
  const [cam, setCam] = useState({ x: 0, y: 120, zoom: 0.9 });
  const [isDragging, setIsDragging] = useState(false);

  const camRef = useRef(cam);
  camRef.current = cam;
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const lastHandledFocusStampRef = useRef(-1);
  const initializedZoomRef = useRef(false);

  const getDefaultZoom = useCallback((w) => {
    if (w <= 480) return 0.72;
    if (w <= 1024) return 0.88;
    return 1.02;
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const syncRect = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };
    syncRect();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width <= 0) return;
      setStageSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const visibleRunners = useMemo(
    () => players.filter((p) => Boolean(p?.active_character_id)),
    [players]
  );

  const activeTurnPlayer = useMemo(
    () => visibleRunners.find((p) => p.slot_number === currentTurnSlot) || visibleRunners[0] || null,
    [visibleRunners, currentTurnSlot]
  );

  // Sync camera on overview, ROUND_OVER, explicit focus click, or active runner movement in follow mode
  useEffect(() => {
    if (stageSize.w <= 0 || stageSize.h <= 0) return;
    const center = getStadiumIsoCenter();
    if (cameraMode === 'overview' || roomStatus === 'ROUND_OVER' || roomStatus === 'GAME_OVER') {
      const overviewZoom = computeStadiumOverviewZoom(stageSize.w, stageSize.h);
      setCam({ x: center.x, y: center.y + 4, zoom: overviewZoom });
      return;
    }

    const explicitFocus = focusStamp > lastHandledFocusStampRef.current;
    if (cameraMode === 'free' && !explicitFocus) return;
    if (explicitFocus) {
      lastHandledFocusStampRef.current = focusStamp;
    }

    const targetPlayer =
      (focusPlayerId ? visibleRunners.find((p) => p.id === focusPlayerId) : null) ||
      activeTurnPlayer;
    if (!targetPlayer) {
      setCam({ x: center.x, y: center.y + 4, zoom: computeStadiumOverviewZoom(stageSize.w, stageSize.h) });
      return;
    }

    const iso = getAthleteTileIsoPos(targetPlayer.position);
    const useDefault = explicitFocus || !initializedZoomRef.current;
    initializedZoomRef.current = true;
    setCam((prev) => ({
      x: iso.x,
      y: iso.y,
      zoom: useDefault ? getDefaultZoom(stageSize.w) : Math.max(0.65, Math.min(1.15, prev.zoom || getDefaultZoom(stageSize.w)))
    }));
  }, [
    cameraMode,
    roomStatus,
    stageSize.w,
    stageSize.h,
    focusPlayerId,
    focusStamp,
    activeTurnPlayer?.id,
    activeTurnPlayer?.position,
    visibleRunners,
    getDefaultZoom
  ]);

  // Non-passive wheel zoom listener so scrolling never scrolls the host page
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (e.target && e.target.closest && e.target.closest('[data-hud="true"]')) return;
      e.preventDefault();
      if (cameraMode !== 'free' && onCameraModeChange) onCameraModeChange('free');
      setCam((prev) => ({
        ...prev,
        zoom: Math.max(0.28, Math.min(1.5, prev.zoom * (e.deltaY < 0 ? 1.09 : 0.91)))
      }));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [cameraMode, onCameraModeChange]);

  const clampCamera = (x, y) => ({
    x: Math.max(-780, Math.min(780, x)),
    y: Math.max(-220, Math.min(820, y))
  });

  const handlePointerDown = (e) => {
    if (e.target && e.target.closest && e.target.closest('[data-hud="true"]')) return;
    if (e.button !== undefined && e.button !== 0) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      camX: camRef.current.x,
      camY: camRef.current.y,
      moved: false
    };
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      suppressClickRef.current = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic events
      }
      if (cameraMode !== 'free' && onCameraModeChange) onCameraModeChange('free');
    }
    const clamped = clampCamera(drag.camX - dx / camRef.current.zoom, drag.camY - dy / camRef.current.zoom);
    setCam((prev) => ({ ...prev, x: clamped.x, y: clamped.y }));
  };

  const handlePointerUp = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const wasMoved = drag.moved;
    if (wasMoved) {
      try {
        if (!e.currentTarget.hasPointerCapture || e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    }
    dragRef.current = null;
    setIsDragging(false);
    if (wasMoved) {
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
  };

  const handleKeyDown = (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    const step = 64 / Math.max(0.4, camRef.current.zoom);
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onCameraModeChange?.('free');
      setCam((p) => ({ ...p, ...clampCamera(p.x - step, p.y) }));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onCameraModeChange?.('free');
      setCam((p) => ({ ...p, ...clampCamera(p.x + step, p.y) }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      onCameraModeChange?.('free');
      setCam((p) => ({ ...p, ...clampCamera(p.x, p.y - step) }));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onCameraModeChange?.('free');
      setCam((p) => ({ ...p, ...clampCamera(p.x, p.y + step) }));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      onCameraModeChange?.('free');
      setCam((p) => ({ ...p, zoom: Math.min(1.5, p.zoom * 1.12) }));
    } else if (e.key === '-') {
      e.preventDefault();
      onCameraModeChange?.('free');
      setCam((p) => ({ ...p, zoom: Math.max(0.28, p.zoom * 0.88) }));
    } else if (e.key === '0') {
      e.preventDefault();
      onCameraModeChange?.('follow');
    }
  };

  const sortedTiles = useMemo(
    () =>
      TRACK_TILES.filter((tile) => tile.index < 24)
        .map((tile) => ({
          tile,
          iso: getAthleteTileIsoPos(tile.index)
        }))
        .sort((a, b) => a.iso.depth - b.iso.depth),
    []
  );

  const occupiedSet = useMemo(() => {
    const s = new Set();
    visibleRunners.forEach((p) => {
      const idx = p.position >= 24 ? 0 : Math.max(0, p.position || 0);
      s.add(idx);
    });
    return s;
  }, [visibleRunners]);

  const placedRunners = useMemo(() => {
    const buckets = new Map();
    visibleRunners.forEach((p) => {
      const idx = p.position >= 24 ? 0 : Math.max(0, p.position || 0);
      if (!buckets.has(idx)) buckets.set(idx, []);
      buckets.get(idx).push(p);
    });
    const list = [];
    buckets.forEach((group, tileIdx) => {
      const iso = getAthleteTileIsoPos(tileIdx);
      const sortedGroup = [...group].sort((a, b) => a.slot_number - b.slot_number);
      sortedGroup.forEach((p, i) => {
        const { ox, oy } = getRunnerSlotOffset(i, sortedGroup.length);
        list.push({
          player: p,
          x: iso.x + ox,
          y: iso.y + oy,
          dir: iso.dir,
          crowd: sortedGroup.length,
          z: iso.depth * 10 + 11 + i
        });
      });
    });
    return list.sort((a, b) => a.z - b.z);
  }, [visibleRunners]);

  return (
    <div
      ref={stageRef}
      role="region"
      tabIndex={0}
      aria-label="Arena Stadion Eco-Olimpiade Magical Athlete 2.5D"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className="relative h-[calc(100dvh-96px)] min-h-[520px] max-h-[880px] w-full select-none overflow-hidden rounded-2xl border border-[#1E4532] bg-[#0E261B] touch-none focus-visible:outline-2 focus-visible:outline-[#D97706] sm:h-[calc(100dvh-116px)] sm:min-h-[540px]"
      style={{
        backgroundImage: 'radial-gradient(ellipse 84% 72% at 50% 48%, #163C2B 0%, #0E261B 62%, #091A12 100%)',
        cursor: isDragging ? 'grabbing' : 'grab'
      }}
    >
      {/* Concentric Stadium Bowl Surround */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <g fill="none" stroke="#86EFAC" strokeOpacity="0.08">
          <ellipse cx="640" cy="380" rx="560" ry="300" strokeWidth="1.5" />
          <ellipse cx="640" cy="380" rx="640" ry="345" strokeWidth="1" />
          <ellipse cx="640" cy="380" rx="720" ry="390" strokeWidth="1" strokeDasharray="10 10" />
        </g>
      </svg>

      {/* GPU Camera World Layer */}
      <div
        className={`ath-iso-camera ${isDragging ? 'ath-iso-camera-dragging' : ''}`}
        style={{
          transform: `translate3d(${(-cam.x * cam.zoom).toFixed(1)}px, ${(-cam.y * cam.zoom).toFixed(1)}px, 0) scale(${cam.zoom.toFixed(3)})`
        }}
      >
        <StadiumInfieldSvg />

        {/* 24 Isometric Track Tiles */}
        {sortedTiles.map(({ tile, iso }) => {
          const zTile = iso.depth * 10 + 4;
          const hasRunner = occupiedSet.has(tile.index);
          const isLightTop = tile.type === 'start_finish' || tile.type === 'halfway';
          const shortName = ATHLETE_TILE_SHORT_NAMES[tile.index] || (tile.type === 'normal' ? `#${tile.label}` : '');
          const isSelected = selectedTileIdx === tile.index;

          let textTop = '45%';
          if (tile.type === 'start_finish') textTop = '52%';
          else if (tile.type === 'boost' || tile.type === 'trap') textTop = '57%';
          else if (hasRunner && tile.type === 'normal') textTop = '68%';
          else if (hasRunner) textTop = '64%';

          return (
            <button
              key={tile.index}
              type="button"
              aria-label={`Petak ${tile.index}: ${tile.desc || `Lintasan ${tile.index}`}`}
              onClick={() => {
                if (suppressClickRef.current) return;
                onSelectTile?.(tile.index);
              }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-[#FEF08A]"
              style={{
                left: `${iso.x}px`,
                top: `${iso.y}px`,
                width: '204px',
                height: '132px',
                zIndex: zTile
              }}
            >
              <TrackTileSvg tile={tile} dir={iso.dir} selected={isSelected} />
              <span
                className="pointer-events-none absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 text-center"
                style={{ top: textTop }}
              >
                {tile.type === 'normal' ? (
                  <span
                    className="font-mono text-[13px] font-bold leading-none text-[#FFFDF9]"
                    style={{ textShadow: '0 1px 2px rgba(10, 25, 18, 0.45)' }}
                  >
                    #{tile.label}
                  </span>
                ) : tile.type !== 'start_finish' && shortName ? (
                  <span
                    className={`whitespace-nowrap text-[11px] font-bold leading-tight ${
                      isLightTop ? 'text-[#1C1917]' : 'text-[#FFFDF9]'
                    }`}
                    style={isLightTop ? undefined : { textShadow: '0 1px 2px rgba(10, 25, 18, 0.65)' }}
                  >
                    {shortName}
                  </span>
                ) : null}

                {tile.type === 'start_finish' && (
                  <span className="rounded-md bg-[#14532D] px-2 py-0.5 font-mono text-[11px] font-bold leading-tight text-[#FEF3C7] tabular-nums">
                    0 / 24
                  </span>
                )}
                {tile.type === 'boost' && (
                  <span className="rounded-md bg-[#FFFDF9] px-1.5 py-0.5 font-mono text-[11px] font-bold leading-tight text-[#0369A1] tabular-nums">
                    MAJU +2
                  </span>
                )}
                {tile.type === 'halfway' && (
                  <span className="rounded-md bg-[#14532D] px-1.5 py-0.5 font-mono text-[11px] font-bold leading-tight text-[#FFFDF9] tabular-nums">
                    PETAK 12
                  </span>
                )}
                {tile.type === 'trap' && (
                  <span
                    className="rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold leading-tight tabular-nums"
                    style={
                      (tile.penalty || 2) >= 4
                        ? { backgroundColor: '#FEF3C7', color: '#881337' }
                        : { backgroundColor: '#BE123C', color: '#FFFDF9' }
                    }
                  >
                    MUNDUR -{tile.penalty || 2}
                  </span>
                )}
              </span>
            </button>
          );
        })}

        {/* Active Skill VFX Layer */}
        <AthleteSkillBoardFx effect={activeSkillFx} />

        {/* Freestanding Illustrated Mascots */}
        {placedRunners.map(({ player, x, y, dir, crowd, z }) => {
          const ch = CHAR_BY_ID[player.active_character_id];
          if (!ch) return null;
          const palette = getPlayerPalette(player.slot_number);
          const isTurn = roomStatus === 'RACING' && player.slot_number === currentTurnSlot;
          const motion = runnerMotionMap[player.id] || '';
          const flipped = dir === 'Kiri' || dir === 'Turun';
          const spriteSize =
            crowd >= 4 ? 42 : crowd === 3 ? 46 : crowd === 2 ? 52 : isTurn ? 68 : 62;
          const shortPlayer = (player.nama || player.player_name || `P${player.slot_number}`).split(' ')[0];
          const emote = activeEmotes.find((em) => em.slot === player.slot_number);

          return (
            <div
              key={player.id}
              className="ath-iso-runner flex flex-col items-center"
              style={{ left: `${x}px`, top: `${y}px`, zIndex: z }}
            >
              {emote && (
                <div className="pointer-events-none absolute -top-9 left-1/2 z-30 -translate-x-1/2">
                  <div
                    key={emote.id}
                    className="ath-iso-emote-float whitespace-nowrap rounded-lg border border-[#DED6C6] bg-[#FFFDF9] px-2.5 py-1 text-[11px] font-bold text-[#1C1917] shadow-md"
                  >
                    {emote.text}
                  </div>
                </div>
              )}

              {isTurn && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2" aria-hidden="true">
                  <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
                    <path d="M8 11 L2 2 H14 Z" fill="#F59E0B" stroke="#FFFDF9" strokeWidth="1.5" strokeLinejoin="round" />
                  </svg>
                </div>
              )}

              <div
                className={`flex flex-col items-center ${
                  motion === 'hop'
                    ? 'ath-iso-runner-hop'
                    : motion === 'skill'
                    ? 'ath-iso-runner-skill'
                    : motion === 'knockback'
                    ? 'ath-iso-runner-knockback'
                    : ''
                }`}
              >
                <img
                  src={ch.image}
                  alt={ch.name}
                  width={spriteSize}
                  height={spriteSize}
                  className="block object-contain"
                  style={{
                    width: `${spriteSize}px`,
                    height: `${spriteSize}px`,
                    transform: flipped ? 'scaleX(-1)' : undefined,
                    filter: 'drop-shadow(0 5px 5px rgba(10, 22, 15, 0.42))'
                  }}
                />
              </div>

              <div
                aria-hidden="true"
                className="-mt-1 h-2.5 w-10 rounded-full"
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(10, 22, 15, 0.48) 0%, rgba(10, 22, 15, 0) 75%)'
                }}
              />

              <span
                className="mt-0.5 whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[11px] font-bold leading-tight shadow-sm"
                style={{ backgroundColor: palette.pillBg, color: palette.pillFg }}
              >
                P{player.slot_number} {shortPlayer}
              </span>
            </div>
          );
        })}
      </div>

      {/* Floating HUD Overlay Slot */}
      {children}
    </div>
  );
}
