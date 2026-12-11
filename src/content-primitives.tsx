'use client';

import {forwardRef, type ComponentPropsWithoutRef,type ReactNode} from 'react';
import {DirectionProvider} from '@base-ui/react/direction-provider';
import {classes} from './theme.js';

export interface DirectionProps extends Omit<ComponentPropsWithoutRef<'div'>,'dir'> {
  direction: 'ltr'|'rtl';
}
export const Direction=forwardRef<HTMLDivElement,DirectionProps>(function Direction({direction,children,...props},ref){
  return <DirectionProvider direction={direction}><div {...props} ref={ref} dir={direction}>{children}</div></DirectionProvider>;
});
export interface ItemProps extends Omit<ComponentPropsWithoutRef<'li'>,'title'> {
  title: ReactNode;
  description?: ReactNode;
  media?: ReactNode;
  actions?: ReactNode;
}
export const Item=forwardRef<HTMLLIElement,ItemProps>(function Item({title,description,media,actions,className,children,...props},ref){
  return <li {...props} ref={ref} className={classes('rw-item',className)}>
    {media!=null&&<div className="rw-item-media">{media}</div>}
    <div className="rw-item-body"><strong>{title}</strong>{description!=null&&<div className="rw-item-description">{description}</div>}{children}</div>
    {actions!=null&&<div className="rw-item-actions">{actions}</div>}
  </li>;
});


export interface MarkerProps extends ComponentPropsWithoutRef<'span'> {
  tone?: 'neutral'|'success'|'warning'|'danger';
}
export const Marker=forwardRef<HTMLSpanElement,MarkerProps>(function Marker({tone='neutral',children,className,...props},ref){
  return <span {...props} ref={ref} data-tone={tone} className={classes('rw-marker',className)}><span className="rw-marker-dot" aria-hidden="true"/>{children}</span>;
});

export interface TypographyProps extends ComponentPropsWithoutRef<'div'> {
  measure?: 'reading'|'full';
}
export const Typography=forwardRef<HTMLDivElement,TypographyProps>(function Typography({measure='reading',className,...props},ref){
  return <div {...props} ref={ref} data-measure={measure} className={classes('rw-typography',className)}/>;
});
