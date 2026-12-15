import type { ColorScheme, Wildness } from '../src';

const themeKey = 'wild-docs:theme';
const levelKey = 'wild-docs:level';
function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* Private browsing. */ }
}
export function readSiteTheme(): ColorScheme {
  return read(themeKey) === 'dark' ? 'dark' : 'light';
}
export function saveSiteTheme(scheme: ColorScheme) {
  save(themeKey, scheme);
}
export function readSiteWildness(): Wildness {
  const value = read(levelKey);
  return value === 'restrained' || value === 'standard' ? value : 'wild';
}
export function saveSiteWildness(value: Wildness) {
  save(levelKey, value);
}
