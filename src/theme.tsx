'use client';
import { useState, type ComponentPropsWithoutRef, type CSSProperties } from 'react';
import { OverlayHost } from './overlay-host.js';

export type Wildness = 'restrained' | 'standard' | 'wild';
export type ColorScheme = 'light' | 'dark';
export type WildThemeStyle = CSSProperties & Partial<Record<`--rw-${string}`, string | number>>;
export interface ThemeProps extends Omit<ComponentPropsWithoutRef<'div'>, 'style'> {
  scheme?: ColorScheme;
  wildness?: Wildness;
  style?: WildThemeStyle;
}

export function Theme({ scheme = 'light', wildness = 'standard', children, ...props }: ThemeProps) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  return <div {...props} data-rw-theme={scheme} data-rw-wildness={wildness}>
    <OverlayHost.Provider value={host}>{children}</OverlayHost.Provider>
    <div ref={setHost} data-rw-overlays="" />
  </div>;
}

export const classes = (base: string, custom?: string) => custom ? base + ' ' + custom : base;
