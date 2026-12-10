'use client';
import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { classes } from './theme.js';

export type FieldControlProps = {
  id: string;
  required?: boolean;
  disabled?: boolean;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
};

export interface FieldProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  label: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  children: (control: FieldControlProps) => ReactNode;
}

export const Field = forwardRef<HTMLDivElement, FieldProps>(
  ({ id, label, description, error, required, disabled, children, className, ...props }, ref) => {
    const automaticId = useId();
    const controlId = id ?? automaticId;
    const descriptionId = description ? controlId + '-description' : undefined;
    const errorId = error ? controlId + '-error' : undefined;
    const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined;
    return <div {...props} ref={ref} className={classes('rw-field', className)}>
      <label className="rw-label" htmlFor={controlId}>{label}</label>
      {children({ id: controlId, required, disabled, 'aria-invalid': errorId ? true : undefined, 'aria-describedby': describedBy })}
      {descriptionId && <div className="rw-help" id={descriptionId}>{description}</div>}
      {errorId && <div className="rw-error" id={errorId}>{error}</div>}
    </div>;
  }
);
Field.displayName = 'Field';
