'use client';
import { useId, type ReactNode } from 'react';
import { Badge } from './surfaces.js';
import { Button } from './button.js';
import { classes } from './theme.js';

export type ConfirmationState = 'pending' | 'submitting' | 'approved' | 'declined' | 'error';
const names = { pending: '等待确认', submitting: '处理中', approved: '已确认', declined: '已拒绝', error: '未提交' };

export interface ConfirmationProps {
  title: string;
  children: ReactNode;
  state?: ConfirmationState;
  onDecision: (approved: boolean) => void;
  approveLabel?: string;
  declineLabel?: string;
  error?: string;
  danger?: boolean;
  className?: string;
}

/** Requests an application decision. Displaying a card never executes the proposed action. */
export function Confirmation({
  title, children, state = 'pending', onDecision, approveLabel = '确认', declineLabel = '拒绝', error, danger, className,
}: ConfirmationProps) {
  const heading = useId();
  const enabled = state === 'pending' || state === 'error';
  const decided = state === 'approved' || state === 'declined';
  return <section className={classes('rw-confirmation', className)} data-state={state} data-danger={danger || undefined}
    aria-labelledby={heading}>
    <header>
      <strong id={heading}>{title}</strong>
      <span role="status">{decided
        ? <span key={state} className="rw-confirmation-stamp">{names[state]}</span>
        : <Badge tone={state === 'error' ? 'danger' : state === 'submitting' ? 'info' : 'neutral'}>{names[state]}</Badge>}
      </span>
    </header>
    <div className="rw-confirmation-body">{children}</div>
    {state === 'error' && error && <p role="alert" className="rw-confirmation-error">{error}</p>}
    <div className="rw-feedback-actions">
      <Button aria-disabled={!enabled} variant="secondary" onClick={()=>{if(enabled)onDecision(false);}}>{declineLabel}</Button>
      <Button aria-disabled={!enabled} variant={danger?'danger':'primary'} onClick={()=>{if(enabled)onDecision(true);}}>{approveLabel}</Button>
    </div>
  </section>;
}
