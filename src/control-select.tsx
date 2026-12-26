'use client';
import type { RefObject } from 'react';
import type { SelectRoot as BaseSelectRoot } from '@base-ui/react/select';
import { SelectContent, SelectItem, SelectItemText, SelectRoot, SelectTrigger, SelectValue } from './compound-select.js';
import type { ThemedSelectOption } from './themed-select.js';

type ControlSelectProps = {
  options: readonly (ThemedSelectOption | string)[];
  label?: string;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string, details: BaseSelectRoot.ChangeEventDetails) => void;
  defaultOpen?: boolean;
  autoFocus?: boolean;
  /** Return to a stable owner if selecting or dismissing this control unmounts its trigger. */
  restoreFocusRef?: RefObject<HTMLElement | null>;
  onOpenChange?: (open: boolean, details: BaseSelectRoot.OpenChangeEventDetails) => void;
  placeholder?: string;
  className?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
};

// Internal choice for composite UI. Keep the public DOM Select's form/event API intact.
export function ControlSelect({
  options, label, id, name, required, disabled, value, defaultValue, onValueChange, defaultOpen, autoFocus, onOpenChange, restoreFocusRef,
  placeholder, className, 'aria-describedby': description, 'aria-invalid': invalid,
}: ControlSelectProps) {
  const items = options.map(option => typeof option === 'string' ? { value: option, label: option } : option);
  return <SelectRoot name={name} required={required} disabled={disabled} modal={false} items={items}
    value={value} defaultValue={defaultValue} defaultOpen={defaultOpen} onOpenChange={(open, details) => {
      const target = restoreFocusRef?.current;
      onOpenChange?.(open, details);
      if (target && !open && !details.isCanceled && details.reason !== 'outside-press' && details.reason !== 'focus-out') {
        requestAnimationFrame(() => target.focus({ preventScroll: true }));
      }
    }}
    onValueChange={(next, details) => onValueChange?.(next ?? '', details)}>
    <SelectTrigger autoFocus={autoFocus} id={id} className={className} aria-label={label} aria-describedby={description}
      aria-invalid={invalid} aria-required={required || undefined}>
      <SelectValue placeholder={placeholder} className="rw-themed-select-value" />
    </SelectTrigger>
    <SelectContent>
      {items.map(option => <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
        <SelectItemText>{option.label}</SelectItemText>
      </SelectItem>)}
    </SelectContent>
  </SelectRoot>;
}
