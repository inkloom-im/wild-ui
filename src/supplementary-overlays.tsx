'use client';
import {forwardRef,type ComponentPropsWithoutRef} from 'react';
import {ContextMenu as Context} from '@base-ui/react/context-menu';
import {PreviewCard as Preview} from '@base-ui/react/preview-card';
import {DropdownMenu} from './dropdown-menu.js';
import {classes} from './theme.js';
import {useOverlayContainer} from './overlay-host.js';

type ContextContentProps=Omit<ComponentPropsWithoutRef<typeof Context.Popup>,'className'> & {className?:string;container?:HTMLElement|null};
const ContextTrigger=forwardRef<HTMLDivElement,ComponentPropsWithoutRef<typeof Context.Trigger>>(function Trigger({render,className,onClick,onKeyDown,...props},ref){
  const open=(target:HTMLElement)=>{
    const bounds=target.getBoundingClientRect();
    target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:bounds.left+Math.min(bounds.width/2,20),clientY:bounds.bottom-2,button:2}));
  };
  return <Context.Trigger {...props} ref={ref} aria-haspopup="menu" render={render??<button type="button"/>}
    className={typeof className==='function'?state=>classes('rw-button rw-context-trigger',className(state)):classes('rw-button rw-context-trigger',className)}
    data-variant="secondary" onClick={event=>{onClick?.(event);if(!event.defaultPrevented)open(event.currentTarget);}}
    onKeyDown={event=>{onKeyDown?.(event);if(!event.defaultPrevented&&((event.shiftKey&&event.key==='F10')||event.key==='ContextMenu')){
      event.preventDefault();open(event.currentTarget);
    }}}/>;
});
const ContextContent=forwardRef<HTMLDivElement,ContextContentProps>(function Content({className,container,...props},ref){
  const host=useOverlayContainer(container);
  if(host===null)return null;
  return <Context.Portal container={host}><Context.Positioner className="rw-menu-positioner">
    <Context.Popup {...props} ref={ref} className={classes('rw-menu',className)}/>
  </Context.Positioner></Context.Portal>;
});
export const ContextMenu={Root:Context.Root,Trigger:ContextTrigger,Content:ContextContent,Item:DropdownMenu.Item,Separator:Context.Separator};

type HoverPosition=Pick<ComponentPropsWithoutRef<typeof Preview.Positioner>,'align'|'side'|'sideOffset'>;
export type HoverCardContentProps=Omit<ComponentPropsWithoutRef<typeof Preview.Popup>,'className'> & HoverPosition & {
  className?:string;container?:HTMLElement|null;
};
const HoverContent=forwardRef<HTMLDivElement,HoverCardContentProps>(function Content({className,container,side='bottom',align='start',sideOffset=8,...props},ref){
  const host=useOverlayContainer(container);
  if(host===null)return null;
  return <Preview.Portal container={host}><Preview.Positioner className="rw-floating-positioner" side={side} align={align} sideOffset={sideOffset}>
    <Preview.Popup {...props} ref={ref} className={classes('rw-floating rw-hover-card',className)}/>
  </Preview.Positioner></Preview.Portal>;
});
export const HoverCard={Root:Preview.Root,Trigger:Preview.Trigger,Content:HoverContent};
