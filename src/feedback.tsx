'use client';
import { useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { IconButton } from './button.js';
import { Badge, type BadgeProps } from './surfaces.js';
import { classes } from './theme.js';

type AlertTone = Extract<NonNullable<BadgeProps['tone']>, 'info' | 'success' | 'warning' | 'danger'>;
const labels = {
  en: { info: 'Information', success: 'Success', warning: 'Warning', danger: 'Error', dismiss: 'Dismiss alert' },
  zh: { info: '说明', success: '成功', warning: '注意', danger: '错误', dismiss: '关闭提示' },
};
export interface AlertProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'role'> {
  title?: ReactNode;
  icon?: ReactNode;
  toneLabel?: string | false;
  closeLabel?: string;
  onDismiss?: () => void;
  tone?: AlertTone;
  /** Use assertive only for an urgent message added in response to an action. */
  announcement?: 'off' | 'polite' | 'assertive';
  actions?: ReactNode;
}
export function Alert({
  title, tone = 'info', toneLabel, announcement, actions, icon, closeLabel, onDismiss, children, className, lang, ...props
}: AlertProps) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  const localized = lang?.toLowerCase().startsWith('zh') ? labels.zh : labels.en;
  const label = toneLabel === undefined && title != null ? localized[tone] : toneLabel;
  return <div {...props} lang={lang} data-tone={tone} className={classes('rw-alert', className)}>
    {icon && <AlertIcon>{icon}</AlertIcon>}
    <div className="rw-alert-copy" role={announcement === 'assertive' ? 'alert' : announcement === 'polite' ? 'status' : undefined}>
      {(label || title != null) && <div className="rw-alert-heading">
        {label && <Badge tone={tone}>{label}</Badge>}
        {title != null && <AlertTitle>{title}</AlertTitle>}
      </div>}
      {children && <div className="rw-alert-body">{children}</div>}
    </div>
    {actions && <AlertAction>{actions}</AlertAction>}
    {(closeLabel || onDismiss) && <IconButton variant="ghost" size="icon-sm" aria-label={closeLabel ?? localized.dismiss}
      onClick={() => { setDismissed(true); onDismiss?.(); }}><span aria-hidden="true">×</span></IconButton>}
  </div>;
}

export function AlertTitle({ className, ...props }: ComponentPropsWithoutRef<'strong'>) {
  return <strong {...props} className={classes('rw-alert-title', className)} />;
}
export function AlertDescription({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div {...props} className={classes('rw-alert-description', className)} />;
}
export function AlertIcon({ className, ...props }: ComponentPropsWithoutRef<'span'>) {
  return <span aria-hidden="true" {...props} className={classes('rw-alert-icon', className)} />;
}
export function AlertAction({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div {...props} className={classes('rw-feedback-actions', className)} />;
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
