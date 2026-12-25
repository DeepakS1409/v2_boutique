import { useState } from 'react';
import { Package } from 'lucide-react';

export interface OrderItemThumbProps {
  src?: string | null;
  alt: string;
  size?: 'sm' | 'md';
  onClick?: () => void;
}

export function OrderItemThumb({
  src,
  alt,
  size = 'md',
  onClick,
}: OrderItemThumbProps) {
  const [failed, setFailed] = useState(false);
  const width = size === 'sm' ? '3rem' : '3.5rem';
  const height = size === 'sm' ? '3.75rem' : '4.5rem';

  const hasValidSrc = Boolean(src && !failed);

  const inner = hasValidSrc ? (
    <img
      src={src!}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition: 'center 18%',
        display: 'block',
      }}
    />
  ) : (
    <span
      style={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        color: 'var(--color-text-muted)',
      }}
      aria-label={alt}
    >
      <Package size={18} strokeWidth={1.5} />
    </span>
  );

  const boxStyle: React.CSSProperties = {
    width,
    height,
    flexShrink: 0,
    overflow: 'hidden',
    borderRadius: '4px',
    border: '1px solid var(--color-border-subtle)',
    backgroundColor: 'var(--color-bg-tertiary)',
    padding: 0,
  };

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Preview image for ${alt}`}
        style={{ ...boxStyle, cursor: 'zoom-in' }}
      >
        {inner}
      </button>
    );
  }

  return <div style={boxStyle}>{inner}</div>;
}
