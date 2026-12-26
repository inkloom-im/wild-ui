import { themeStyle, type ThemeConfig } from '../theme-config.js';
import type { Density, Wildness, WildThemeStyle } from '../theme.js';
import type { Locale } from '../locale.js';

export interface SystemConfig {
  locale: Locale;
  density: Density;
  wildness: Wildness;
  mode: 'light' | 'dark' | 'system';
  light: ThemeConfig;
  dark: ThemeConfig;
  motion: 'normal' | 'none' | 'subtle';
}
export function createSystem(options: Partial<SystemConfig> = {}): SystemConfig {
  const base: ThemeConfig = {
    font: 'system',
    brand: '#af3422',
    radius: 4,
    shadow: options.wildness === 'wild' ? 1 : 3,
  };
  const config: SystemConfig = {
    locale: 'zh-CN',
    density: 'comfortable',
    wildness: 'standard',
    mode: 'system',
    motion: 'normal',
    light: { ...base },
    dark: { ...base, brand: '#ff9179' },
    ...options,
  };
  if (
    !['zh-CN', 'en-US'].includes(config.locale) ||
    !['compact', 'comfortable', 'spacious'].includes(config.density) ||
    !['restrained', 'standard', 'wild'].includes(config.wildness) ||
    !['light', 'dark', 'system'].includes(config.mode) ||
    !['normal', 'none', 'subtle'].includes(config.motion)
  )
    throw Error('Invalid system options');
  themeStyle(config.light);
  themeStyle(config.dark);
  return { ...config, light: { ...config.light }, dark: { ...config.dark } };
}

/** A single theme source for component, surface and typography roles. Legacy variables remain usable. */
export function systemTokens(config: SystemConfig, mode: 'light' | 'dark'): WildThemeStyle {
  const face = themeStyle(config[mode]);
  return {
    ...face,
    '--rw-color-surface': 'var(--rw-paper)',
    '--rw-color-text': 'var(--rw-ink)',
    '--rw-color-action': 'var(--rw-action-face)',
    '--rw-color-on-action': 'var(--rw-action-ink)',
    '--rw-color-border': 'var(--rw-frame)',
    '--rw-color-critical': 'var(--rw-danger)',
    '--rw-space-section': { compact: '.75rem', comfortable: '1rem', spacious: '1.5rem' }[
      config.density
    ],
    '--rw-space-field': 'var(--rw-stack-gap)',
    '--rw-shape-panel': 'var(--rw-radius)',
    '--rw-elevation-panel': 'var(--rw-panel-edge)',
  };
}
