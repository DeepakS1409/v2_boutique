import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { OrderItemThumb } from '@/components/ui';

export interface LightboxImageItem {
  url: string;
  label?: string;
}

export interface AdminImageLightboxProps {
  open: boolean;
  title: string;
  subtitle?: string;
  images: LightboxImageItem[];
  initialIndex?: number;
  onClose: () => void;
}

export function AdminImageLightbox({
  open,
  title,
  subtitle,
  images,
  initialIndex = 0,
  onClose,
}: AdminImageLightboxProps) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  useEffect(() => {
    setActiveIndex(initialIndex);
  }, [initialIndex, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const current = images[activeIndex] ?? images[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Image preview for ${title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 130,
        backgroundColor: 'rgba(17, 24, 39, 0.72)',
        display: 'grid',
        placeItems: 'center',
        padding: 'var(--space-4)',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '8px',
          width: '100%',
          maxWidth: '34rem',
          padding: 'var(--space-5)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-4)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)' }}>
          <div>
            {subtitle && (
              <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
                {subtitle}
              </div>
            )}
            <strong style={{ fontSize: '1rem' }}>
              {current?.label || title}
            </strong>
          </div>
          <button
            type="button"
            aria-label="Close image preview"
            onClick={onClose}
            style={{
              width: '2.25rem',
              height: '2.25rem',
              borderRadius: '6px',
              border: '1px solid var(--admin-border)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            aspectRatio: '3 / 4',
            maxHeight: '60vh',
            width: '100%',
            overflow: 'hidden',
            borderRadius: '6px',
            backgroundColor: '#F3F4F6',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {current?.url ? (
            <img
              src={current.url}
              alt={current.label || title}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          ) : (
            <span style={{ color: 'var(--admin-text-muted)', fontSize: '0.875rem' }}>
              No product image available
            </span>
          )}
        </div>

        {images.length > 1 && (
          <div style={{ display: 'flex', gap: 'var(--space-2)', overflowX: 'auto' }}>
            {images.map((img, idx) => (
              <div
                key={`${img.url}-${idx}`}
                style={{
                  padding: '2px',
                  borderRadius: '6px',
                  border:
                    idx === activeIndex
                      ? '2px solid var(--admin-accent)'
                      : '2px solid transparent',
                }}
              >
                <OrderItemThumb
                  src={img.url}
                  alt={img.label || title}
                  size="sm"
                  onClick={() => setActiveIndex(idx)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
