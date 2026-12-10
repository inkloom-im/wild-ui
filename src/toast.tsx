'use client';
import { type ComponentPropsWithoutRef } from 'react';
import { Toast as Base } from '@base-ui/react/toast';
import { useOverlayContainer } from './overlay-host.js';
import { classes } from './theme.js';

export type ToastViewportProps = Omit<ComponentPropsWithoutRef<typeof Base.Viewport>, 'className' | 'children'> & {
  className?: string;
  container?: HTMLElement | null;
  closeLabel?: string;
};

function Viewport({ className, container, closeLabel = 'Dismiss notification', ...props }: ToastViewportProps) {
  const host = useOverlayContainer(container);
  const { toasts } = Base.useToastManager();
  if (host === null) return null;
  return <Base.Portal container={host}>
    <Base.Viewport {...props} className={classes('rw-toast-viewport', className)}>
      {toasts.map(toast => <Base.Root className="rw-toast" toast={toast} key={toast.id}>
        <Base.Content className="rw-toast-copy">
          <Base.Title className="rw-toast-title" />
          {toast.description && <Base.Description />}
        </Base.Content>
        <Base.Close className="rw-pressable rw-toast-close" aria-label={closeLabel}><span aria-hidden="true">×</span></Base.Close>
      </Base.Root>)}
    </Base.Viewport>
  </Base.Portal>;
}

export const Toast = { Provider: Base.Provider, Viewport };
export const useToast = Base.useToastManager;
