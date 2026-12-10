'use client';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { Menu as Base } from '@base-ui/react/menu';
import { Button } from './button.js';
import { classes } from './theme.js';
import { useOverlayContainer } from './overlay-host.js';

type Position = Pick<ComponentPropsWithoutRef<typeof Base.Positioner>, 'side' | 'align' | 'sideOffset'>;
export type DropdownMenuContentProps = Omit<ComponentPropsWithoutRef<typeof Base.Popup>, 'className'> & Position & {
  className?: string;
  container?: HTMLElement | null;
};

const Content = forwardRef<HTMLDivElement, DropdownMenuContentProps>(
  ({ className, container, side, align = 'start', sideOffset = 6, children, ...props }, ref) => {
    const host = useOverlayContainer(container);
    if (host === null) return null;
    return <Base.Portal container={host}>
      <Base.Positioner className="rw-menu-positioner" side={side} align={align} sideOffset={sideOffset}>
        <Base.Popup {...props} ref={ref} className={classes('rw-menu', className)}>{children}</Base.Popup>
      </Base.Positioner>
    </Base.Portal>;
  }
);
Content.displayName = 'DropdownMenu.Content';

export type DropdownMenuItemProps = Omit<ComponentPropsWithoutRef<typeof Base.Item>, 'className'> & {
  className?: string;
  variant?: 'default' | 'danger';
};

const Item = forwardRef<HTMLDivElement, DropdownMenuItemProps>(
  ({ variant = 'default', className, ...props }, ref) =>
    <Base.Item {...props} ref={ref} className={classes('rw-menu-item', className)} data-variant={variant} />
);
Item.displayName = 'DropdownMenu.Item';

const Trigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Base.Trigger>>(
  ({ render, ...props }, ref) => <Base.Trigger {...props} ref={ref} render={render ?? <Button variant="secondary" />} />
);
Trigger.displayName = 'DropdownMenu.Trigger';


export const DropdownMenu = { Root: Base.Root, Trigger, Content, Item, Separator: Base.Separator };
