'use client';
import { useId, useState, type ReactNode } from 'react';
import { Badge } from './surfaces.js';
import { Button } from './button.js';
import { classes } from './theme.js';

const labels = {
  passed: '通过', failed: '失败', skipped: '跳过', running: '进行中', pending: '待运行',
} as const;
const tones = {
  passed: 'success', failed: 'danger', skipped: 'neutral', running: 'info', pending: 'neutral',
} as const;
export type TestResultState = keyof typeof labels;
export interface TestResult {
  id: string;
  title: string;
  state: TestResultState;
  durationMs?: number;
  details?: ReactNode;
}
export interface TestResultsProps {
  title: string;
  results: readonly TestResult[];
  empty?: ReactNode;
  className?: string;
}

function ResultRow({result}: {result: TestResult}) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  return <li className="rw-test-results-row">
    <div className="rw-test-results-line">
      <strong>{result.title}</strong>
      <Badge tone={tones[result.state]}>{labels[result.state]}</Badge>
      {result.durationMs !== undefined && <span className="rw-test-results-duration">{result.durationMs} ms</span>}
    </div>
    {result.details != null && <>
      <Button size="sm" variant="secondary" className="rw-test-results-toggle" aria-expanded={open}
        aria-controls={panelId} aria-label={(open ? '收起' : '查看') + result.title + '详情'}
        onClick={() => setOpen(value => !value)}>{open ? '− 收起详情' : '+ 查看详情'}</Button>
      <div id={panelId} className="rw-test-results-detail" hidden={!open}>{result.details}</div>
    </>}
  </li>;
}

/** Renders results supplied by an application; never runs tests itself. */
export function TestResults({title, results, empty = '暂无测试结果。', className}: TestResultsProps) {
  const titleId = useId();
  const [failedOnly, setFailedOnly] = useState(false);
  const totals: Record<TestResultState,number> = {passed:0, failed:0, skipped:0, running:0, pending:0};
  for (const result of results) totals[result.state]++;
  const visible = failedOnly ? results.filter(result => result.state === 'failed') : results;

  return <section className={classes('rw-test-results',className)} aria-labelledby={titleId}>
    <div className="rw-test-results-head">
      <strong id={titleId}>{title}</strong>
      {results.length > 0 && <Button size="sm" variant="secondary" aria-pressed={failedOnly}
        onClick={() => setFailedOnly(value => !value)}>只看失败</Button>}
    </div>
    {results.length > 0 && <div className="rw-test-results-totals" aria-label="测试统计" role="group">
      {(Object.keys(totals) as TestResultState[]).filter(state => totals[state] > 0 || state === 'failed').map(state =>
        <Badge key={state} tone={tones[state]}>{labels[state]} {totals[state]}</Badge>)}
    </div>}
    {visible.length > 0
      ? <ul role="list" aria-label={title + '明细'}>{visible.map(result => <ResultRow key={result.id} result={result}/>)}</ul>
      : <div className="rw-test-results-empty">{results.length === 0 ? empty : '这次运行没有失败项。'}</div>}
  </section>;
}
