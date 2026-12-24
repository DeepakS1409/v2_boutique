export interface ColorToken {
  name: string;
  variable: string;
  hex: string;
  usage: string;
}

export const COLOR_TOKENS: Record<string, ColorToken[]> = {
  brand: [
    {
      name: 'Deep Charcoal',
      variable: '--color-primary',
      hex: '#1C1B1A',
      usage: 'Primary CTAs, primary text, active focus borders',
    },
    {
      name: 'Subtle Taupe',
      variable: '--color-secondary',
      hex: '#9C8B7A',
      usage: 'Accent details, overlines, subtle highlights',
    },
    {
      name: 'Soft Taupe-Beige',
      variable: '--color-secondary-soft',
      hex: '#EFEAE2',
      usage: 'Soft badges, subtle highlights',
    },
  ],
  surfaces: [
    {
      name: 'Warm Ivory',
      variable: '--color-bg-primary',
      hex: '#FAF8F5',
      usage: 'Main page background',
    },
    {
      name: 'Soft Beige',
      variable: '--color-bg-secondary',
      hex: '#F2ECE4',
      usage: 'Alternating editorial sections',
    },
    {
      name: 'Warm Sand',
      variable: '--color-bg-tertiary',
      hex: '#EAE3D8',
      usage: 'Image placeholders, recessed containers',
    },
    {
      name: 'Crisp White',
      variable: '--color-bg-elevated',
      hex: '#FFFFFF',
      usage: 'Product cards, inputs, popovers',
    },
    {
      name: 'Hover Surface',
      variable: '--color-bg-hover',
      hex: '#F5EFE7',
      usage: 'Interactive card and button hover states',
    },
  ],
  text: [
    {
      name: 'Deep Charcoal',
      variable: '--color-text-primary',
      hex: '#1C1B1A',
      usage: 'Headings and primary body copy',
    },
    {
      name: 'Muted Grey',
      variable: '--color-text-secondary',
      hex: '#686460',
      usage: 'Descriptions, secondary metadata',
    },
    {
      name: 'Warm Grey',
      variable: '--color-text-muted',
      hex: '#8E8882',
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
