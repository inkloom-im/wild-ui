import { useSyncExternalStore } from 'react';
import type { ColorScheme, Wildness } from '../src';

export type SiteSpray = 'taxi' | 'subway' | 'cyan' | 'lime';

const themeKey = 'wild-docs:theme';
const levelKey = 'wild-docs:level';
const graffitiKey = 'wild-docs:graffiti';
const sprayKey = 'wild-docs:spray';
function read(key: string) {
  if (appearance.has(key)) return appearance.get(key);
  try { return localStorage.getItem(key); } catch { return null; }
}
const appearance = new Map<string, string>();
const listeners = new Set<() => void>();
function save(key: string, value: string) {
  // In-memory fallback keeps the site usable when storage is disabled.
  appearance.set(key, value);
  try { localStorage.setItem(key, value); } catch { /* Private browsing. */ }
  listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const fromTab = (event: StorageEvent) => {
    if (
      event.key === themeKey ||
      event.key === levelKey ||
      event.key === graffitiKey ||
      event.key === sprayKey ||
      event.key === null
    ) {
      appearance.clear();
      listener();
    }
  };
  window.addEventListener('storage', fromTab);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', fromTab);
  };
}
export function readSiteTheme(): ColorScheme {
  return read(themeKey) === 'dark' ? 'dark' : 'light';
}
export function saveSiteTheme(scheme: ColorScheme) {
  save(themeKey, scheme);
}
export function readSiteWildness(): Wildness {
  const value = read(levelKey);
  return value === 'restrained' || value === 'wild' ? value : 'standard';
}
export function saveSiteWildness(value: Wildness) {
  save(levelKey, value);
}
export function readSiteGraffiti(): boolean {
  return read(graffitiKey) !== 'off';
}
export function saveSiteGraffiti(on: boolean) {
  save(graffitiKey, on ? 'on' : 'off');
}
export function readSiteSpray(): SiteSpray {
  const value = read(sprayKey);
  return value === 'subway' || value === 'cyan' || value === 'lime' ? value : 'taxi';
}
export function saveSiteSpray(spray: SiteSpray) {
  save(sprayKey, spray);
}

export function useSiteTheme() {
  return useSyncExternalStore(subscribe, readSiteTheme, () => 'light' as const);
}
export function useSiteWildness() {
  return useSyncExternalStore(subscribe, readSiteWildness, () => 'standard' as const);
}
export function useSiteGraffiti() {
  return useSyncExternalStore(subscribe, readSiteGraffiti, () => true);
}
export function useSiteSpray() {
  return useSyncExternalStore(subscribe, readSiteSpray, () => 'taxi' as const);
}
