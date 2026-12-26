import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { classes } from './classes.js';

export interface SeparatorProps extends Omit<ComponentPropsWithoutRef<'div'>,'children'|'role'|'aria-orientation'> {
  orientation?: 'horizontal'|'vertical';
  decorative?: boolean;
}
export const Separator=forwardRef<HTMLDivElement,SeparatorProps>(function Separator({
  orientation='horizontal',decorative=false,className,...props
},ref){
  return <div {...props} ref={ref} className={classes('rw-separator',className)} data-orientation={orientation}
    role={decorative?'none':'separator'} aria-hidden={decorative||undefined}
    aria-orientation={!decorative && orientation==='vertical'?'vertical':undefined} />;
});

export type KbdProps=ComponentPropsWithoutRef<'kbd'>;
export const Kbd=forwardRef<HTMLElement,KbdProps>(function Kbd({className,...props},ref){
  return <kbd {...props} ref={ref} className={classes('rw-kbd',className)}/>;
});
