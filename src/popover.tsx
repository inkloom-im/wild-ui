'use client';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { Popover as Base } from '@base-ui/react/popover';
import { Button } from './button.js';
import { useOverlayContainer } from './overlay-host.js';
import { classes } from './theme.js';

type Position = Pick<ComponentPropsWithoutRef<typeof Base.Positioner>, 'side' | 'align' | 'sideOffset'>;
export type PopoverContentProps = Omit<ComponentPropsWithoutRef<typeof Base.Popup>, 'className'> & Position & {
  className?: string;
  container?: HTMLElement | null;
};

const Content = forwardRef<HTMLDivElement, PopoverContentProps>(
  ({ align = 'start', side = 'bottom', sideOffset = 8, className, container, ...props }, ref) => {
    const host = useOverlayContainer(container);
    if (host === null) return null;
    return <Base.Portal container={host}>
      <Base.Positioner className="rw-floating-positioner" side={side} align={align} sideOffset={sideOffset}>
        <Base.Popup {...props} ref={ref} className={classes('rw-floating rw-popover', className)} />
      </Base.Positioner>
    </Base.Portal>;
  },
);
Content.displayName = 'Popover.Content';

const Trigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Base.Trigger>>(
  ({ render, ...props }, ref) => <Base.Trigger {...props} ref={ref} render={render ?? <Button variant="secondary" />} />,
);
Trigger.displayName = 'Popover.Trigger';

const Close = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Base.Close>>(
  ({ render, ...props }, ref) => <Base.Close {...props} ref={ref} render={render ?? <Button variant="quiet" />} />,
);
Close.displayName = 'Popover.Close';

export const Popover = { Root: Base.Root, Trigger, Content, Close, Title: Base.Title, Description: Base.Description };
