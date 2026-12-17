import type { CSSProperties } from 'react';
import type { GarmentRailEntry } from '@/types/garment';
import './GarmentItem.css';

export interface GarmentItemProps {
  garment: GarmentRailEntry;
  /** Signed continuous offset from scrollProgress (e.g. -1.25, 0, +1.5) */
  offset: number;
  isSelected: boolean;
  layoutMode: 'desktop' | 'tablet' | 'mobile';
  onSelect: () => void;
  onOpenDetail: () => void;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function getRailTransformVars(
  offset: number,
  layoutMode: 'desktop' | 'tablet' | 'mobile'
): CSSProperties {
  const abs = Math.abs(offset);
  const maxVisible = layoutMode === 'mobile' ? 1.45 : 3.2;
  const isVisible = abs <= maxVisible;

  if (layoutMode === 'mobile') {
    const tx = offset * 175;
    const tz = abs * -95;
    const scale = clamp(1 - abs * 0.16, 0.72, 1);
    const opacity = clamp(1 - abs * 0.55, 0, 1);
    const ry = clamp(offset * -5, -8, 8);

    return {
      '--tx': `${tx.toFixed(1)}px`,
      '--ty': '0px',
      '--tz': `${tz.toFixed(1)}px`,
      '--scale': scale.toFixed(3),
      '--ry': `${ry.toFixed(2)}deg`,
      '--item-opacity': isVisible ? opacity.toFixed(3) : '0',
      '--item-z': Math.round(30 - abs * 5),
      '--item-pointer': abs <= 1.2 ? 'auto' : 'none',
      '--shadow-opacity': clamp(1 - abs * 0.6, 0.1, 1).toFixed(2),
    } as CSSProperties;
  }

  const xStep = layoutMode === 'tablet' ? 128 : 162;
  const yStep = layoutMode === 'tablet' ? 22 : 30;
  const zStep = layoutMode === 'tablet' ? 115 : 155;

  // Outgoing garments (offset < 0) move backward (-Z) and slightly left/down;
  // incoming garments (offset > 0) approach from upper-right background (+X, -Y, -Z).
  const tx = offset < 0 ? offset * xStep * 1.05 : offset * xStep;
  const ty = offset * -yStep;
  const tz = abs * -zStep;
  const scale = clamp(1 - abs * 0.13, 0.52, 1);
  const ry = clamp(offset * -7.5, -14, 14);
  const opacity = clamp(1 - abs * 0.27, 0, 1);

  return {
    '--tx': `${tx.toFixed(1)}px`,
    '--ty': `${ty.toFixed(1)}px`,
    '--tz': `${tz.toFixed(1)}px`,
    '--scale': scale.toFixed(3),
    '--ry': `${ry.toFixed(2)}deg`,
    '--item-opacity': isVisible ? opacity.toFixed(3) : '0',
    '--item-z': Math.round(40 - abs * 6),
    '--item-pointer': isVisible ? 'auto' : 'none',
    '--shadow-opacity': clamp(1 - abs * 0.45, 0.12, 1).toFixed(2),
  } as CSSProperties;
}

export function GarmentItem({
  garment,
  offset,
  isSelected,
  layoutMode,
  onSelect,
  onOpenDetail,
}: GarmentItemProps) {
  const styleVars = getRailTransformVars(offset, layoutMode);
  const abs = Math.abs(offset);

  const handleClick = () => {
    if (isSelected) {
      onOpenDetail();
    } else {
      onSelect();
    }
  };

  return (
    <div
      className={`v2-rail-item ${isSelected ? 'v2-rail-item--selected' : ''}`.trim()}
      style={styleVars}
      aria-hidden={abs > (layoutMode === 'mobile' ? 1.4 : 3.1)}
    >
      <button
        type="button"
        onClick={handleClick}
        className="v2-rail-item__button"
        aria-label={
          isSelected
            ? `View details for ${garment.name}`
            : `Select ${garment.name}`
        }
        aria-current={isSelected ? 'true' : undefined}
        tabIndex={abs <= 2 ? 0 : -1}
      >
        {/* Boutique Hanger SVG */}
        <svg
          className="v2-hanger"
          viewBox="0 0 180 48"
          fill="none"
          aria-hidden="true"
        >
          {/* Brass hook */}
          <path
            d="M90 15V9.5C90 5.5 93.2 2.5 97 2.5C100.8 2.5 103.5 5.2 103.5 8.5C103.5 11.4 101.2 13.5 98.5 13.5"
            stroke="#C5A46D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Brass collar */}
          <rect x="86" y="14" width="8" height="4" rx="1.5" fill="#A68652" />
          {/* Sculpted walnut shoulder bar */}
          <path
            d="M8 42C36 28 66 20 90 18C114 20 144 28 172 42"
            stroke="#362C25"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M14 40C40 27.5 68 20.5 90 18.8C112 20.5 140 27.5 166 40"
            stroke="rgba(216, 188, 139, 0.32)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>

        <div className="v2-rail-item__garment">
          <img
            src={garment.image}
            alt={garment.name}
            loading={abs <= 1.5 ? 'eager' : 'lazy'}
            decoding="async"
            className="v2-rail-item__img"
          />
          <span className="v2-rail-item__edition">{garment.editionCode}</span>
          {isSelected && (
            <span className="v2-rail-item__cta">View Details</span>
          )}
        </div>

        <div className="v2-rail-item__floor-shadow" aria-hidden="true" />
      </button>
    </div>
  );
}
