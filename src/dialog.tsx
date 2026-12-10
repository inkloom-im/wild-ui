'use client';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { Dialog as Base } from '@base-ui/react/dialog';
import { Button } from './button.js';
import { classes } from './theme.js';
import { useOverlayContainer } from './overlay-host.js';

export type DialogContentProps = Omit<ComponentPropsWithoutRef<typeof Base.Popup>, 'className'> & {
  className?: string;
  container?: HTMLElement | null;
};

function panelContent(kind: 'dialog' | 'drawer') {
  const Content = forwardRef<HTMLDivElement, DialogContentProps>(
    ({ className, container, children, ...props }, ref) => {
      const host = useOverlayContainer(container);
      if (host === null) return null;
      return <Base.Portal container={host}>
        <Base.Backdrop className="rw-dialog-backdrop" />
        <Base.Viewport className={kind === 'drawer' ? 'rw-dialog-viewport rw-drawer-viewport' : 'rw-dialog-viewport'}>
          <Base.Popup {...props} ref={ref} className={classes(kind === 'drawer' ? 'rw-dialog rw-drawer' : 'rw-dialog', className)}>{children}</Base.Popup>
        </Base.Viewport>
      </Base.Portal>;
    }
  );
  Content.displayName = kind === 'drawer' ? 'Drawer.Content' : 'Dialog.Content';
  return Content;
}

const Content = panelContent('dialog');

const Trigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Base.Trigger>>(
  ({ render, ...props }, ref) => <Base.Trigger {...props} ref={ref} render={render ?? <Button variant="secondary" />} />
);
Trigger.displayName = 'Dialog.Trigger';

const Close = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Base.Close>>(
  ({ render, ...props }, ref) => <Base.Close {...props} ref={ref} render={render ?? <Button variant="secondary" />} />
);
Close.displayName = 'Dialog.Close';


export const Dialog = {
  Root: Base.Root,
  Trigger,
  Content,
  Title: Base.Title,
  Description: Base.Description,
  Close,
};

export type DrawerContentProps = DialogContentProps;
export const Drawer = { ...Dialog, Content: panelContent('drawer') };
