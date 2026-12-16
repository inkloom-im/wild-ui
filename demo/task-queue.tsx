import { useSiteWildness } from './site-prefs';
import { LegacyNav, useLegacyTheme } from './legacy-nav';
import { useEffect, useState, type FormEvent } from 'react';
import { Badge, Button, Card, Drawer, Pagination, Progress, TextField, Theme } from '../src';
import './task-queue.css';
import { pageLabels } from './pagination-preview';

type Status = 'running' | 'done' | 'failed';
type Task = { id: number; name: string; status: Status; progress: number };
const states = {
  running: { label: '导出中', tone: 'info' },
  done: { label: '已完成', tone: 'success' },
  failed: { label: '失败', tone: 'danger' },
} as const;
const seed: Task[] = [
  { id: 2, name: '封面预览', status: 'failed', progress: 50 },
  { id: 1, name: '编辑部周报', status: 'done', progress: 100 },
  { id: 3, name: '工具报告', status: 'done', progress: 100 },
  { id: 4, name: '内容归档', status: 'done', progress: 100 },
];

export function TaskQueueDemo() {
  const wildness = useSiteWildness();
  const [dark, setDark] = useLegacyTheme();
  const [tasks, setTasks] = useState(seed);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [name, setName] = useState('');
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState('');
  const active = tasks.filter(task => task.status === 'running').length;
  const selected = tasks.find(task => task.id === selectedId);
  const visible = tasks.filter(task => task.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  const pageSize = 3;
  const pageCount = Math.ceil(visible.length / pageSize);
  const currentPage = Math.min(page, Math.max(1, pageCount));
  const pageTasks = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const filter = (value: string) => { setQuery(value); setPage(1); };

  useEffect(() => {
    if (active === 0) return;
    const timer = window.setInterval(() => setTasks(previous => previous.map(task => {
      if (task.status !== 'running') return task;
      const progress = Math.min(task.progress + 25, 100);
      return { ...task, progress, status: progress === 100 ? 'done' : 'running' };
    })), 1400);
    return () => window.clearInterval(timer);
  }, [active]);

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = name.trim();
    if (!title) { setError(true); return; }
    setTasks(previous => [{ id: Math.max(0, ...previous.map(task => task.id)) + 1, name: title, progress: 0, status: 'running' }, ...previous]);
    setName('');
    filter('');
    setError(false);
    setNotice('已加入导出队列：' + title);
  }

  function retryTask(task: Task) {
    setTasks(previous => previous.map(row => row.id === task.id && row.status === 'failed'
      ? { ...row, status: 'running', progress: 0 } : row));
    setNotice('已重新加入导出队列：' + task.name);
  }

  return <Theme recipe="product" scheme={dark ? 'dark' : 'light'} wildness={wildness} className="queue-page">
    <LegacyNav dark={dark} onDark={setDark}/>
    <div className="queue-layout">
      <main className="queue-content">
        <div className="queue-hero">
          <p className="docs-kicker">WORKING PATTERN / 002</p>
          <h1>后台任务队列<span>。</span></h1>
          <p>提交导出后可以关掉详情，任务继续走。失败可重试，不必重新填写表单。</p>
          <p className="queue-note">本页用演示数据模拟导出，不会读文件或生成真实文件。</p>
        </div>
        <Card>
          <form className="queue-form site-toolbar site-toolbar-primary" noValidate onSubmit={addTask}>
            <TextField className="site-toolbar-field" label="导出名称" name="export-name" value={name} required maxLength={60}
              error={error ? '请输入导出名称。' : undefined}
              onChange={event => { setName(event.currentTarget.value); setError(false); }} />
            <Button type="submit">加入导出队列</Button>
          </form>
        </Card>
        <section aria-labelledby="queue-title" className="queue-listing">
          <div className="queue-toolbar">
            <div><h2 id="queue-title">导出记录</h2><p>共 {tasks.length} 条 · {active} 个进行中</p></div>
            <TextField label="筛选任务" name="filter" value={query} onChange={event => filter(event.currentTarget.value)} />
          </div>
          <p role="status" className="queue-notice">{notice}</p>
          <Drawer.Root open={selected !== undefined} onOpenChange={open => { if (!open) setSelectedId(null); }}>
            {visible.length ? <ul aria-label="导出任务" className="queue-list">
              {pageTasks.map(task => <li key={task.id}>
                <div className="queue-row-head">
                  <div className="queue-title"><strong>{task.name}</strong><Badge tone={states[task.status].tone}>{states[task.status].label}</Badge></div>
                  <Drawer.Trigger onClick={() => setSelectedId(task.id)} aria-label={`查看详情：${task.name}`}>查看详情</Drawer.Trigger>
                </div>
                {task.status === 'running' && <Progress label={`${task.name}进度`} value={task.progress} />}
              </li>)}
            </ul> : <Card><p>没有匹配的导出任务。</p><Button variant="secondary" onClick={() => filter('')}>清空筛选</Button></Card>}
            {selected && <Drawer.Content>
              <Drawer.Title>{selected.name}</Drawer.Title>
              <Drawer.Description>这里显示该任务的进度；关闭详情不会取消任务。</Drawer.Description>
              <Progress label="当前导出进度" value={selected.progress} />
              <p>{selected.status === 'failed' ? '演示失败：转换中断。可以直接重新排队。' : selected.status === 'done' ? '导出流程已完成。' : '正在后台处理。'}</p>
              <div className="rw-dialog-actions">
                <Button variant="secondary" disabled={selected.status !== 'failed'} onClick={() => retryTask(selected)}>重试导出</Button>
                <Drawer.Close>关闭详情</Drawer.Close>
              </div>
            </Drawer.Content>}
          </Drawer.Root>
          <Pagination page={currentPage} pageCount={pageCount} onPageChange={setPage} labels={pageLabels} />
        </section>
      </main>
    </div>
  </Theme>;
}
