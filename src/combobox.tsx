'use client';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { Combobox as Base } from '@base-ui/react/combobox';
import { classes } from './theme.js';
import { useOverlayContainer } from './overlay-host.js';

type ClassProps<T> = Omit<T, 'className'> & { className?: string };
export type ComboboxContentProps = ClassProps<ComponentPropsWithoutRef<typeof Base.Popup>> & {
  container?: HTMLElement | null;
};

const Input = forwardRef<HTMLInputElement, ClassProps<ComponentPropsWithoutRef<typeof Base.Input>>>(
  ({ className, ...props }, ref) => <Base.Input {...props} ref={ref} className={classes('rw-input', className)} />
);
Input.displayName = 'Combobox.Input';

const Content = forwardRef<HTMLDivElement, ComboboxContentProps>(
  ({ container, className, ...props }, ref) => {
    const host = useOverlayContainer(container);
    if (host === null) return null;
    return <Base.Portal container={host}>
      <Base.Positioner className="rw-menu-positioner rw-combobox-positioner" sideOffset={6}>
        <Base.Popup {...props} ref={ref} className={classes('rw-menu rw-combobox', className)} />
      </Base.Positioner>
    </Base.Portal>;
  }
);
Content.displayName = 'Combobox.Content';

const Item = forwardRef<HTMLDivElement, ClassProps<ComponentPropsWithoutRef<typeof Base.Item>>>(
  ({ className, ...props }, ref) => <Base.Item {...props} ref={ref} className={classes('rw-menu-item', className)} />
);
Item.displayName = 'Combobox.Item';

const Chips = forwardRef<HTMLDivElement, ClassProps<ComponentPropsWithoutRef<typeof Base.Chips>>>(
  ({ className, ...props }, ref) => <Base.Chips {...props} ref={ref} className={classes('rw-combobox-chips', className)} />
);
Chips.displayName = 'Combobox.Chips';

const Chip = forwardRef<HTMLDivElement, ClassProps<ComponentPropsWithoutRef<typeof Base.Chip>>>(
  ({ className, ...props }, ref) => <Base.Chip {...props} ref={ref} className={classes('rw-combobox-chip', className)} />
);
Chip.displayName = 'Combobox.Chip';

const ChipRemove = forwardRef<HTMLButtonElement, ClassProps<ComponentPropsWithoutRef<typeof Base.ChipRemove>>>(
  ({ className, ...props }, ref) => <Base.ChipRemove {...props} ref={ref} className={classes('rw-combobox-chip-remove', className)} />
);
ChipRemove.displayName = 'Combobox.ChipRemove';

const InputGroup = forwardRef<HTMLDivElement, ClassProps<ComponentPropsWithoutRef<typeof Base.InputGroup>>>(
  ({ className, ...props }, ref) => <Base.InputGroup {...props} ref={ref} className={classes('rw-combobox-group', className)} />
);
InputGroup.displayName = 'Combobox.InputGroup';

const Trigger = forwardRef<HTMLButtonElement, ClassProps<ComponentPropsWithoutRef<typeof Base.Trigger>>>(
  ({ className, children, ...props }, ref) => <Base.Trigger type="button" {...props} ref={ref}
    className={classes('rw-combobox-trigger', className)}>{children ?? <span aria-hidden="true" className="rw-combobox-chevron" />}</Base.Trigger>
);
Trigger.displayName = 'Combobox.Trigger';

export const Combobox = { Root: Base.Root, InputGroup, Trigger, Input, Content, List: Base.List, Item, Empty: Base.Empty, Chips, Chip, ChipRemove };
