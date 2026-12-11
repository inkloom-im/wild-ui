import { useState } from 'react';
import { Button, Queue, Task, type QueueItem } from '../src';
import type { Spec } from './catalog';

const initial: QueueItem[] = [
  { id: 'cover', title: '封面预览', state: 'failed', description: '封面转换超时，可用原设置重新排队。' },
  { id: 'proof', title: '图文校对', state: 'running', progress: 42 },
  { id: 'archive', title: '草稿归档', state: 'done' },
];

function QueuePreview() {
  const [items, setItems] = useState(initial);
  const [onlyActive, setOnlyActive] = useState(false);
  const [notice, setNotice] = useState('');
  const visible = onlyActive ? items.filter(item => item.state === 'running' || item.state === 'queued') : items;
  return <div className="rw-queue-demo">
    <Button variant="secondary" aria-pressed={onlyActive} onClick={() => setOnlyActive(!onlyActive)}>只看进行中和排队</Button>
    <Queue title="内容制作" items={visible} statusMessage={notice} renderActions={item => item.id === 'cover'
      ? <Button size="sm" variant="secondary" aria-disabled={item.state !== 'failed'} onClick={() => {
        if (item.state !== 'failed') return;
        setItems(previous => previous.map(task => task.id === item.id
          ? { ...task, state: 'queued', description: '沿用原来的导出设置。' } : task));
        setNotice(item.title + '已重新排队');
      }}>{item.state === 'failed' ? '重新排队' : '已重新排队'}</Button> : null} />
  </div>;
}

function TaskPreview() {
  const [state, setState] = useState<'running' | 'done'>('running');
  return <Task title="生成横版封面" state={state} progress={state === 'running' ? 65 : undefined}
    description={state === 'running' ? '文字排版已完成，正在合成图片。' : '已合成横版封面，可以交给下一步。'}
    actions={<Button size="sm" variant="secondary" onClick={() => setState(state === 'running' ? 'done' : 'running')}>
      {state === 'running' ? '模拟完成' : '重新演示'}
    </Button>} />;
}

export const aiTaskCatalog: readonly Spec[] = [
  {
    id: 'task', name: 'Task', title: '后台任务', category: 'AI 工作台',
    summary: '独立呈现一项工作的进度、结果和下一步操作。任务状态由应用更新，组件不会自己运行任务。',
    keyboard: 'Tab 到达任务操作；Enter 或空格执行。进度和当前状态都有文字。',
    controls: [], preview: () => <TaskPreview />,
    api: [['title / state', 'string / TaskState', '任务名称和当前状态。'], ['progress', 'number | null', '百分比或未知；不传则隐藏进度条。'], ['actions', 'ReactNode', '放入重试、查看详情等业务操作。']],
    code: () => '<Task title="生成横版封面" state="running" progress={65}\n  description="文字排版已完成，正在合成图片。" />',
  },
  {
    id: 'queue', name: 'Queue', title: '任务队列', category: 'AI 工作台',
    summary: '在一个列表展示后台任务；可只看活跃项，并单独重试失败项，不影响其他任务。',
    keyboard: 'Tab 访问筛选和各任务操作。重试回执可由辅助技术播报。',
    controls: [], preview: () => <QueuePreview />,
    api: [['items', 'readonly QueueItem[]', '由应用提供排序、筛选后的任务，id 必须唯一稳定。'], ['renderActions', '(item) => ReactNode', '按任务状态配置独立操作。'], ['empty / statusMessage', 'ReactNode / string', '自定义空态；播报必要的操作结果而非每次进度变化。']],
    code: () => '<Queue title="内容制作" items={[\n  { id: "cover", title: "封面预览", state: "queued" },\n  { id: "proof", title: "图文校对", state: "running", progress: 42 },\n]} />',
  },
];
