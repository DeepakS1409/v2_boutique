import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type TouchEvent,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge, Button, Container } from '@/components/ui';
import type { GarmentRailEntry } from '@/types/garment';
import { GarmentItem } from './GarmentItem';
import { RailControls } from './RailControls';
import './GarmentRail.css';

export interface GarmentRailProps {
  items: GarmentRailEntry[];
  initialIndex?: number;
  onOpenDetail?: (garment: GarmentRailEntry) => void;
}

type LayoutMode = 'desktop' | 'tablet' | 'mobile';

function getLayoutMode(): LayoutMode {
  if (typeof window === 'undefined') return 'desktop';
  if (window.matchMedia('(max-width: 640px)').matches) return 'mobile';
  if (window.matchMedia('(max-width: 1024px)').matches) return 'tablet';
  return 'desktop';
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Maps linear segment fraction [0, 1] into a dwell-and-glide curve so each
 * garment settles cleanly into foreground focus before the next transition.
 */
function applyDwellCurve(rawProgress: number, maxIndex: number): number {
  if (maxIndex <= 0) return 0;
  const clamped = clamp(rawProgress, 0, maxIndex);
  const seg = Math.floor(clamped);
  if (seg >= maxIndex) return maxIndex;

  const frac = clamped - seg;
  const dwell = 0.16;
  const glideSpan = 1 - dwell * 2;

  if (frac <= dwell) return seg;
  if (frac >= 1 - dwell) return seg + 1;

  const t = (frac - dwell) / glideSpan;
  const smooth = t * t * (3 - 2 * t);
  return seg + smooth;
}

export function GarmentRail({
  items,
  initialIndex = 0,
  onOpenDetail,
}: GarmentRailProps) {
  const navigate = useNavigate();
  const maxIndex = Math.max(0, items.length - 1);
  const safeInitial = clamp(initialIndex, 0, maxIndex);

  const [scrollProgress, setScrollProgress] = useState<number>(safeInitial);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(getLayoutMode);

  const trackRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const activeIndex = clamp(Math.round(scrollProgress), 0, maxIndex);

  useEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 640px)');
    const tabletQuery = window.matchMedia('(max-width: 1024px)');

    const updateMode = () => setLayoutMode(getLayoutMode());
    mobileQuery.addEventListener('change', updateMode);
    tabletQuery.addEventListener('change', updateMode);
    return () => {
      mobileQuery.removeEventListener('change', updateMode);
      tabletQuery.removeEventListener('change', updateMode);
    };
  }, []);

  const syncProgressFromScroll = useCallback(() => {
    rafRef.current = null;
    const track = trackRef.current;
    const sticky = stickyRef.current;
    if (!track || !sticky || maxIndex === 0) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const trackRect = track.getBoundingClientRect();
    const stickyHeight = sticky.offsetHeight;
    const scrollableDistance = track.offsetHeight - stickyHeight;
    if (scrollableDistance <= 0) return;

    const stickyTop = parseFloat(getComputedStyle(sticky).top) || 0;
    const progressRatio = clamp((stickyTop - trackRect.top) / scrollableDistance, 0, 1);

    setScrollProgress(applyDwellCurve(progressRatio * maxIndex, maxIndex));
  }, [maxIndex]);

  useEffect(() => {
    const handleScrollOrResize = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(syncProgressFromScroll);
    };

    syncProgressFromScroll();
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [syncProgressFromScroll]);

  const scrollToIndex = useCallback(
    (targetIndex: number) => {
      const clamped = clamp(targetIndex, 0, maxIndex);
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const track = trackRef.current;
      const sticky = stickyRef.current;
      if (!track || !sticky || prefersReduced || maxIndex === 0) {
        setScrollProgress(clamped);
        return;
      }

      const scrollableDistance = track.offsetHeight - sticky.offsetHeight;
      if (scrollableDistance <= 0) {
        setScrollProgress(clamped);
        return;
      }

      const stickyTop = parseFloat(getComputedStyle(sticky).top) || 0;
      const trackPageTop = track.getBoundingClientRect().top + window.scrollY;
      const targetRatio = clamped / maxIndex;
      const targetScrollY = trackPageTop - stickyTop + targetRatio * scrollableDistance;

      window.scrollTo({
        top: Math.max(0, targetScrollY),
        behavior: 'smooth',
      });
    },
    [maxIndex]
  );

  const stepPrev = useCallback(() => {
    scrollToIndex(activeIndex - 1);
  }, [activeIndex, scrollToIndex]);

  const stepNext = useCallback(() => {
    scrollToIndex(activeIndex + 1);
  }, [activeIndex, scrollToIndex]);

  const handleOpenDetail = useCallback(
    (garment: GarmentRailEntry) => {
      if (onOpenDetail) {
        onOpenDetail(garment);
      } else {
        navigate(`/product/${garment.slug}`);
      }
    },
    [navigate, onOpenDetail]
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      stepNext();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      stepPrev();
    }
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const touch = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        stepNext();
      } else {
        stepPrev();
      }
    }
  };

  const activeGarment = items[activeIndex];
  if (!activeGarment) return null;

  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: activeGarment.currency ?? 'USD',
    maximumFractionDigits: 0,
  }).format(activeGarment.price);

  const trackStyle = {
    '--rail-segments': maxIndex,
  } as CSSProperties;

  return (
    <section
      ref={trackRef}
      style={trackStyle}
      className="v2-rail-scroll-track"
      aria-roledescription="carousel"
      aria-label="V2 Boutique Scroll-Driven Garment Showcase"
    >
      <div ref={stickyRef} className="v2-rail-sticky">
        <Container>
          <div className="v2-rail-layout">
            <div className="v2-rail-info">
              <span className="type-overline v2-rail-info__kicker">
                Autumn / Winter 2026 · {activeGarment.collectionTag}
              </span>

              <h1 className="type-display-xl">
                Quiet <span className="editorial-italic">Architectural</span> Form
              </h1>

              <div className="v2-rail-info__meta" aria-live="polite">
                <div className="v2-rail-info__price-row">
                  <h2 className="type-h2">{activeGarment.name}</h2>
                  <span className="type-h4 text-secondary">{formattedPrice}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  {activeGarment.badge && (
                    <Badge variant="accent">{activeGarment.badge}</Badge>
                  )}
                  <span className="type-caption">
                    {activeGarment.material ?? activeGarment.category}
                  </span>
                </div>

                <p className="type-body-sm text-secondary">
                  {activeGarment.silhouetteNote}
                </p>
              </div>

              <div className="v2-rail-info__actions">
                <Button
                  variant="primary"
                  size="md"
                  rightIcon={<ArrowRight size={14} strokeWidth={1.5} />}
                  onClick={() => handleOpenDetail(activeGarment)}
                >
                  View Details
                </Button>

                <RailControls
                  activeIndex={activeIndex}
                  total={items.length}
                  onPrev={stepPrev}
                  onNext={stepNext}
                  onSelectIndex={scrollToIndex}
                />
              </div>

              <span className="v2-rail-info__hint">
                Scroll down to see more outfits, or use the arrows
              </span>
            </div>

            <div
              className="v2-rail-stage"
              tabIndex={0}
              onKeyDown={handleKeyDown}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              aria-label="Interactive 3D boutique garment rail. Scroll or use arrow keys to browse."
            >
              <div className="v2-rail-rod" aria-hidden="true" />
              <div className="v2-rail-stage__floor" aria-hidden="true" />
              {items.map((garment, idx) => (
                <GarmentItem
                  key={garment.id}
                  garment={garment}
                  offset={idx - scrollProgress}
                  isSelected={idx === activeIndex}
                  layoutMode={layoutMode}
                  onSelect={() => scrollToIndex(idx)}
                  onOpenDetail={() => handleOpenDetail(garment)}
                />
              ))}
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}
