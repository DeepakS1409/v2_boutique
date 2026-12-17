import type { HTMLAttributes } from 'react';
import './Divider.css';

export interface DividerProps extends HTMLAttributes<HTMLHRElement> {
  orientation?: 'horizontal' | 'vertical';
}

export function Divider({
  orientation = 'horizontal',
  className = '',
  ...rest
}: DividerProps) {
  return (
    <hr
      aria-orientation={orientation}
      className={`v2-divider v2-divider--${orientation} ${className}`.trim()}
      {...rest}
    />
  );
}
