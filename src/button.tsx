'use client';
import { forwardRef } from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import { classes } from './theme.js';

export interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

function pressWithKeyboard(button: HTMLButtonElement) {
  if (!button.animate || !matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)').matches) return;
  const style = getComputedStyle(button);
  const travel = style.getPropertyValue('--rw-control-travel').trim();
  if (!travel) return;
  const scale = style.getPropertyValue('--rw-control-pressed-scale').trim() || '1';
  const pressCurve = style.getPropertyValue('--rw-control-press-curve').trim() || style.getPropertyValue('--rw-press-curve').trim() || 'ease-out';
  const returnCurve = style.getPropertyValue('--rw-control-return-curve').trim() || pressCurve;
  const down = Number.parseFloat(style.getPropertyValue('--rw-control-press-time'));
  const duration = down + Number.parseFloat(style.getPropertyValue('--rw-control-return-time'));
  if (!Number.isFinite(duration) || duration <= 0 || down < 0 || down > duration) return;
  button.getAnimations().find(animation => animation.id === 'rw-keyboard-press')?.cancel();
  const animation = button.animate([
    { offset: 0, transform: 'translateY(0)', easing: pressCurve },
    { offset: down / duration, transform: `translateY(${travel}) scale(${scale})`, boxShadow: style.getPropertyValue('--rw-control-pressed-shadow').trim(),
      easing: returnCurve },
    { offset: 1, transform: 'translateY(0)' },
  ], duration);
  animation.id = 'rw-keyboard-press';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({
  type = 'button', variant = 'primary', size = 'md', disabled, loading = false,
  className, children, onClick, ...props
}, ref) {
  return <button {...props} ref={ref} type={type} data-variant={variant} data-size={size}
    aria-busy={loading || undefined} disabled={disabled || loading} className={classes('rw-button', className)}
    onClick={event => {
      if (event.detail === 0 && props['aria-disabled'] !== true && props['aria-disabled'] !== 'true') pressWithKeyboard(event.currentTarget);
      onClick?.(event);
    }}>
    {loading && <span className="rw-busy" aria-hidden="true">↻</span>}{children}
  </button>;
});
