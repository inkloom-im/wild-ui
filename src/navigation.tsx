'use client';

import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { classes } from './theme.js';

export interface NavigationItem {
  value: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}
export interface TabsProps {
  label: string;
  items: readonly NavigationItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: 'horizontal' | 'vertical';
}
export type CompoundTabsProps = ComponentPropsWithoutRef<typeof BaseTabs.Root> & { items?: never };
export const Tabs = forwardRef<HTMLDivElement, TabsProps | CompoundTabsProps>(function Tabs(props, ref) {
  if (props.items) {
    const { items, label, value, defaultValue, onValueChange, orientation = 'horizontal' } = props;
    return <BaseTabs.Root ref={ref} className="rw-tabs" orientation={orientation} value={value}
      defaultValue={defaultValue ?? items.find(item => !item.disabled)?.value ?? null}
      onValueChange={next => { if (typeof next === 'string') onValueChange?.(next); }}>
      <TabsList aria-label={label}>
        {items.map(item => <TabsTrigger key={item.value} value={item.value} disabled={item.disabled}>{item.label}</TabsTrigger>)}
      </TabsList>
      {items.map(item => <TabsContent key={item.value} value={item.value} keepMounted>{item.content}</TabsContent>)}
    </BaseTabs.Root>;
  }
  const { className, ...rest } = props;
  return <BaseTabs.Root {...rest} ref={ref} className={state => classes('rw-tabs', typeof className === 'function' ? className(state) : className)} />;
});

export const TabsList = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof BaseTabs.List>>(function TabsList({ className, ...props }, ref) {
  return <BaseTabs.List {...props} ref={ref} className={state => classes('rw-tabs-list', typeof className === 'function' ? className(state) : className)} />;
});
export const TabsTrigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof BaseTabs.Tab>>(function TabsTrigger({ className, ...props }, ref) {
  return <BaseTabs.Tab {...props} ref={ref} className={state => classes('rw-button rw-tab', typeof className === 'function' ? className(state) : className)} />;
});
export const TabsContent = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof BaseTabs.Panel>>(function TabsContent({ className, ...props }, ref) {
  return <BaseTabs.Panel {...props} ref={ref} className={state => classes('rw-tab-panel', typeof className === 'function' ? className(state) : className)} />;
});

export interface AccordionProps {
  items: readonly NavigationItem[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  multiple?: boolean;
}
export function Accordion({items, value, defaultValue, multiple, onValueChange}: AccordionProps) {
  return <BaseAccordion.Root className="rw-accordion" value={value && [...value]} defaultValue={defaultValue && [...defaultValue]} multiple={multiple} onValueChange={onValueChange}>
    {items.map(item => <BaseAccordion.Item key={item.value} value={item.value} disabled={item.disabled}>
      <BaseAccordion.Header className="rw-accordion-heading"><BaseAccordion.Trigger className="rw-button rw-accordion-trigger" data-variant="secondary">
        {item.label}<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className="rw-accordion-sign" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 8h8" strokeLinecap="round" /><path className="rw-accordion-sign-stem" d="M8 4v8" strokeLinecap="round" /></svg>
      </BaseAccordion.Trigger></BaseAccordion.Header>
      <BaseAccordion.Panel className="rw-accordion-panel" keepMounted><div className="rw-accordion-copy">{item.content}</div></BaseAccordion.Panel>
    </BaseAccordion.Item>)}
  </BaseAccordion.Root>;
}
