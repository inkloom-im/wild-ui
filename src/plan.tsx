'use client';
import { useId, useState, type ReactNode } from 'react';
import { Button } from './button.js';
import { Badge } from './surfaces.js';
import { classes } from './theme.js';

const states = {
  pending: ['待处理', 'neutral'],
  running: ['进行中', 'info'],
  done: ['已完成', 'success'],
  failed: ['失败', 'danger'],
  skipped: ['已跳过', 'neutral'],
} as const;

export type PlanStepState = keyof typeof states;

export interface PlanStep {
  id: string;
  title: string;
  state: PlanStepState;
  description?: ReactNode;
  details?: ReactNode;
}

export interface PlanProps {
  title: string;
  steps: readonly PlanStep[];
  /** Optional application-owned actions, such as skipping or retrying a step. */
  renderActions?: (step: PlanStep) => ReactNode;
  /** Application-owned receipt; don't use for every incremental update. */
  statusMessage?: string;
  empty?: ReactNode;
  className?: string;
}

function PlanRow({step, index, actions}: {step: PlanStep; index: number; actions?: ReactNode}) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [label, tone] = states[step.state];
  return <li className="rw-plan-row">
    <span className="rw-plan-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
    <div className="rw-plan-body">
      <div className="rw-plan-line"><strong>{step.title}</strong><Badge tone={tone}>{label}</Badge></div>
      {step.description && <div className="rw-plan-description">{step.description}</div>}
      {(step.details != null || actions) && <div className="rw-plan-actions">
        {step.details != null && <Button size="sm" variant="secondary" aria-expanded={open}
          aria-controls={panelId} aria-label={(open ? '收起' : '查看') + step.title + '详情'}
          onClick={() => setOpen(value => !value)}>{open ? '− 收起详情' : '+ 查看详情'}</Button>}
        {actions}
      </div>}
      {step.details != null && <div id={panelId} className="rw-plan-detail" hidden={!open}>{step.details}</div>}
    </div>
  </li>;
}

/** A public execution plan. The application owns every step and runs all actions. */
export function Plan({title, steps, renderActions, statusMessage, empty = '还没有计划步骤。', className}: PlanProps) {
  const titleId = useId();
  const done = steps.filter(step => step.state === 'done').length;
  return <section className={classes('rw-plan', className)} aria-labelledby={titleId}>
    <header className="rw-plan-head"><strong id={titleId}>{title}</strong>
      {steps.length > 0 && <span>已完成 {done} / {steps.length}</span>}
    </header>
    {steps.length === 0 ? <div className="rw-plan-empty">{empty}</div>
      : <ol className="rw-plan-steps" role="list" aria-label={title + '步骤'}>
        {steps.map((step, index) => <PlanRow key={step.id} step={step} index={index} actions={renderActions?.(step)} />)}
      </ol>}
    <div className="rw-plan-notice" role="status">{statusMessage}</div>
  </section>;
}
