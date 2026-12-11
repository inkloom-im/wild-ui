'use client';
import { createContext, forwardRef, useContext, useId, type ComponentPropsWithoutRef } from 'react';
import { Tooltip as Base } from '@base-ui/react/tooltip';
import { Button } from './button.js';
import { useOverlayContainer } from './overlay-host.js';
import { classes } from './theme.js';

type Position = Pick<ComponentPropsWithoutRef<typeof Base.Positioner>, 'side' | 'align' | 'sideOffset'>;
export type TooltipContentProps = Omit<ComponentPropsWithoutRef<typeof Base.Popup>, 'className'> & Position & {
  className?: string;
  container?: HTMLElement | null;
};

const TooltipDescription = createContext<string | undefined>(undefined);

function Root(props: ComponentPropsWithoutRef<typeof Base.Root>) {
  const descriptionId = useId();
  return <TooltipDescription.Provider value={descriptionId}><Base.Root {...props} /></TooltipDescription.Provider>;
}

const Content = forwardRef<HTMLDivElement, TooltipContentProps>(
  ({ align = 'center', side = 'top', sideOffset = 7, className, container, ...props }, ref) => {
    const host = useOverlayContainer(container);
    const descriptionId = useContext(TooltipDescription);
    if (host === null) return null;
    return <Base.Portal container={host}>
      <Base.Positioner className="rw-floating-positioner" side={side} align={align} sideOffset={sideOffset}>
        <Base.Popup {...props} id={descriptionId} role="tooltip" ref={ref} className={classes('rw-floating rw-tooltip', className)} />
      </Base.Positioner>
    </Base.Portal>;
  },
);
Content.displayName = 'Tooltip.Content';

const Trigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Base.Trigger>>(
  ({ render, 'aria-describedby': describedBy, ...props }, ref) => {
    const id = useContext(TooltipDescription);
    const description = [describedBy, id].filter(Boolean).join(' ');
    return <Base.Trigger {...props} aria-describedby={description || undefined} ref={ref}
      render={render ?? <Button variant="secondary" />} />;
  },
);
Trigger.displayName = 'Tooltip.Trigger';

export const Tooltip = { Provider: Base.Provider, Root, Trigger, Content };
