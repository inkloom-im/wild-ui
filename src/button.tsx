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

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({
  type = 'button', variant = 'primary', size = 'md', disabled, loading = false,
  asChild, render, className, children, onClickCapture, ...props
}, ref) {
  const unavailable = Boolean(disabled || loading);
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
      ...(custom ? {
        'aria-disabled': unavailable || props['aria-disabled'],
        onClickCapture: (event: MouseEvent<HTMLButtonElement>) => {
          if (unavailable) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          onClickCapture?.(event);
        },
      } : { type, disabled: unavailable, onClickCapture }),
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
