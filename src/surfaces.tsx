import type { ComponentPropsWithoutRef } from 'react';
import { classes } from './theme.js';

export type CardProps = ComponentPropsWithoutRef<'div'>;
export function Card({ className, ...props }: CardProps) {
  return <div {...props} className={classes('rw-card', className)} />;
}

export interface BadgeProps extends ComponentPropsWithoutRef<'span'> {
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
}
export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
  return <span {...props} data-tone={tone} className={classes('rw-badge', className)} />;
}

export type SkeletonProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'>;
export function Skeleton({ className, ...props }: SkeletonProps) {
  return <span {...props} aria-hidden="true" className={classes('rw-skeleton', className)} />;
}
