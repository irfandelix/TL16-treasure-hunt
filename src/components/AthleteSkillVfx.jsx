import React from 'react';
import { ATHLETE_SKILL_VFX, getAthleteTileIsoPos } from '../lib/athleteIso';

function PatternGeometry({ pattern, color }) {
  switch (pattern) {
    case 'corrosive':
    case 'viscous':
      return (
        <>
          <ellipse className="ath-iso-geo-ring-1" cx="0" cy="0" rx="68" ry="35" stroke={color} strokeWidth="2.8" fill="rgba(180, 83, 9, 0.14)" />
          <polygon className="ath-iso-geo-ring-2" points="0,-24 44,0 0,24 -44,0" stroke="#FFFDF9" strokeWidth="2" fill="none" />
          <line className="ath-iso-geo-line" x1="-46" y1="-10" x2="-68" y2="-28" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <line className="ath-iso-geo-line" x1="46" y1="-10" x2="68" y2="-28" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <line className="ath-iso-geo-line" x1="0" y1="-26" x2="0" y2="-48" stroke="#FFFDF9" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'prism':
    case 'conduit':
      return (
        <>
          <polygon className="ath-iso-geo-ring-1" points="0,-36 72,0 0,36 -72,0" stroke={color} strokeWidth="2.6" fill="rgba(14, 116, 144, 0.12)" />
          <polygon className="ath-iso-geo-ring-2" points="0,-24 48,0 0,24 -48,0" stroke="#FFFDF9" strokeWidth="2" strokeDasharray="8 5" fill="none" />
          <line className="ath-iso-geo-line" x1="-54" y1="0" x2="-78" y2="-16" stroke="#FFFDF9" strokeWidth="2.2" strokeLinecap="round" />
          <line className="ath-iso-geo-line" x1="54" y1="0" x2="78" y2="-16" stroke="#FFFDF9" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'crush':
    case 'fault':
    case 'slide':
      return (
        <>
          <ellipse className="ath-iso-geo-ring-1" cx="0" cy="0" rx="70" ry="36" stroke={color} strokeWidth="3" fill="rgba(180, 83, 9, 0.12)" />
          <path className="ath-iso-geo-line" d="M -52 -6 L -18 -14 L -6 6 L 26 -8 L 54 6" stroke="#FFFDF9" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <line className="ath-iso-geo-line" x1="-38" y1="-26" x2="-56" y2="-42" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <line className="ath-iso-geo-line" x1="38" y1="-26" x2="56" y2="-42" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </>
      );
    case 'flare':
    case 'magma':
      return (
        <>
          <ellipse className="ath-iso-geo-ring-1" cx="0" cy="0" rx="72" ry="36" stroke={color} strokeWidth="2.8" fill="rgba(194, 65, 12, 0.16)" />
          <ellipse className="ath-iso-geo-ring-2" cx="0" cy="0" rx="48" ry="24" stroke="#FDE68A" strokeWidth="2.2" strokeDasharray="9 5" />
          <line className="ath-iso-geo-line" x1="-44" y1="-14" x2="-60" y2="-38" stroke="#FDE68A" strokeWidth="2.4" strokeLinecap="round" />
          <line className="ath-iso-geo-line" x1="0" y1="-26" x2="0" y2="-52" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <line className="ath-iso-geo-line" x1="44" y1="-14" x2="60" y2="-38" stroke="#FDE68A" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );
    case 'shield':
    case 'cluster':
    case 'cycle':
    case 'odor':
      return (
        <>
          <ellipse className="ath-iso-geo-ring-1" cx="0" cy="0" rx="68" ry="34" stroke={color} strokeWidth="2.6" fill="rgba(21, 128, 61, 0.14)" />
          <ellipse className="ath-iso-geo-ring-2" cx="0" cy="0" rx="46" ry="23" stroke="#FFFDF9" strokeWidth="2" strokeDasharray="12 6" />
          <path className="ath-iso-geo-line" d="M -52 -16 Q -32 -36 -12 -24" stroke="#FFFDF9" strokeWidth="2.2" strokeLinecap="round" />
          <path className="ath-iso-geo-line" d="M 52 -16 Q 32 -36 12 -24" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    default:
      // settling, surge, aeration
      return (
        <>
          <ellipse className="ath-iso-geo-ring-1" cx="0" cy="0" rx="68" ry="35" stroke={color} strokeWidth="2.6" fill="rgba(255, 253, 249, 0.12)" />
          <ellipse className="ath-iso-geo-ring-2" cx="0" cy="0" rx="46" ry="23" stroke="#FFFDF9" strokeWidth="2" strokeDasharray="10 6" />
          <line className="ath-iso-geo-line" x1="-58" y1="-8" x2="-78" y2="-18" stroke="#FFFDF9" strokeWidth="2.2" strokeLinecap="round" />
          <line className="ath-iso-geo-line" x1="58" y1="-8" x2="78" y2="-18" stroke="#FFFDF9" strokeWidth="2.2" strokeLinecap="round" />
          <line className="ath-iso-geo-line" x1="-34" y1="-28" x2="-46" y2="-40" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <line className="ath-iso-geo-line" x1="34" y1="-28" x2="46" y2="-40" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
  }
}

export function AthleteSkillBoardFx({ effect }) {
  if (!effect) return null;
  const meta = ATHLETE_SKILL_VFX[effect.skillId] || ATHLETE_SKILL_VFX.clarifier_unit;
  const color = effect.color || meta.color;
  const badge = effect.badge || meta.badge;
  const tiles = Array.isArray(effect.tileIndices) && effect.tileIndices.length > 0
    ? effect.tileIndices
    : [effect.tileIndex ?? 0];

  return (
    <>
      {tiles.map((tileIdx, i) => {
        const iso = getAthleteTileIsoPos(tileIdx);
        return (
          <React.Fragment key={`${effect.id}-${tileIdx}-${i}`}>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${iso.x}px`, top: `${iso.y - 11}px`, zIndex: iso.depth * 10 + 9 }}
            >
              <svg width="184" height="104" viewBox="-92 -52 184 104" fill="none" className="overflow-visible">
                <PatternGeometry pattern={meta.pattern} color={color} />
              </svg>
            </div>
            {i === 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${iso.x}px`, top: `${iso.y - 18}px`, zIndex: iso.depth * 10 + 22 }}
              >
                <div
                  className="ath-iso-tag-float whitespace-nowrap rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold text-[#FFFDF9] shadow-md"
                  style={{ backgroundColor: color }}
                >
                  {badge}
                </div>
              </div>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
}

export function AthleteSkillCallout({ effect }) {
  if (!effect) return null;
  const meta = ATHLETE_SKILL_VFX[effect.skillId] || ATHLETE_SKILL_VFX.clarifier_unit;
  const color = effect.color || meta.color;

  return (
    <div
      key={effect.id}
      role="status"
      aria-live="polite"
      className="ath-iso-callout-in pointer-events-none inline-flex max-w-[min(360px,calc(100vw-24px))] items-center gap-2.5 rounded-[14px] border border-[#DED6C6] bg-[#FFFDF9] py-2 pl-2.5 pr-3.5 shadow-lg"
      style={{ borderLeftWidth: '4px', borderLeftColor: color }}
    >
      {effect.image ? (
        <img
          src={effect.image}
          alt={effect.title || meta.title}
          width={38}
          height={38}
          className="h-9 w-9 shrink-0 object-contain"
        />
      ) : null}
      <div className="min-w-0 text-left">
        <div
          className="truncate text-[13px] font-bold leading-tight text-[#1C1917]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {effect.title || meta.title}
        </div>
        <div className="truncate text-[11px] font-medium leading-snug text-[#57534E]">
          {effect.subtitle || effect.badge || meta.badge}
        </div>
      </div>
    </div>
  );
}
