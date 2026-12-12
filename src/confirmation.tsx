'use client';
import { useId, useRef, useState, type ReactNode } from 'react';
import { Badge } from './surfaces.js';
import { Button } from './button.js';
import { classes } from './theme.js';

export type ConfirmationState = 'pending' | 'submitting' | 'approved' | 'declined' | 'error';
const names = { pending: '等待确认', submitting: '处理中', approved: '已确认', declined: '已拒绝', error: '未提交' };

export interface ConfirmationProps {
  title: string;
  children: ReactNode;
  state?: ConfirmationState;
  onDecision: (approved: boolean, reason?: string) => void;
  /** Extra parameters can be inspected without committing the operation. */
  parameters?: ReactNode;
  compact?: boolean;
  allowReason?: boolean;
  declineReason?: string;
  approveLabel?: string;
  declineLabel?: string;
  error?: string;
  danger?: boolean;
  className?: string;
}

/** Requests an application decision. Displaying a card never executes the proposed action. */
export function Confirmation({
  title, children, state = 'pending', onDecision, approveLabel = '确认', declineLabel = '拒绝', error, danger, className,
  parameters, compact, allowReason, declineReason,
}: ConfirmationProps) {
  const heading = useId();
  const card = useRef<HTMLElement>(null);
  const [reason, setReason] = useState('');
  const enabled = state === 'pending' || state === 'error';
  const decided = state === 'approved' || state === 'declined';
  const collapsed = compact && decided;
  function decide(approved: boolean) {
    if (!enabled) return;
    // Compact cards remove both action buttons as soon as the decision is recorded.
    if (compact) card.current?.focus({ preventScroll: true });
    if (!approved && allowReason && reason.trim()) onDecision(false, reason.trim());
    else onDecision(approved);
  }
  return <section ref={card} tabIndex={compact ? -1 : undefined}
    className={classes('rw-confirmation', className)} data-state={state} data-danger={danger || undefined}
    data-compact={compact || undefined}
    aria-labelledby={heading}>
    <header>
      <strong id={heading}>{title}</strong>
      <span role="status">{decided
        ? <span key={state} className="rw-confirmation-stamp">{compact && state === 'approved' ? '已批准' : names[state]}</span>
        : <Badge tone={state === 'error' ? 'danger' : state === 'submitting' ? 'info' : 'neutral'}>{names[state]}</Badge>}
      </span>
    </header>
    {collapsed && state === 'declined' && <p>{declineReason || reason.trim() || '未填写拒绝原因'}</p>}
    {!collapsed && <>
    <div className="rw-confirmation-body">{children}
      {parameters && <details><summary>查看参数</summary>{parameters}</details>}
    </div>
    {allowReason && !decided && <label className="rw-confirmation-reason">拒绝原因（选填）
      <input className="rw-input" value={reason} disabled={!enabled} onChange={event => setReason(event.target.value)}/>
    </label>}
    {state === 'error' && error && <p role="alert" className="rw-confirmation-error">{error}</p>}
    <div className="rw-feedback-actions">
      <Button aria-disabled={!enabled} variant="secondary" onClick={() => decide(false)}>{declineLabel}</Button>
      <Button aria-disabled={!enabled} variant={danger?'danger':'primary'} onClick={() => decide(true)}>{approveLabel}</Button>
    </div>
    </>}
  </section>;
}
