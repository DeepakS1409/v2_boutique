import { ArrowLeft, ArrowRight } from 'lucide-react';
import './RailControls.css';

export interface RailControlsProps {
  activeIndex: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onSelectIndex: (index: number) => void;
}

export function RailControls({
  activeIndex,
  total,
  onPrev,
  onNext,
  onSelectIndex,
}: RailControlsProps) {
  const formattedCurrent = String(activeIndex + 1).padStart(2, '0');
  const formattedTotal = String(total).padStart(2, '0');

  return (
    <div className="v2-rail-controls" aria-label="Garment rail navigation">
      <div className="v2-rail-controls__arrows">
        <button
          type="button"
          className="v2-rail-controls__btn"
          onClick={onPrev}
          disabled={activeIndex === 0}
          aria-label="Previous garment"
        >
          <ArrowLeft size={16} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          className="v2-rail-controls__btn"
          onClick={onNext}
          disabled={activeIndex === total - 1}
          aria-label="Next garment"
        >
          <ArrowRight size={16} strokeWidth={1.5} />
        </button>
      </div>

      <span className="v2-rail-controls__counter" aria-live="polite">
        {formattedCurrent} / {formattedTotal}
      </span>

      <div className="v2-rail-controls__dots" role="tablist" aria-label="Select garment">
        {Array.from({ length: total }).map((_, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`Garment ${idx + 1}`}
              onClick={() => onSelectIndex(idx)}
              className={`v2-rail-controls__dot ${isActive ? 'v2-rail-controls__dot--active' : ''}`.trim()}
            />
          );
        })}
      </div>
    </div>
  );
}
