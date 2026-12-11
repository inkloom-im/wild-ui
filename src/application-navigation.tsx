'use client';
import {forwardRef,type ComponentPropsWithoutRef} from 'react';
import {NavigationMenu as BaseNavigation} from '@base-ui/react/navigation-menu';
import {Menubar as BaseMenubar} from '@base-ui/react/menubar';
import {DropdownMenu} from './dropdown-menu.js';
import {classes} from './theme.js';
import {useOverlayContainer} from './overlay-host.js';

const BarRoot=forwardRef<HTMLDivElement,ComponentPropsWithoutRef<typeof BaseMenubar>>(function Bar({className,...props},ref){
  return <BaseMenubar role="menubar" {...props} ref={ref}
    className={typeof className==='function'?s=>classes('rw-menubar',className(s)):classes('rw-menubar',className)}/>;
});
export const Menubar={Root:BarRoot,Menu:DropdownMenu.Root,Trigger:DropdownMenu.Trigger,Content:DropdownMenu.Content,Item:DropdownMenu.Item,Separator:DropdownMenu.Separator};

function NavigationRoot({className,...props}:ComponentPropsWithoutRef<typeof BaseNavigation.Root>){
  return <BaseNavigation.Root {...props} className={typeof className==='function'?s=>classes('rw-navigation',className(s)):classes('rw-navigation',className)}/>;
}
function NavigationList({className,...props}:ComponentPropsWithoutRef<typeof BaseNavigation.List>){
  return <BaseNavigation.List {...props} className={typeof className==='function'?s=>classes('rw-navigation-list',className(s)):classes('rw-navigation-list',className)}/>;
}
function NavigationTrigger({className,...props}:ComponentPropsWithoutRef<typeof BaseNavigation.Trigger>){
  return <BaseNavigation.Trigger {...props} className={typeof className==='function'?s=>classes('rw-button rw-navigation-trigger',className(s)):classes('rw-button rw-navigation-trigger',className)} data-variant="secondary"/>;
}
function NavigationContent({className,...props}:ComponentPropsWithoutRef<typeof BaseNavigation.Content>){
  return <BaseNavigation.Content {...props} className={typeof className==='function'?s=>classes('rw-navigation-links',className(s)):classes('rw-navigation-links',className)}/>;
}
function NavigationPopup(){
  const host=useOverlayContainer();
  if(host===null)return null;
  return <BaseNavigation.Portal container={host}>
    <BaseNavigation.Positioner sideOffset={7} className="rw-floating-positioner">
      <BaseNavigation.Popup className="rw-floating rw-navigation-popup"><BaseNavigation.Viewport/></BaseNavigation.Popup>
    </BaseNavigation.Positioner>
  </BaseNavigation.Portal>;
}
export const NavigationMenu={Root:NavigationRoot,List:NavigationList,Item:BaseNavigation.Item,Trigger:NavigationTrigger,
  Content:NavigationContent,Link:BaseNavigation.Link,Popup:NavigationPopup};
