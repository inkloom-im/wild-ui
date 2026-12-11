'use client';
import { forwardRef, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from 'react';
import { Avatar as BaseAvatar } from '@base-ui/react/avatar';
import { ScrollArea as BaseScroll } from '@base-ui/react/scroll-area';
import { classes } from './theme.js';

export interface AvatarProps extends Omit<ComponentPropsWithoutRef<'span'>,'children'> {
  name: string;
  initials: string;
  src?: string;
  size?: 'sm'|'md'|'lg';
  decorative?: boolean;
}
export const Avatar=forwardRef<HTMLSpanElement,AvatarProps>(function Avatar({name,initials,src,size='md',decorative=false,className,...props},ref){
  return <BaseAvatar.Root {...props} ref={ref} className={classes('rw-avatar',className)} data-size={size}
    role={decorative?undefined:'img'} aria-label={decorative?undefined:name} aria-hidden={decorative||undefined}>
    {src && <BaseAvatar.Image key={src} src={src} alt="" draggable={false}/>}
    <BaseAvatar.Fallback aria-hidden="true">{initials}</BaseAvatar.Fallback>
  </BaseAvatar.Root>;
});

export interface ButtonGroupProps extends ComponentPropsWithoutRef<'div'> {
  orientation?: 'horizontal'|'vertical';
}
export const ButtonGroup=forwardRef<HTMLDivElement,ButtonGroupProps>(function ButtonGroup({orientation='horizontal',className,...props},ref){
  return <div {...props} ref={ref} role="group" data-orientation={orientation} className={classes('rw-button-group',className)}/>;
});

export interface AspectRatioProps extends ComponentPropsWithoutRef<'div'> {
  ratio?: number;
  fit?: 'cover'|'contain';
}
export const AspectRatio=forwardRef<HTMLDivElement,AspectRatioProps>(function AspectRatio({ratio=16/9,fit='cover',className,style,...props},ref){
  const safeRatio=Number.isFinite(ratio) && ratio>0 ? ratio : 16/9;
  return <div {...props} ref={ref} className={classes('rw-aspect-ratio',className)} data-fit={fit}
    style={{...style,aspectRatio:safeRatio}}/>;
});

export interface ScrollAreaProps {
  label: string;
  children: ReactNode;
  maxHeight?: CSSProperties['maxBlockSize'];
  orientation?: 'vertical'|'horizontal'|'both';
  className?: string;
}
export const ScrollArea=forwardRef<HTMLDivElement,ScrollAreaProps>(function ScrollArea({
  label,children,maxHeight='18rem',orientation='vertical',className,
},ref){
  return <BaseScroll.Root ref={ref} className={classes('rw-scroll-area',className)} data-axes={orientation}>
    <BaseScroll.Viewport aria-label={label} role="region" tabIndex={0} className="rw-scroll-area-viewport"
      style={{maxBlockSize:maxHeight,overflowX:orientation==='vertical'?'hidden':'auto',overflowY:orientation==='horizontal'?'hidden':'auto'}}>
      <BaseScroll.Content className="rw-scroll-area-content">{children}</BaseScroll.Content>
    </BaseScroll.Viewport>
    {orientation!=='horizontal' && <BaseScroll.Scrollbar orientation="vertical" className="rw-scroll-area-bar"><BaseScroll.Thumb className="rw-scroll-area-thumb"/></BaseScroll.Scrollbar>}
    {orientation!=='vertical' && <BaseScroll.Scrollbar orientation="horizontal" className="rw-scroll-area-bar"><BaseScroll.Thumb className="rw-scroll-area-thumb"/></BaseScroll.Scrollbar>}
    {orientation==='both' && <BaseScroll.Corner/>}
  </BaseScroll.Root>;
});
