'use client';
import { cloneElement, forwardRef, isValidElement, type ComponentPropsWithoutRef, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { classes } from './theme.js';

export interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: 'primary' | 'secondary' | 'quiet' | 'outline' | 'ghost' | 'link' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm' | 'icon-lg';
  loading?: boolean;
  asChild?: boolean;
  render?: useRender.RenderProp;
}

// A production CSS optimizer can serialize 240ms as .24s, including inside tokens.
function milliseconds(value: string) {
  return Number.parseFloat(value) * (/\ds\s*$/.test(value) ? 1000 : 1);
}

function pressWithKeyboard(button: HTMLButtonElement) {
  if (button.closest('[data-rw-motion="none"]')) return;
  if (!button.animate || !matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)').matches) return;
  const style = getComputedStyle(button);
  const travel = style.getPropertyValue('--rw-control-travel').trim();
  if (!travel) return;
  const scale = style.getPropertyValue('--rw-control-pressed-scale').trim() || '1';
  const pressCurve = style.getPropertyValue('--rw-control-press-curve').trim() || style.getPropertyValue('--rw-press-curve').trim() || 'ease-out';
  const returnCurve = style.getPropertyValue('--rw-control-return-curve').trim() || pressCurve;
  const down = milliseconds(style.getPropertyValue('--rw-control-press-time'));
  const duration = down + milliseconds(style.getPropertyValue('--rw-control-return-time'));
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
  asChild, render, className, children, onClick, onClickCapture, ...props
}, ref) {
  const unavailable = Boolean(disabled || loading);
  const blocked = unavailable || props['aria-disabled'] === true || props['aria-disabled'] === 'true';
  const child = asChild && isValidElement(children) ? children as ReactElement<{ children?: ReactNode }> : undefined;
  const custom = render ?? child;
  const content = child ? child.props.children : children;
  const busy = loading && <span className="rw-busy" aria-hidden="true">◌</span>;
  return useRender({
    defaultTagName: 'button', ref,
    render: child && !render && loading ? cloneElement(child, {}, busy, content) : custom,
    props: {
      ...props, children: child ? undefined : <>{busy}{content}</>,
      className: classes('rw-button', className), 'data-variant': variant, 'data-size': size,
      'aria-busy': loading || undefined,
      onClickCapture: (event: MouseEvent<HTMLButtonElement>) => {
        // Keep aria-disabled controls focusable without activating their action or link.
        if (blocked) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        onClickCapture?.(event);
      },
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        if (event.detail === 0 && !blocked) pressWithKeyboard(event.currentTarget);
        onClick?.(event);
      },
      ...(custom ? {
        'aria-disabled': unavailable || props['aria-disabled'],
      } : { type, disabled: unavailable }),
    },
  });
});

export type IconButtonProps = Omit<ButtonProps, 'size' | 'aria-label'> & {
  size?: 'icon-sm' | 'icon' | 'icon-lg';
  'aria-label': string;
};
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton({ size = 'icon', ...props }, ref) {
  return <Button {...props} ref={ref} size={size} />;
});
