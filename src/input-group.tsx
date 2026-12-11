import type { ComponentPropsWithoutRef } from 'react';
import { classes } from './theme.js';

export function InputGroup({ children, className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div {...props} className={classes('rw-input-group', className)}>{children}</div>;
}

export interface InputGroupAddonProps extends ComponentPropsWithoutRef<'div'> {
  placement?: 'start' | 'end';
}
export function InputGroupAddon({ placement = 'end', className, ...props }: InputGroupAddonProps) {
  return <div {...props} data-placement={placement} className={classes('rw-input-group-addon', className)} />;
}
