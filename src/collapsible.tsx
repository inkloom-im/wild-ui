'use client';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { Collapsible as Base } from '@base-ui/react/collapsible';
import { Button } from './button.js';
import { classes } from './theme.js';
type RootProps=Omit<ComponentPropsWithoutRef<typeof Base.Root>,'className'> & {className?:string};
type TriggerProps=Omit<ComponentPropsWithoutRef<typeof Base.Trigger>,'className'> & {className?:string};
type PanelProps=Omit<ComponentPropsWithoutRef<typeof Base.Panel>,'className'> & {className?:string};
const Root=forwardRef<HTMLDivElement,RootProps>(function Root({className,...props},ref){
  return <Base.Root {...props} ref={ref} className={classes('rw-collapsible',className)}/>;
});
const Trigger=forwardRef<HTMLButtonElement,TriggerProps>(function Trigger({children,className,render,...props},ref){
  return <Base.Trigger {...props} ref={ref} className={classes('rw-collapsible-trigger',className)} render={render??<Button variant="secondary"/>}>
    {children}<span className="rw-collapsible-mark" aria-hidden="true"/>
  </Base.Trigger>;
});
const Panel=forwardRef<HTMLDivElement,PanelProps>(function Panel({className,...props},ref){
  return <Base.Panel {...props} ref={ref} className={classes('rw-collapsible-panel',className)}/>;
});
export const Collapsible={Root,Trigger,Panel};
