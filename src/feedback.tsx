import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { Badge, type BadgeProps } from './surfaces.js';
import { classes } from './theme.js';

type AlertTone = Extract<NonNullable<BadgeProps['tone']>, 'info' | 'success' | 'warning' | 'danger'>;
const toneLabels: Record<AlertTone, string> = { info: '说明', success: '成功', warning: '注意', danger: '错误' };
export interface AlertProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'role'> {
  title: string;
  tone?: AlertTone;
  toneLabel?: string;
  /** Use assertive only for an urgent message added in response to an action. */
  announcement?: 'polite' | 'assertive';
  actions?: ReactNode;
}
export function Alert({
  title, tone = 'info', toneLabel, announcement, actions, children, className, ...props
}: AlertProps) {
  return <div {...props} className={classes('rw-alert', className)}>
    <div className="rw-alert-copy" role={announcement === 'assertive' ? 'alert' : announcement === 'polite' ? 'status' : undefined}>
      <div className="rw-alert-heading"><Badge tone={tone}>{toneLabel ?? toneLabels[tone]}</Badge><strong>{title}</strong></div>
      {children && <div className="rw-alert-body">{children}</div>}
    </div>
    {actions && <div className="rw-feedback-actions">{actions}</div>}
  </div>;
}

export interface EmptyProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title'> {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
}
export function Empty({ title, description, icon, actions, children, className, ...props }: EmptyProps) {
  return <div {...props} className={classes('rw-empty', className)}>
    {icon && <div className="rw-empty-icon" aria-hidden="true">{icon}</div>}
    <strong>{title}</strong>
    {description && <div className="rw-empty-description">{description}</div>}
    {children}
    {actions && <div className="rw-feedback-actions">{actions}</div>}
  </div>;
}

export interface SpinnerProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children' | 'role'> {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  /** Hide from assistive technology when adjacent text already announces the same work. */
  decorative?: boolean;
}
export function Spinner({ label = '正在加载', size = 'md', decorative = false, className, ...props }: SpinnerProps) {
  return <span {...props} role={decorative ? undefined : 'status'} aria-hidden={decorative || undefined}
    className={classes('rw-spinner',className)} data-size={size}>
    {decorative ? null : <span className="rw-sr-only">{label}</span>}
  </span>;
}
