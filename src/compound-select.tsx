'use client';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { Select as Base } from '@base-ui/react/select';
import { classes } from './theme.js';
import { useOverlayContainer } from './overlay-host.js';

export const SelectTrigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof Base.Trigger>>(function SelectTrigger({
  className, children, ...props
}, ref) {
  return <Base.Trigger {...props} ref={ref} className={state => classes('rw-input rw-select rw-themed-select-trigger',
    typeof className === 'function' ? className(state) : className)}>
    {children}
    <Base.Icon className="rw-select-arrow"><span className="rw-combobox-chevron" aria-hidden="true" /></Base.Icon>
  </Base.Trigger>;
});

export const SelectValue = Base.Value;
export const SelectGroup = Base.Group;
export const SelectLabel = Base.GroupLabel;
export const SelectSeparator = Base.Separator;
export const SelectItemText = Base.ItemText;

export type SelectContentProps = ComponentPropsWithoutRef<typeof Base.Popup> & {
  container?: HTMLElement | null;
  positioner?: Omit<ComponentPropsWithoutRef<typeof Base.Positioner>, 'children'>;
};
export const SelectContent = forwardRef<HTMLDivElement, SelectContentProps>(function SelectContent({
  container, positioner, className, children, ...props
}, ref) {
  const host = useOverlayContainer(container);
  if (host === null) return null;
  return <Base.Portal container={host}>
    <Base.Positioner alignItemWithTrigger={false} sideOffset={4} {...positioner}
      className={state => classes('rw-menu-positioner', typeof positioner?.className === 'function' ? positioner.className(state) : positioner?.className)}>
      <Base.Popup {...props} ref={ref} className={state => classes('rw-menu rw-themed-select-popup',
        typeof className === 'function' ? className(state) : className)}>
        <Base.List>{children}</Base.List>
      </Base.Popup>
    </Base.Positioner>
  </Base.Portal>;
});
export const SelectItem = forwardRef<HTMLElement, ComponentPropsWithoutRef<typeof Base.Item>>(function SelectItem({
  children, className, ...props
}, ref) {
  return <Base.Item {...props} ref={ref} className={state => classes('rw-menu-item rw-select-option',
    typeof className === 'function' ? className(state) : className)}>
    {children}
    <Base.ItemIndicator className="rw-themed-select-indicator" aria-hidden="true">✓</Base.ItemIndicator>
  </Base.Item>;
});

export const SelectRoot = Base.Root;
