'use client';
import { useLocale } from './locale.js';
import { createContext, useContext, useRef, useState, type PointerEvent, type ComponentPropsWithoutRef, type CSSProperties } from 'react';
import { classes } from './classes.js';
export { classes };
import { OverlayHost } from './overlay-host.js';

export type Density = 'comfortable' | 'compact' | 'spacious';
const DensityContext = createContext<Density>('comfortable');
/** Pass true to distinguish spacious layouts. The default preserves the original two-value contract. */
export function useDensity(includeSpacious:true):Density;
export function useDensity():Exclude<Density,'spacious'>;
export function useDensity(includeSpacious=false) {
  const density=useContext(DensityContext);
  return density==='spacious'&&!includeSpacious?'comfortable':density;
}

export type Wildness = 'restrained' | 'standard' | 'wild';
export type ColorScheme = 'light' | 'dark';
export type ThemeRecipe = 'product';
export type GraffitiSpray = 'taxi' | 'subway' | 'cyan' | 'lime';
export type WildThemeStyle = CSSProperties & Partial<Record<`--rw-${string}`, string | number>>;
export interface ThemeProps extends Omit<ComponentPropsWithoutRef<'div'>, 'style'> {
  density?: Density;
  scheme?: ColorScheme;
  wildness?: Wildness;
  /** Opt in to quiet work surfaces and high-emphasis primary actions. */
  recipe?: ThemeRecipe;
  /** Opt in to the Wild × American Street Graffiti surface system. */
  graffiti?: boolean;
  /** Graffiti spray accent palette when `graffiti` is enabled. */
  spray?: GraffitiSpray;
  style?: WildThemeStyle;
}

export function Theme({ scheme = 'light', recipe, graffiti, spray, wildness = recipe === 'product' ? 'wild' : 'standard', density, children, ...props }: ThemeProps) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  // Touch browsers may defer :active until release. Mirror contact only: the browser
  // still owns pointer capture, scrolling, focus, and activation (including cancellation).
  const touch = useRef<{ node: Element; id: number; start: number; releasing?: boolean } | null>(null);
  function release(event: PointerEvent<HTMLDivElement>) {
    const contact = touch.current;
    if (!contact || event.pointerId !== contact.id || contact.releasing) return;
    const clear = () => {
      if (touch.current !== contact) return; // A quick second tap owns its own release.
      touch.current = null;
      contact.node.removeAttribute('data-rw-contact');
    };
    // A quick tap can start and finish before the first paint. Never delay a cancel.
    const remaining = 60 - (event.timeStamp - contact.start);
    if (event.type === 'pointerup' && remaining > 0) {
      contact.releasing = true;
      setTimeout(clear, remaining);
    } else clear();
  }
  const inherited = useDensity(true);
  const resolved = density ?? inherited;
  const locale = useLocale();
  return <div lang={locale} {...props} data-rw-density={resolved} data-rw-theme={scheme} data-rw-wildness={wildness} data-rw-recipe={recipe} data-rw-graffiti={graffiti ? 'on' : undefined} data-rw-spray={spray}
    onPointerDownCapture={event => {
      props.onPointerDownCapture?.(event);
      if (wildness !== 'wild' || !event.isPrimary || event.pointerType !== 'touch' || event.defaultPrevented) return;
      if (!(event.target instanceof Element)) return;
      const node = event.target.closest('.rw-button,.rw-pressable,.rw-switch,.rw-segment,.rw-slider,.rw-card-rendered:is(a,button)' +
        (recipe === 'product' ? ',.rw-nav-key,.rw-sidebar-links a,.rw-navigation-links a,.rw-menu-item,.rw-calendar-day,.rw-choice,.rw-radio-option,input.rw-check-box,.rw-themed-select-trigger,.rw-combobox-trigger,.rw-cell-pencil,.rw-data-table [data-clickable],summary.rw-disclosure,.rw-upload summary,.rw-trace summary' : ''));
      if (!node || node.closest('[data-rw-theme]') !== event.currentTarget ||
          node.matches(':disabled,[aria-disabled=true],[data-disabled]') || node.querySelector(':scope > input:disabled')) return;
      touch.current?.node.removeAttribute('data-rw-contact');
      touch.current = { node, id: event.pointerId, start: event.timeStamp };
      node.setAttribute('data-rw-contact', '');
    }}
    onPointerUpCapture={event => { release(event); props.onPointerUpCapture?.(event); }}
    onPointerCancelCapture={event => { release(event); props.onPointerCancelCapture?.(event); }}
    onLostPointerCaptureCapture={event => { release(event); props.onLostPointerCaptureCapture?.(event); }}
  >
    <DensityContext.Provider value={resolved}>
      <OverlayHost.Provider value={host}>{children}</OverlayHost.Provider>
    </DensityContext.Provider>
    <div ref={setHost} data-rw-overlays="" />
  </div>;
}
