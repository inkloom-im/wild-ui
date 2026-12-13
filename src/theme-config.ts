import type { WildThemeStyle } from './theme.js';

const families = { system: 'system-ui, sans-serif', serif: 'var(--rw-serif)', mono: 'var(--rw-mono)' };
const colorFields = ['secondaryAccent', 'frame', 'canvas', 'paper', 'surface'] as const;
type OptionalColor = typeof colorFields[number];
const hexColor = /^#[\da-f]{6}$/i;

export interface ThemeConfig extends Partial<Record<OptionalColor, string>> {
  brand: string;
  radius: number;
  shadow: number;
  font: keyof typeof families;
}

export function themeStyle(config: ThemeConfig): WildThemeStyle {
  const { brand, radius, shadow, font } = config;
  if (!hexColor.test(brand) || !Number.isInteger(radius) || radius < 0 || radius > 24 ||
    !Number.isInteger(shadow) || shadow < 0 || shadow > 10 || !Object.hasOwn(families, font)) throw Error('Invalid theme');
  const [r, g, b] = brand.slice(1).match(/../g)!.map(hex => {
    const x = parseInt(hex, 16) / 255;
    return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
  });
  const ink = .2126*r + .7152*g + .0722*b > .179 ? '#000' : '#fff';
  const depth = shadow ? shadow + 'px ' + shadow + 'px 0 var(--rw-frame)' : 'none';
  const style: WildThemeStyle = { '--rw-accent': brand, '--rw-action-face': brand, '--rw-on-accent': ink, '--rw-action-ink': ink,
    // Panel offsets must not replace the vertical key rim supplied by Wild.
    '--rw-radius': radius + 'px', '--rw-panel-edge': depth,
    '--rw-shadow': depth, '--rw-font': families[font] };
  for (const field of colorFields) {
    const color = config[field];
    if (color === undefined) continue;
    if (typeof color !== 'string' || !hexColor.test(color)) throw Error(field);
    style[(field === 'secondaryAccent' ? '--rw-accent-secondary' : `--rw-${field}`) as `--rw-${string}`] = color;
  }
  return style;
}

/** Flat Tokens Studio JSON. Sizes use CSS pixels. */
export function exportTokens(config: ThemeConfig) {
  themeStyle(config);
  const result: Record<'brand' | 'radius' | 'shadow' | 'font', { type: string; value: string }> &
    Partial<Record<OptionalColor, { type: 'color'; value: string }>> = {
    brand: { type: 'color', value: config.brand },
    radius: { type: 'borderRadius', value: config.radius + 'px' },
    shadow: { type: 'dimension', value: config.shadow + 'px' },
    font: { type: 'fontFamilies', value: config.font },
  };
  for (const field of colorFields) {
    if (config[field] !== undefined) result[field] = { type: 'color', value: config[field] };
  }
  return result;
}
export function importTokens(input: unknown): ThemeConfig {
  if (!input || typeof input !== 'object') throw Error('Invalid tokens');
  const read = (name: string) => {
    const token = (input as Record<string, { value?: unknown; $value?: unknown }>)[name];
    const value = token?.value ?? token?.$value;
    if (typeof value !== 'string') throw Error(name);
    return value;
  };
  const pixels = (name: string) => {
    const text = read(name);
    if (!/^\d+px$/.test(text)) throw Error(name);
    return parseInt(text, 10);
  };
  const result: ThemeConfig = { brand: read('brand'), font: read('font') as ThemeConfig['font'],
    radius: pixels('radius'), shadow: pixels('shadow') };
  for (const field of colorFields) if (Object.hasOwn(input, field)) result[field] = read(field);
  themeStyle(result);
  return result;
}
