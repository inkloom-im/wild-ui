'use client';
import { forwardRef, useId } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { classes } from './theme.js';

type FieldHelp = { label: string; description?: string; error?: string };
export type TextFieldProps = FieldHelp & Omit<ComponentPropsWithoutRef<'input'>, 'size' | 'children'>;
export type TextAreaProps = FieldHelp & ComponentPropsWithoutRef<'textarea'>;

function describedBy(id: string, description?: string, error?: string, extra?: string) {
  return [extra, description && id + '-help', error && id + '-error'].filter(Boolean).join(' ') || undefined;
}

function Field({ id, label, description, error, children }: FieldHelp & { id: string; children: ReactNode }) {
  return <div className="rw-field">
    <label className="rw-label" htmlFor={id}>{label}</label>
    {children}
    {description && <span className="rw-help" id={id + '-help'}>{description}</span>}
    {error && <span className="rw-error" id={id + '-error'}>{error}</span>}
  </div>;
}

/** @deprecated Use Field + Input instead. Scheduled for removal in 3.0. */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField({
  label, description, error, id: providedId, className, 'aria-describedby': extra, 'aria-invalid': invalid, ...props
}, ref) {
  const fallbackId = useId();
  const id = providedId ?? fallbackId;
  return <Field {...{ id, label, description, error }}>
    <input {...props} ref={ref} id={id} className={classes('rw-input', className)}
      aria-invalid={error ? true : invalid} aria-describedby={describedBy(id, description, error, extra)} />
  </Field>;
});

/** @deprecated Use Field + Textarea instead (avoids TextArea vs Textarea casing collision). Scheduled for removal in 3.0. */
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea({
  label, description, error, id: providedId, className, 'aria-describedby': extra, 'aria-invalid': invalid, rows = 4, ...props
}, ref) {
  const fallbackId = useId();
  const id = providedId ?? fallbackId;
  return <Field {...{ id, label, description, error }}>
    <textarea {...props} ref={ref} id={id} rows={rows} className={classes('rw-input rw-textarea', className)}
      aria-invalid={error ? true : invalid} aria-describedby={describedBy(id, description, error, extra)} />
  </Field>;
});

export type SelectProps = FieldHelp & Omit<ComponentPropsWithoutRef<'select'>, 'size' | 'multiple'>;

/** @deprecated Use ThemedSelect (or NativeSelect for native select options). Scheduled for removal in 3.0. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({
  label, description, error, id: providedId, className, children,
  'aria-describedby': extra, 'aria-invalid': invalid, ...props
}, ref) {
  const fallbackId = useId();
  const id = providedId ?? fallbackId;
  return <Field {...{ id, label, description, error }}>
    <div className="rw-select-shell">
      <select {...props} ref={ref} id={id} className={classes('rw-input rw-select', className)}
        aria-invalid={error ? true : invalid} aria-describedby={describedBy(id, description, error, extra)}>
        {children}
      </select>
      <span className="rw-select-arrow" aria-hidden="true"><span className="rw-combobox-chevron"/></span>
    </div>
  </Field>;
});

export type SliderProps = Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'children' | 'size'> & {
  label: string;
  description?: string;
};

export const Slider = forwardRef<HTMLInputElement, SliderProps>(function Slider({
  label, description, id: providedId, className, 'aria-describedby': extra, ...props
}, ref) {
  const fallbackId = useId();
  const id = providedId ?? fallbackId;
  return <Field {...{ id, label, description }}>
    <input {...props} ref={ref} id={id} type="range" className={classes('rw-slider', className)}
      aria-describedby={describedBy(id, description, undefined, extra)} />
  </Field>;
});
