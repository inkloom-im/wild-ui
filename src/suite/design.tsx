'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { Theme, type ThemeProps } from '../theme.js';
import { themeStyle, type ThemeConfig } from '../theme-config.js';

export const presets = {
  original: '#af3422',
  dark: '#f08066',
  mono: '#444444',
  industrial: '#f3b522',
  forest: '#20644b',
  ocean: '#165e9a',
  contrast: '#000000',
};
export type PaletteName = keyof typeof presets;
function luminance(hex: string) {
  if (!/^#[a-f0-9]{6}$/i.test(hex)) throw Error('Expected #rrggbb');
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)!
    .map(h => {
      const c = parseInt(h, 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Compare two opaque sRGB colors, returning the unrounded contrast ratio. */
export function contrastRatio(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** Scoped palettes with optional system mode. A nested theme can use an independent palette. */
export function DesignProvider({
  palette = 'original',
  mode = 'system',
  motion = 'normal',
  config,
  style,
  ...props
}: Omit<ThemeProps, 'scheme' | 'recipe'> & {
  palette?: PaletteName;
  mode?: 'light' | 'dark' | 'system';
  motion?: 'none' | 'subtle' | 'normal';
  config?: ThemeConfig;
}) {
  const [dark, set] = useState(false);
  useEffect(() => {
    if (mode !== 'system' || !window.matchMedia) return;
    const query = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => set(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [mode]);
  const night = palette === 'dark' || (mode === 'system' ? dark : mode === 'dark');
  const brand = config?.brand ?? (palette === 'contrast' && night ? '#ffffff' : presets[palette]);
  const tokens = themeStyle(
    config ?? {
      brand,
      radius: 4,
      shadow: props.wildness === 'wild' ? 1 : 3,
      font: palette === 'mono' ? 'mono' : 'system',
    },
  );
  const bg = config?.canvas ?? (night ? '#151513' : '#f3efe6');
  return (
    <Theme
      {...props}
      scheme={night ? 'dark' : 'light'}
      data-rw-motion={motion}
      data-rw-palette={palette}
      style={{
        ...tokens,
        '--rw-focus': contrastRatio(brand, bg) >= 4.5 ? brand : night ? '#ffffff' : '#111111',
        '--rw-brand-soft': 'color-mix(in srgb, ' + brand + ' 12%,var(--rw-paper))',
        '--rw-brand-pressed': 'color-mix(in srgb, ' + brand + ' 84%,var(--rw-ink))',
        ...style,
      }}
    />
  );
}
const glyphs = {
  copy: 'M9 9h11v11H9zM15 6V3H3v12h3',
  edit: 'M4 16 16 4l4 4L8 20H4zM14 6l4 4',
  save: 'M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6',
  folder: 'M3 6h7l2 3h9v11H3z',
  file: 'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h4',
  grid: 'M3 3h18v18H3zM3 10h18M10 3v18',
  stop: 'M5 5h14v14H5z',
  play: 'M7 4l13 8-13 8z',
  pause: 'M8 5v14M16 5v14',
  undo: 'M4 10h10a6 6 0 0 1 0 12M4 10l5-5M4 10l5 5',
  redo: 'M20 10H10a6 6 0 0 0 0 12M20 10l-5-5M20 10l-5 5',
  download: 'M12 3v12M6 9l6 6 6-6M3 16v5h18v-5',
  upload: 'M12 15V3M6 9l6-6 6 6M3 16v5h18v-5',
  pin: 'M7 4h10l-2 6 4 4H5l4-4zM12 14v7',
  warning: 'M12 3l10 18H2zM12 9v5M12 17v1',
  message: 'M3 4h18v14H9l-6 4zM7 9h10M7 13h6',
  expand: 'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',
  eye: 'M2 12Q12-2 22 12Q12 26 2 12ZM15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  filter: 'M3 4h18l-7 9v6l-4 2v-8z',
  trash: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
  add: 'M12 4v16M4 12h16',
  close: 'M5 5l14 14M19 5L5 19',
  check: 'M4 12l5 5L20 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  back: 'M20 12H4m7-7-7 7 7 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
  drag: 'M7 5h10M7 12h10M7 19h10',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
};
/** A decorative, current-color icon on the shared 24 unit grid. */
export function WildIcon({
  name,
  size = 18,
}: {
  name: keyof typeof glyphs;
  size?: 16 | 18 | 20 | 24;
}) {
  return (
    <svg
      width={size}
      height={size}
      aria-hidden="true"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={glyphs[name]} />
    </svg>
  );
}
/** Numeric transition follows system and local motion preferences. */
export function AnimatedNumber({
  value,
  format = String,
}: {
  value: number;
  format?: (value: number) => ReactNode;
}) {
  const [display, set] = useState(value);
  const [el, ref] = useState<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (
      !el ||
      !Number.isFinite(value) ||
      !window.matchMedia ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      el.closest('[data-rw-motion]')?.getAttribute('data-rw-motion') === 'none'
    ) {
      set(value);
      return;
    }
    const initial = display,
      begin = performance.now();
    let id = 0;
    function frame(t: number) {
      const fraction = Math.max(0, Math.min(1, (t - begin) / 260));
      set(fraction === 1 ? value : initial + (value - initial) * (1 - (1 - fraction) ** 3));
      if (fraction < 1) id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [el, value]);
  return (
    <span ref={ref} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {format(display)}
    </span>
  );
}
