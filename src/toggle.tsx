'use client';
import { forwardRef } from 'react';
import { Toggle as Base } from '@base-ui/react/toggle';
import { ToggleGroup as Group } from '@base-ui/react/toggle-group';
import { Button } from './button.js';
import { classes } from './theme.js';

export type ToggleProps=Omit<Base.Props,'className'> & {className?: string};
export const Toggle=forwardRef<HTMLButtonElement,ToggleProps>(function Toggle({className,render,...props},ref){
  return <Base {...props} ref={ref} render={render??<Button size="sm" variant="secondary"/>}
    className={classes('rw-toggle',className)} />;
});
export type ToggleGroupProps=Omit<Group.Props,'className'> & {className?:string};
export const ToggleGroup=forwardRef<HTMLDivElement,ToggleGroupProps>(function ToggleGroup({className,...props},ref){
  return <Group {...props} ref={ref} className={classes('rw-toggle-group',className)} />;
});
