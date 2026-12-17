export interface ColorToken {
  name: string;
  variable: string;
  hex: string;
  usage: string;
}

export const COLOR_TOKENS: Record<string, ColorToken[]> = {
  brand: [
    {
      name: 'Antique Gold',
      variable: '--color-primary',
      hex: '#C5A46D',
      usage: 'Primary CTAs, active highlights, focus borders',
    },
    {
      name: 'Champagne Gold',
      variable: '--color-secondary',
      hex: '#D8BC8B',
      usage: 'Hover accents, overlines, subtle highlights',
    },
    {
      name: 'Warm Bronze Tint',
      variable: '--color-secondary-soft',
      hex: '#2E241B',
      usage: 'Soft badges, text selection, subtle highlights',
    },
  ],
  surfaces: [
    {
      name: 'Midnight Espresso',
      variable: '--color-bg-primary',
      hex: '#100E0D',
      usage: 'Main page background',
    },
    {
      name: 'Deep Atelier',
      variable: '--color-bg-secondary',
      hex: '#181412',
      usage: 'Alternating editorial sections',
    },
    {
      name: 'Elevated Espresso',
      variable: '--color-bg-tertiary',
      hex: '#211B17',
      usage: 'Image placeholders, recessed containers',
    },
    {
      name: 'Card Surface',
      variable: '--color-bg-elevated',
      hex: '#241E19',
      usage: 'Product cards, inputs, popovers',
    },
    {
      name: 'Hover Surface',
      variable: '--color-bg-hover',
      hex: '#30251C',
      usage: 'Interactive card and button hover states',
    },
  ],
  text: [
    {
      name: 'Warm Ivory',
      variable: '--color-text-primary',
      hex: '#F5F0E8',
      usage: 'Headings and primary body copy',
    },
    {
      name: 'Soft Taupe',
      variable: '--color-text-secondary',
      hex: '#B8ADA0',
      usage: 'Descriptions, secondary metadata',
    },
    {
      name: 'Muted Stone',
      variable: '--color-text-muted',
      hex: '#8D8175',
      usage: 'Captions, hints, subtle labels',
    },
  ],
};

export const TYPOGRAPHY_SCALE = [
  {
    name: 'Display 2XL',
    className: 'type-display-2xl',
    token: '--text-display-2xl',
    spec: 'Cormorant Garamond · 48–84px · Tight',
    sample: 'Quiet Architectural Form',
  },
  {
    name: 'Display XL',
    className: 'type-display-xl',
    token: '--text-display-xl',
    spec: 'Cormorant Garamond · 40–64px · Tight',
    sample: 'Autumn / Winter Atelier',
  },
  {
    name: 'Heading 1',
    className: 'type-h1',
    token: '--text-h1',
    spec: 'Cormorant Garamond · 30–40px · Medium',
    sample: 'Tailored Silk & Cashmere',
  },
  {
    name: 'Heading 2',
    className: 'type-h2',
    token: '--text-h2',
    spec: 'Cormorant Garamond · 24–32px · Medium',
    sample: 'Curated Seasonal Capsule',
  },
  {
    name: 'Body Large',
    className: 'type-body-lg',
    token: '--text-body-lg',
    spec: 'DM Sans · 17px · Light 300',
    sample: 'Crafted in small batches with Italian double-faced wool and unbleached silk organza.',
  },
  {
    name: 'Body',
    className: 'type-body',
    token: '--text-body',
    spec: 'DM Sans · 15px · Regular 400',
    sample: 'Designed for effortless movement with concealed horn closures and hand-finished seams.',
  },
  {
    name: 'Overline',
    className: 'type-overline',
    token: '--text-overline',
    spec: 'DM Sans · 11px · Uppercase · +0.22em',
    sample: 'V2 BOUTIQUE · MILAN & PARIS',
  },
];
