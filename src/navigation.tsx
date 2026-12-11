'use client';

import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { Accordion as BaseAccordion } from '@base-ui/react/accordion';
import type { ReactNode } from 'react';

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
export function Tabs({label, items, value, defaultValue, onValueChange, orientation = 'horizontal'}: TabsProps) {
  return <BaseTabs.Root className="rw-tabs" orientation={orientation} value={value}
    defaultValue={defaultValue ?? items.find(item => !item.disabled)?.value ?? null}
    onValueChange={next => { if (typeof next === 'string') onValueChange?.(next); }}>
    <BaseTabs.List className="rw-tabs-list" aria-label={label}>
      {items.map(item => <BaseTabs.Tab key={item.value} className="rw-button rw-tab" value={item.value} disabled={item.disabled}>{item.label}</BaseTabs.Tab>)}
    </BaseTabs.List>
    {items.map(item => <BaseTabs.Panel key={item.value} className="rw-tab-panel" value={item.value} keepMounted>{item.content}</BaseTabs.Panel>)}
  </BaseTabs.Root>;
}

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
