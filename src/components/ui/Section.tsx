import type { HTMLAttributes, ReactNode } from 'react';
import './Section.css';

export type SectionSurface = 'primary' | 'secondary' | 'dark';
export type SectionSpacing = 'sm' | 'md' | 'lg';

export interface SectionProps extends HTMLAttributes<HTMLElement> {
  surface?: SectionSurface;
  spacing?: SectionSpacing;
  children: ReactNode;
}

export function Section({
  surface = 'primary',
  spacing = 'md',
  className = '',
  children,
  ...rest
}: SectionProps) {
  return (
    <section
      className={`v2-section v2-section--${surface} v2-section--${spacing} ${className}`.trim()}
      {...rest}
    >
      {children}
    </section>
  );
}
