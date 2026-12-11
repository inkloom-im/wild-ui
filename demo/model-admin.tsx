import { useEffect, useRef, useState } from 'react';
import { Badge, BulkActions, Button, DataTable, Drawer, Pagination, Segmented, Switch, TextField, Theme } from '../src';
import type { DataTableColumn, DataTableSort } from '../src';
import './model-admin.css';

const fixtures = [
  { id: 'atlas', name: 'Atlas Chat', family: '对话', online: true },
  { id: 'cedar', name: 'Cedar Vision', family: '视觉', online: true },
  { id: 'ember', name: 'Ember Code', family: '代码', online: false },
  { id: 'nova', name: 'Nova Chat', family: '对话', online: true },
  { id: 'piper', name: 'Piper Audio', family: '音频', online: true },
  { id: 'raven', name: 'Raven Code', family: '代码', online: false },
];
type Model = (typeof fixtures)[number];
const PAGE_SIZE = 3;
const statusFilters = [{value:'all',label:'全部状态'}, {value:'online',label:'仅运行中'}, {value:'offline',label:'仅已停用'}];
const hideFamily = new Set(['family']);
const labels = { navigation: '模型分页', previous: '上一页', next: '下一页', page: (page: number) => `第 ${page} 页`, summary: (page: number, count: number) => `第 ${page} / ${count} 页` };
const names = new Map(fixtures.map(model => [model.id, model.name]));
const display = (ids: readonly string[]) => ids.map(id => names.get(id)).join('、');

export function ModelAdmin() {
  const [models, setModels] = useState(fixtures);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<DataTableSort>({ column: 'name', direction: 'ascending' });
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [listError, setListError] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [status, setStatus] = useState('all');
  const [showFamily, setShowFamily] = useState(true);
  const tableRegion = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!reloading) return;
    const timeout = setTimeout(() => setReloading(false), 420);
    return () => clearTimeout(timeout);
  }, [reloading]);
  const [result, setResult] = useState<{ submitted: string[]; succeeded: string[]; failed: string[] }>();
  const visible = models.filter(model => (status === 'all' || model.online === (status === 'online')) &&
    [model.name, model.family].some(value => value.toLowerCase().includes(query.trim().toLowerCase()))).sort((a, b) =>
      ((sort.column === 'family' ? a.family.localeCompare(b.family, 'zh-CN') : a.name.localeCompare(b.name)) *
        (sort.direction === 'ascending' ? 1 : -1)) || a.name.localeCompare(b.name));
  const pageCount = Math.ceil(visible.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(1, pageCount));
  const rows = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hidden = selected.size - rows.filter(row => selected.has(row.id)).length;
  async function disable(ids: readonly string[], retry = false) {
    if (busy || !ids.length) return;
    setBusy(true);
    await new Promise(resolve => setTimeout(resolve, 320));
    const submitted = [...ids];
    const failed: string[] = retry ? [] : submitted.filter(id => id === 'nova');
    const succeeded = submitted.filter(id => !failed.includes(id));
    setModels(previous => previous.map(model => succeeded.includes(model.id) ? { ...model, online: false } : model));
    setSelected(previous => {
      const remaining = new Set(previous);
      succeeded.forEach(id => remaining.delete(id));
      return remaining;
    });
    setResult({ submitted, succeeded, failed });
    setBusy(false);
  }
  const columns: DataTableColumn<Model>[] = [
    { id: 'name', header: '模型', sortable: true, rowHeader: true, cell: row => row.name },
    { id: 'family', header: '用途', sortable: true, cell: row => row.family },
    { id: 'state', header: '状态', cell: row => <Badge tone={row.online ? 'success' : 'neutral'}>{row.online ? '运行中' : '已停用'}</Badge> },
    { id: 'actions', header: '详情', cell: row => <Drawer.Root>
      <Drawer.Trigger aria-label={`查看 ${row.name}`}>查看</Drawer.Trigger>
      <Drawer.Content><Drawer.Title>{row.name}</Drawer.Title><Drawer.Description>示例模型 · {row.family}</Drawer.Description>
        <p>服务标识：<code>{row.id}</code></p><p>状态：{row.online ? '运行中' : '已停用'}</p>
        <Drawer.Close>关闭详情</Drawer.Close>
      </Drawer.Content>
    </Drawer.Root> },
  ];
  return <Theme wildness="wild" className="model-admin">
    <main className="model-admin-sheet">
      <a className="rw-pressable" href="#/">返回文档</a>
      <header><p className="model-admin-kicker">WORKING PATTERN / DATA ADMIN</p>
        <h1>模型服务管理台</h1><p>跨页筛选和批量停用。所有数据均为本地演示，不影响实际模型服务。</p>
      </header>
      <div className="model-admin-filters">
        <TextField label="筛选模型" placeholder="按名称或用途搜索" value={query}
          onChange={e => { setQuery(e.currentTarget.value); setPage(1); }} />
        <Button variant="secondary" disabled={listError || busy || reloading} onClick={() => setListError(true)}>模拟加载失败</Button>
      </div>
      <div className="model-admin-table-options">
        <Segmented label="模型状态" options={statusFilters} value={status}
          onValueChange={next => { setStatus(next); setPage(1); }}/>
        <Switch label="显示用途列" checked={showFamily} onChange={event => {
          const next = event.currentTarget.checked;
          setShowFamily(next);
          if (!next && sort.column === 'family') { setSort({ column: 'name', direction: 'ascending' }); setPage(1); }
        }}/>
      </div>
      <BulkActions selectedCount={selected.size} hiddenCount={hidden} busy={busy}
        onClear={() => setSelected(new Set())} clearLabel="清空选择"
        selectionLabel={(count, offPage) => `已选 ${count} 项${offPage ? `，其中 ${offPage} 项不在本页` : ''}`}
        actions={<Button size="sm" loading={busy} disabled={listError || reloading} onClick={() => { void disable([...selected]); }}>批量停用</Button>} />
      {result && <aside className="model-admin-result" aria-label="批量操作结果">
        <p role="status">本次提交：{display(result.submitted)}。{result.succeeded.length > 0 && `已停用：${display(result.succeeded)}。`}</p>
        {result.failed.length > 0 && <><p role="alert">停用失败：{display(result.failed)}。模拟服务超时。</p>
          <Button size="sm" variant="secondary" disabled={busy || listError} onClick={() => { void disable(result.failed, true); }}>仅重试失败项</Button></>}
      </aside>}
      <DataTable ref={tableRegion} caption="模型服务" columns={columns} hiddenColumnIds={showFamily ? undefined : hideFamily} rows={rows} getRowId={model => model.id} sort={sort}
        aria-busy={busy} onSortChange={next => { setSort(next); setPage(1); }}
        selection={{ ids: selected, onChange: setSelected, rowLabel: row => `选择 ${row.name}`,
          pageLabel: '全选当前页', isRowSelectable: row => row.online }}
        loading={reloading ? <p>正在重新加载模型…</p> : undefined}
        empty={<p>没有匹配的模型。</p>} error={listError
          ? <><p>暂时无法读取模型列表。</p><Button size="sm" onClick={() => { tableRegion.current?.focus(); setListError(false); setReloading(true); }}>重新加载</Button></>
          : undefined} />
      {!listError && <Pagination labels={labels} page={currentPage} pageCount={pageCount} onPageChange={setPage} disabled={busy || reloading} />}
      <p className="model-admin-kicker">提示：小屏可在表格区域横向滚动。</p>
    </main>
  </Theme>;
}
