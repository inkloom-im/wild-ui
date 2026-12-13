'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {Theme,type ThemeProps} from '../theme.js';
import {themeStyle,type ThemeConfig} from '../theme-config.js';

export const presets={
  original:'#af3422',dark:'#f08066',mono:'#444444',industrial:'#f3b522',forest:'#20644b',ocean:'#165e9a',contrast:'#000000'
};
export type PaletteName=keyof typeof presets;
function luminance(hex:string){
  if(!/^#[a-f0-9]{6}$/i.test(hex))throw Error('Expected #rrggbb');
  const [r,g,b]=hex.slice(1).match(/../g)!.map(h=>{
    const c=parseInt(h,16)/255;
    return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
  });
  return .2126*r+.7152*g+.0722*b;
}
/** Compare two opaque sRGB colors, returning the unrounded contrast ratio. */
export function contrastRatio(a:string,b:string){
  const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
/** Scoped palettes with optional system mode. A nested theme can use an independent palette. */
export function DesignProvider({palette='original',mode='system',motion='normal',config,style,...props}:Omit<ThemeProps,'scheme'>&{
  palette?:PaletteName;mode?:'light'|'dark'|'system';motion?:'none'|'subtle'|'normal';config?:ThemeConfig
}){
  const [dark,set]=useState(false);
  useEffect(()=>{
    if(mode!=='system'||!window.matchMedia)return;
    const query=matchMedia('(prefers-color-scheme: dark)');
    const sync=()=>set(query.matches);
    sync();query.addEventListener('change',sync);return()=>query.removeEventListener('change',sync);
  },[mode]);
  const night=palette==='dark'||(mode==='system'?dark:mode==='dark');
  const brand=config?.brand??(palette==='contrast'&&night?'#ffffff':presets[palette]);
  const tokens=themeStyle(config??{brand,radius:4,shadow:3,font:palette==='mono'?'mono':'system'});
  const bg=config?.canvas??(night?'#151513':'#f3efe6');
  return <Theme {...props} scheme={night?'dark':'light'} data-rw-motion={motion} data-rw-palette={palette}
    style={{...tokens,'--rw-focus':contrastRatio(brand,bg)>=4.5?brand:night?'#ffffff':'#111111',
      '--rw-brand-soft':'color-mix(in srgb, '+brand+' 12%,var(--rw-paper))',
      '--rw-brand-pressed':'color-mix(in srgb, '+brand+' 84%,var(--rw-ink))',...style}}/>;
}
const glyphs={add:'M12 4v16M4 12h16',close:'M5 5l14 14M19 5L5 19',check:'M4 12l5 5L20 6',menu:'M3 6h18M3 12h18M3 18h18',
  back:'M20 12H4m7-7-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',drag:'M7 5h10M7 12h10M7 19h10',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6'};
/** A decorative, current-color icon on the shared 24 unit grid. */
export function WildIcon({name,size=18}:{name:keyof typeof glyphs;size?:16|18|20|24}){
  return <svg width={size} height={size} aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
    fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={glyphs[name]}/></svg>;
}
/** Numeric transition follows system and local motion preferences. */
export function AnimatedNumber({value,format=String}:{value:number;format?:(value:number)=>ReactNode}){
  const [display,set]=useState(value);
  const [el,ref]=useState<HTMLSpanElement|null>(null);
  useEffect(()=>{
    if(!el||!Number.isFinite(value)||!window.matchMedia||matchMedia('(prefers-reduced-motion: reduce)').matches||
       el.closest('[data-rw-motion]')?.getAttribute('data-rw-motion')==='none'){set(value);return;}
    const initial=display,begin=performance.now();
    let id=0;
    function frame(t:number){
      const fraction=Math.max(0,Math.min(1,(t-begin)/260));
      set(fraction===1?value:initial+(value-initial)*(1-(1-fraction)**3));
      if(fraction<1)id=requestAnimationFrame(frame);
    }
    id=requestAnimationFrame(frame);return()=>cancelAnimationFrame(id);
  },[el,value]);
  return <span ref={ref} style={{fontVariantNumeric:'tabular-nums'}}>{format(display)}</span>;
}
