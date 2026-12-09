import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { classes } from './theme.js';

export interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({
  type = 'button', variant = 'primary', size = 'md', disabled, loading = false,
  className, children, ...props
}, ref) {
  return <button {...props} ref={ref} type={type} data-variant={variant} data-size={size}
    aria-busy={loading || undefined} disabled={disabled || loading} className={classes('rw-button', className)}>
    {loading && <span className="rw-busy" aria-hidden="true">↻</span>}{children}
  </button>;
});
