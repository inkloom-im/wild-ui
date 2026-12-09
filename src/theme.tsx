import type { ComponentPropsWithoutRef, CSSProperties } from 'react';

export type Wildness = 'restrained' | 'standard' | 'wild';
export type ColorScheme = 'light' | 'dark';
export type WildThemeStyle = CSSProperties & Partial<Record<`--rw-${string}`, string | number>>;
export interface ThemeProps extends Omit<ComponentPropsWithoutRef<'div'>, 'style'> {
  scheme?: ColorScheme;
  wildness?: Wildness;
  style?: WildThemeStyle;
}

export function Theme({ scheme = 'light', wildness = 'standard', ...props }: ThemeProps) {
  return <div {...props} data-rw-theme={scheme} data-rw-wildness={wildness} />;
}

export const classes = (base: string, custom?: string) => custom ? base + ' ' + custom : base;
