'use client';
import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { NumberField as Base } from '@base-ui/react/number-field';
import { classes } from './theme.js';

export type NumberInputProps = Omit<ComponentPropsWithoutRef<typeof Base.Root>, 'className' | 'children'> & {
  className?: string;
  unit?: ReactNode;
  incrementLabel: string;
  decrementLabel: string;
  inputProps?: Omit<ComponentPropsWithoutRef<typeof Base.Input>, 'id' | 'type' | 'value' | 'defaultValue' | 'name'>;
};

function Chevron({ down = false }: { down?: boolean }) {
  return <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={down ? 'M4 6.5 8 10.5 12 6.5' : 'M4 9.5 8 5.5 12 9.5'} />
  </svg>;
}

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput({
  className, unit, incrementLabel, decrementLabel, inputProps,
  'aria-label': label, 'aria-labelledby': labelledBy, 'aria-describedby': describedBy, 'aria-invalid': invalid, ...props
}, ref) {
  const unitId = useId();
  const description = [describedBy, inputProps?.["aria-describedby"], unit != null ? unitId : null].filter(Boolean).join(" ") || undefined;
  return <Base.Root {...props} className={classes('rw-number-input', className)}>
    <Base.Group className="rw-number-rail">
      <Base.Input aria-label={label} aria-labelledby={labelledBy} aria-invalid={invalid}
        {...inputProps} aria-describedby={description} ref={ref} className={state => classes('rw-input rw-number-value',
          typeof inputProps?.className === 'function' ? inputProps.className(state) : inputProps?.className)} />
      {unit != null && <span className="rw-number-unit" id={unitId}>{unit}</span>}
      <div className="rw-number-stepper">
        <Base.Increment className="rw-pressable rw-number-step" aria-label={incrementLabel}><Chevron /></Base.Increment>
        <Base.Decrement className="rw-pressable rw-number-step" aria-label={decrementLabel}><Chevron down /></Base.Decrement>
      </div>
    </Base.Group>
  </Base.Root>;
});
