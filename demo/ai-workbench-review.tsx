import { forwardRef, useState, type CSSProperties } from 'react';
import { Button } from '../src';
import type { ReviewChange, ReviewDecision, ReviewDecisions } from './ai-workbench-document';

type ReviewSheetProps = {
  name: string;
  changes: readonly ReviewChange[];
  decisions: ReviewDecisions;
  onDecide: (id: string, decision: ReviewDecision) => void;
  onAcceptAll: () => void;
  content?: string;
  unavailable?: string;
  onDownload?: () => void;
};

export function ReviewSheet({ name, changes, decisions, onDecide, onAcceptAll, content, unavailable, onDownload }: ReviewSheetProps) {
  const [stampDelays, setStampDelays] = useState<Partial<Record<string, number>>>({});
  const handled = changes.filter(change => decisions[change.id]).length;
  const pending = changes.filter(change => decisions[change.id] !== 'accepted');
  function decide(id: string, decision: ReviewDecision) {
    setStampDelays(current => ({ ...current, [id]: undefined }));
    onDecide(id, decision);
  }
  return <div className="ai-review-sheet">
    <div className="ai-review-summary">
      <strong>{name}</strong>
      {changes.length > 0 && <>
        <span role="status">已处理 {handled} / {changes.length}</span>
        <div className="ai-review-progress">
          <progress aria-label="差异处理进度" max={changes.length} value={handled} className="rw-sr-only" />
          <span aria-hidden="true" style={{ inlineSize: (handled / changes.length * 100) + '%' }} />
        </div>
      </>}
    </div>
    {unavailable && <p className="ai-review-unavailable" role="status">{unavailable}</p>}
    {changes.length === 0 ? <p>模型未建议修改。</p> : <ol className="ai-review-changes">
      {changes.map(change => {
        const decision = decisions[change.id];
        return <li key={change.id} className="ai-review-change" data-decision={decision}
          style={{ '--ai-review-stamp-delay': (stampDelays[change.id] ?? 0) + 'ms' } as CSSProperties}>
          <header className="ai-review-change-heading">
            <h3>{change.title}</h3>
            {decision && <span className="ai-review-stamp" role="status">{decision === 'accepted' ? '✓ 已采纳' : '× 已驳回'}</span>}
            <div className="ai-review-change-actions" role="group" aria-label={change.title}>
              <Button size="sm" variant="secondary" aria-pressed={decision === 'rejected'} disabled={Boolean(unavailable)}
                onClick={() => decide(change.id, 'rejected')}>驳回</Button>
              <Button size="sm" aria-pressed={decision === 'accepted'} disabled={Boolean(unavailable)}
                onClick={() => decide(change.id, 'accepted')}>采纳 <span aria-hidden="true">✓</span></Button>
            </div>
          </header>
          <p className="ai-review-minus"><span aria-hidden="true">−</span><del><span className="rw-sr-only">原文 </span>{change.before}</del></p>
          <p className="ai-review-plus"><span aria-hidden="true">+</span><ins><span className="rw-sr-only">建议 </span>{change.after || '（删除此段）'}</ins></p>
        </li>;
      })}
    </ol>}
    {changes.length > 1 && <Button size="sm" aria-disabled={Boolean(unavailable) || pending.length === 0}
      className="ai-review-accept-all" onClick={() => {
        if (unavailable || pending.length === 0) return;
        setStampDelays(Object.fromEntries(pending.map((change, index) => [change.id, Math.min(index, 4) * 80])));
        onAcceptAll();
      }}>全部采纳</Button>}
    <section className="ai-review-result" aria-label="稿件预览">
      <h3>稿件预览</h3>
      {content === undefined
        ? changes.map(change => <p key={change.id}>{decisions[change.id] === 'accepted' ? change.after : change.before}</p>)
        : <pre className="ai-review-document-text" tabIndex={0} aria-label="当前稿件正文">{content}</pre>}
    </section>
    {onDownload && <Button className="ai-review-download" size="sm" onClick={onDownload}>下载稿件</Button>}
  </div>;
}

type ReviewEnvelopeProps = {
  id: number;
  name: string;
  opened: boolean;
  changeCount: number;
  onOpen: () => void;
};

export const ReviewEnvelope = forwardRef<HTMLButtonElement, ReviewEnvelopeProps>(function ReviewEnvelope({ id, name, opened, changeCount, onOpen }, ref) {
  const sourceId = 'ai-review-artifact-file-' + id;
  const action = opened ? '查看差异' : '拆开产物';
  return <Button ref={ref} className="ai-review-envelope" data-open={opened || undefined} variant="secondary" onClick={onOpen}
    aria-label={action} aria-describedby={sourceId} aria-controls="ai-review-panel">
    <span className="ai-review-seal" aria-hidden="true">{opened ? '✓' : '审'}</span>
    <span className="ai-review-envelope-copy" id={sourceId}>
      <strong>{opened ? '审阅稿已拆封' : '封存的审阅稿'}</strong>
      <small>{name} · {changeCount} 处差异</small>
    </span>
    <span className="ai-review-envelope-action" aria-hidden="true">{action} {opened ? '↗' : '✦'}</span>
  </Button>;
});
