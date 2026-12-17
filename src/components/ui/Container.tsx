import type { HTMLAttributes, ReactNode } from 'react';
import './Container.css';

export type ContainerSize = 'sm' | 'md' | 'lg' | 'xl';

export interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  size?: ContainerSize;
  children: ReactNode;
}

export function Container({
  size = 'xl',
  className = '',
  children,
  ...rest
}: ContainerProps) {
  return (
    <div className={`v2-container v2-container--${size} ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
