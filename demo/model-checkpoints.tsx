import { useRef, useState } from 'react';
import { Button, Checkpoint, Dialog, DiffView, type ChatTasks, type CheckpointProps, type MessagePart } from '../src';
import { modelFieldError } from './model-form';

interface Point { limit: number; parent: number; source: string }
export interface LimitState {
  concurrency: number;
  checkpoints?: { points: readonly Point[]; current: number };
}

function historyOf(model: LimitState) {
  return model.checkpoints ?? { current: 0, points: [{ limit: model.concurrency, parent: -1, source: '初始配置' }] };
}

export function changeLimit(model: LimitState, concurrency: number, source: string): LimitState {
  if (model.concurrency === concurrency) return { concurrency, checkpoints: model.checkpoints };
  const { points, current } = historyOf(model);
  return { concurrency, checkpoints: {
    current: points.length, points: [...points, { limit: concurrency, parent: current, source }],
  } };
}

function version(index: number) {
  return 'CP-' + String(index + 1).padStart(2, '0');
}

interface Proposal {
  base: number;
  after: number;
  state: 'pending' | 'approved' | 'declined';
  reason?: string;
  saved?: string;
}

function comparison(label: string, before: number, after: number) {
  return <DiffView label={label} changes={[{ label: '并发上限', before, after }]}/>;
}

export function useModelCheckpoints(model: LimitState & { id: string; name: string }, onChange: (next: LimitState) => void) {
  const { points, current } = historyOf(model);
  const [requests, setRequests] = useState<Record<string, Proposal>>({});
  const sequence = useRef(0);
  const pending = Object.values(requests).find(request => request.state === 'pending' && request.base === current);
  const lineage = new Set<number>();
  for (let i = current; i >= 0; i = points[i].parent) lineage.add(i);

  function propose(prompt: string): MessagePart[] | null {
    const match = /^(?:\/tune|调整并发上限(?:到|为)?|(?:把|将)?并发上限(?:调整|设置|改)?(?:到|为))\s*(.*?)\s*[。！]?$/.exec(prompt.trim());
    if (!match) return null;
    const value = match[1] || String(model.concurrency + 32);
    const error = modelFieldError('concurrency', value, []);
    const after = Number(value);
    if (error || after === model.concurrency) {
      return [{ type: 'text', id: 'notice', markdown: error || '并发上限已是 ' + after + '，无需变更。' }];
    }
    const requestId = 'limit-' + ++sequence.current;
    setRequests(previous => ({ ...previous, [requestId]: { base: current, after, state: 'pending' } }));
    return [
      { type: 'checkpoint', id: 'base', checkpointId: version(current), label: '变更前' },
      { type: 'confirmation', id: 'request', requestId, label: '调整并发上限' },
    ];
  }

  function checkpoint(index: number): CheckpointProps {
    const { limit, parent, source } = points[index];
    const from = parent < 0 ? current : parent;
    const active = index === current;
    return {
      version: version(index), current: active, inactive: !lineage.has(index),
      title: parent < 0 ? '初始并发上限 ' + limit : '并发上限 ' + points[parent].limit + ' → ' + limit,
      description: parent < 0 ? undefined : source + ' · 基于 ' + version(parent),
      disabledReason: pending && !active ? '请先处理待确认的变更' : undefined,
      diff: active && pending
        ? comparison(version(index) + ' → 待确认', limit, pending.after)
        : comparison(from === index ? '初始配置' : version(from) + ' → ' + version(index), points[from].limit, limit),
      impact: <>
        <p>仅恢复 {model.name} 的并发上限，保留其他设置和全部检查点。</p>
        {comparison(version(current) + ' → ' + version(index), model.concurrency, limit)}
      </>,
      onRestore() {
        if (pending || active) return;
        onChange({ concurrency: limit, checkpoints: { points, current: index } });
      },
    };
  }

  const tasks: ChatTasks = {
    checkpoint(id) {
      const index = Number(id.slice(3)) - 1;
      return points[index] && id === version(index) ? checkpoint(index) : undefined;
    },
    confirmation(id) {
      const request = requests[id];
      if (!request || (request.state === 'pending' && request.base !== current)) return;
      const { state, after, base } = request;
      const before = points[base].limit;
      return {
        title: model.name + ' · 并发上限 ' + before + ' → ' + after,
        state, compact: true, allowReason: true, declineReason: request.reason,
        approveLabel: '批准变更', checkpointId: request.saved,
        children: comparison('批准后更新本地模型', before, after),
        parameters: <pre>{JSON.stringify({ model: model.id, base: version(base), concurrency: after }, null, 2)}</pre>,
        onDecision(approved, reason) {
          if (state !== 'pending' || current !== base) return;
          const next = approved ? changeLimit(model, after, '对话调整') : undefined;
          const decision: Proposal = { ...request, state: approved ? 'approved' : 'declined', reason,
            saved: next?.checkpoints && version(next.checkpoints.current) };
          setRequests(previous => ({ ...previous, [id]: decision }));
          if (next) onChange(next);
        },
      };
    },
  };

  const header = <div className="model-task-header">
    <span>并发上限 <strong>{model.concurrency}</strong></span>
    <Dialog.Root>
      <Dialog.Trigger render={<Button variant="secondary" size="sm"/>}>任务检查点 · {version(current)}</Dialog.Trigger>
      <Dialog.Content className="model-checkpoints">
        <header>
          <Dialog.Title>任务检查点</Dialog.Title>
          <Dialog.Description>{model.name} 的并发上限记录仅保留在本页，刷新后清除。</Dialog.Description>
        </header>
        {points.map((_, index) => <Checkpoint key={index} {...checkpoint(index)}/>)}
        <Dialog.Close render={<Button variant="secondary"/>}>关闭检查点</Dialog.Close>
      </Dialog.Content>
    </Dialog.Root>
  </div>;
  return { tasks, header, propose };
}
