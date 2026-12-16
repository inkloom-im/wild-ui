import { useState } from 'react';
import { Button, DiffView, type MessagePart } from '../src';

type DiffPart = Extract<MessagePart, { type: 'diff' }>;

export function modelDiff(model: { id: string; name: string; region: string }, kind: DiffPart['kind']): DiffPart {
  if (kind === 'text') return {
    type: 'diff', kind, id: 'description', title: model.name + ' · 服务文案',
    before: model.name + ' 支持普通对话。\n服务部署在' + model.region + '，可查看请求量。\n遇到异常时请联系管理员。',
    after: model.name + ' 支持多轮对话。\n服务部署在' + model.region + '，可查看请求量和延迟。\n遇到异常时请先查看服务状态。',
  };
  const sample = (updated: boolean) => [
    'const request = {',
    '  model: ' + JSON.stringify(model.id) + ',',
    '  stream: ' + updated + ',',
    '  temperature: 0.7,',
    '  max_tokens: ' + (updated ? '1024' : '256') + ',',
    '};',
    updated ? 'await send(request);' : 'send(request);',
  ].join('\n');
  return { type: 'diff', kind, id: 'request', title: model.name + ' · 调用代码', before: sample(false), after: sample(true) };
}

export function DiffPreview() {
  const [kind, setKind] = useState<DiffPart['kind']>('code');
  const part = modelDiff({ name: 'Atlas Chat', id: 'atlas', region: '华东 · 上海' }, kind);
  return <div className="rw-demo-suggestions">
    <div className="site-control-row site-toolbar" role="group" aria-label="对比示例">
      <Button variant="secondary" size="sm" aria-pressed={kind === 'code'} onClick={() => setKind('code')}>调用代码</Button>
      <Button variant="secondary" size="sm" aria-pressed={kind === 'text'} onClick={() => setKind('text')}>服务文案</Button>
    </div>
    <DiffView key={kind} kind={kind} label={part.title} before={part.before} after={part.after}
      defaultMode={kind === 'code' ? 'split' : 'unified'}/>
  </div>;
}
