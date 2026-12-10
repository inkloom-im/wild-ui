'use client';
import { forwardRef, useId } from 'react';
import { Select as Base } from '@base-ui/react/select';
import { classes } from './theme.js';
import { useOverlayContainer } from './overlay-host.js';

export type ThemedSelectOption = { value: string; label: string; disabled?: boolean };
export type ThemedSelectProps = {
  label: string; options: readonly ThemedSelectOption[]; name?: string; placeholder?: string;
  value?: string | null; defaultValue?: string | null; onValueChange?: (value: string | null) => void;
  disabled?: boolean; required?: boolean; error?: string; description?: string; className?: string;
};

export const ThemedSelect = forwardRef<HTMLButtonElement, ThemedSelectProps>(function ThemedSelect({
  label, options, error, description, placeholder = '…', className, ...root
}, ref) {
  const id = useId();
  const host = useOverlayContainer();
  const describedBy = [description && id + '-description', error && id + '-error'].filter(Boolean).join(' ') || undefined;
  return <div className={classes('rw-field', className)}>
    <Base.Root<string> {...root} items={options} modal={false}>
      <label htmlFor={id} className="rw-label" id={id + '-label'}>{label}</label>
      <Base.Trigger id={id} ref={ref} className="rw-input rw-select rw-themed-select-trigger"
        aria-labelledby={id + '-label'} aria-invalid={error ? true : undefined} aria-describedby={describedBy}>
        <Base.Value placeholder={placeholder} className="rw-themed-select-value" />
        <Base.Icon className="rw-select-arrow"><span className="rw-combobox-chevron" aria-hidden="true" /></Base.Icon>
      </Base.Trigger>
      {host !== null && <Base.Portal container={host}>
        <Base.Positioner alignItemWithTrigger={false} sideOffset={4} className="rw-menu-positioner">
          <Base.Popup className="rw-menu rw-themed-select-popup">
            <Base.List>
              {options.map(option => <Base.Item key={option.value} value={option.value} disabled={option.disabled} className="rw-menu-item">
                <Base.ItemText>{option.label}</Base.ItemText>
                <Base.ItemIndicator className="rw-themed-select-indicator" aria-hidden="true">✓</Base.ItemIndicator>
              </Base.Item>)}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>}
    </Base.Root>
    {description && <span id={id + '-description'} className="rw-help">{description}</span>}
    {error && <span id={id + '-error'} className="rw-error">{error}</span>}
  </div>;
});
