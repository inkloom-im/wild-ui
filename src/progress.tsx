'use client';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { Progress as Base } from '@base-ui/react/progress';
import { classes } from './theme.js';

export type ProgressProps = Omit<ComponentPropsWithoutRef<typeof Base.Root>, 'children' | 'className' | 'format'> & {
  label: string;
  pendingLabel?: string;
  className?: string;
};

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  ({ label, pendingLabel = '…', value, min = 0, max = 100, className, ...props }, ref) =>
    <Base.Root {...props} ref={ref} className={classes('rw-progress', className)}
      value={value} min={min} max={max} aria-valuetext={props['aria-valuetext'] ?? (value === null ? pendingLabel : undefined)}>
      <div className="rw-progress-label">
        <Base.Label>{label}</Base.Label>
        <span aria-hidden="true">{value === null ? pendingLabel : <Base.Value />}</span>
      </div>
      <Base.Track className="rw-progress-track"><Base.Indicator className="rw-progress-indicator" /></Base.Track>
    </Base.Root>
);
Progress.displayName = 'Progress';
