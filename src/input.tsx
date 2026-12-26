'use client';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { classes } from './theme.js';

export type InputProps = ComponentPropsWithoutRef<'input'> & { invalid?: boolean };
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({
  invalid, className, 'aria-invalid': ariaInvalid, ...props
}, ref) {
  return <input {...props} ref={ref} aria-invalid={invalid ?? ariaInvalid} className={classes('rw-input', className)} />;
});
