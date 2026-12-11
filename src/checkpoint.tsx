'use client';
import { useId, useRef, useState, type ReactNode } from 'react';
import { Button } from './button.js';
import { Dialog } from './dialog.js';
import { Badge } from './surfaces.js';
import { classes } from './theme.js';

export interface CheckpointProps {
  title: string;
  description?: ReactNode;
  /** Describe what this restore changes before the user confirms it. */
  impact: ReactNode;
  /** Owns the actual restore. Reject to show a safe, retryable error. */
  onRestore: () => void | Promise<void>;
  disabledReason?: string;
  className?: string;
}

type Stage = 'confirm' | 'restoring' | 'failed' | 'restored';

export function Checkpoint({title, description, impact, onRestore, disabledReason, className}: CheckpointProps) {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<Stage>('confirm');

  async function restore() {
    if (pending.current || disabledReason || stage === 'restored') return;
    pending.current = true;
    setStage('restoring');
    try {
      await onRestore();
      setStage('restored');
    } catch {
      setStage('failed');
    } finally {
      pending.current = false;
    }
  }

  return <section className={classes('rw-checkpoint', className)} aria-labelledby={titleId}>
    <div className="rw-checkpoint-copy">
      <strong id={titleId}>{title}</strong>
      {description && <div>{description}</div>}
      {disabledReason && <div>{disabledReason}</div>}
      <div role="status">{stage === 'restored' && !open && <Badge tone="success">已恢复</Badge>}</div>
    </div>
    <Dialog.Root open={open} onOpenChange={(next, details) => {
      if (!next && pending.current) { details.cancel(); return; }
      if (next && !disabledReason) setStage('confirm');
      setOpen(next);
    }}>
      <Dialog.Trigger disabled={!!disabledReason} aria-label={'查看恢复：' + title}>查看恢复</Dialog.Trigger>
      <Dialog.Content initialFocus={cancelRef} className="rw-checkpoint-dialog">
        <header className="rw-checkpoint-heading">
          <Dialog.Title>恢复到「{title}」？</Dialog.Title>
          <Dialog.Description>确认前不会更改当前任务。</Dialog.Description>
        </header>
        <div className="rw-checkpoint-impact">{impact}</div>
        <div role="status">
          {stage === 'restoring' && '正在恢复，请稍候。'}
          {stage === 'restored' && '已恢复到此检查点。'}
        </div>
        {stage === 'failed' && <p role="alert">未能确认恢复结果，请检查任务状态后重试。</p>}
        <div className="rw-checkpoint-actions">
          <Dialog.Close render={<Button ref={cancelRef} variant="secondary" />} aria-disabled={stage === 'restoring'}>
            {stage === 'restored' ? '关闭' : '取消'}
          </Dialog.Close>
          <Button variant="danger" aria-disabled={stage === 'restoring' || stage === 'restored' || !!disabledReason}
            onClick={() => { void restore(); }}>
            {stage === 'restored' ? '已恢复' : stage === 'restoring' ? '恢复中' : stage === 'failed' ? '重试恢复' : '确认恢复'}
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  </section>;
}
