'use client';
import { forwardRef, useId, useState } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { classes } from './theme.js';

type ChoiceProps = Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'children' | 'role'> & { label: string };
export type CheckboxProps = ChoiceProps;
export type SwitchProps = ChoiceProps;
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ label, className, ...props }, ref) {
  return <label className={classes('rw-choice', className)}>
    <input {...props} ref={ref} type="checkbox" className="rw-sr-only rw-check" />
    <span className="rw-check-box" aria-hidden="true"><span>✓</span></span><span>{label}</span>
  </label>;
});
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch({ label, className, onChange, ...props }, ref) {
  const [interacted, setInteracted] = useState(false);
  return <label className={classes('rw-choice rw-switch', className)} data-interacted={interacted || undefined}>
    <input {...props} ref={ref} type="checkbox" role="switch" className="rw-sr-only rw-switch-input"
      onChange={event => { if (!interacted) setInteracted(true); onChange?.(event); }} />
    <span className="rw-switch-track" aria-hidden="true" /><span>{label}</span>
  </label>;
});

export interface SegmentedOption { value: string; label: string; disabled?: boolean }
export interface SegmentedProps extends Omit<ComponentPropsWithoutRef<'fieldset'>, 'onChange' | 'children'> {
  label: string;
  options: readonly SegmentedOption[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export function Segmented({ label, options, name, value, defaultValue, onValueChange, className, ...props }: SegmentedProps) {
  const groupName = useId();
  const [interacted, setInteracted] = useState(false);
  return <fieldset {...props} className={classes('rw-segmented', className)} data-interacted={interacted || undefined}>
    <legend className="rw-sr-only">{label}</legend>
    <div className="rw-segmented-track">
      {options.map(option => <label key={option.value} className="rw-segment">
        <input type="radio" name={name ?? groupName} value={option.value}
          disabled={option.disabled} className="rw-sr-only rw-segment-input"
          checked={value === undefined ? undefined : option.value === value}
          defaultChecked={value === undefined ? option.value === defaultValue : undefined}
          onChange={event => {
            if (!event.currentTarget.checked) return;
            if (!interacted) setInteracted(true);
            onValueChange?.(option.value);
          }} />
        <span>{option.label}</span>
      </label>)}
    </div>
  </fieldset>;
}
