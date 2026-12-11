'use client';

import { useId, type ReactNode } from 'react';
export interface RadioOption { value: string; label: string; description?: ReactNode; disabled?: boolean }
export interface RadioGroupProps {
  label: string;
  name: string;
  options: readonly RadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  error?: string;
}
export function RadioGroup({ label, name, options, value, defaultValue, onValueChange, required, disabled, error }: RadioGroupProps) {
  const id = useId();
  return <fieldset className="rw-radio-group" disabled={disabled} aria-describedby={error ? id : undefined}>
    <legend>{label}</legend>
    {options.map((option, index) => {
      const descriptionId = id + '-' + index;
      return <label key={option.value} className="rw-radio-option">
        <input className="rw-sr-only" type="radio" name={name} value={option.value} required={required}
          disabled={option.disabled} checked={value === undefined ? undefined : value === option.value}
          defaultChecked={value === undefined ? defaultValue === option.value : undefined}
          aria-label={option.label} aria-invalid={error ? true : undefined}
          aria-describedby={[option.description ? descriptionId : null, error ? id : null].filter(Boolean).join(' ') || undefined}
          onChange={event => { if (event.currentTarget.checked) onValueChange?.(option.value); }} />
        <span className="rw-radio-mark" aria-hidden="true" />
        <span><strong>{option.label}</strong>{option.description && <small id={descriptionId}>{option.description}</small>}</span>
      </label>;
    })}
    {error && <p role="alert" className="rw-error" id={id}>{error}</p>}
  </fieldset>;
}
