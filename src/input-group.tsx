import type { ComponentPropsWithoutRef } from 'react';
import { classes } from './classes.js';

export type InputGroupProps = ComponentPropsWithoutRef<'div'> & { layout?: 'stacked' | 'inline' };
export function InputGroup({ children, className, layout, ...props }: InputGroupProps) {
  return <div {...props} className={classes('rw-input-group', className)} data-layout={layout}>{children}</div>;
}

export interface InputGroupAddonProps extends ComponentPropsWithoutRef<'div'> {
  placement?: 'start' | 'end';
}
export function InputGroupAddon({ placement = 'end', className, ...props }: InputGroupAddonProps) {
  return <div {...props} data-placement={placement} className={classes('rw-input-group-addon', className)} />;
}
