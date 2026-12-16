import { useRef, useState } from 'react';
import {
  Badge, Button, DataTable, Dialog, TextField, ThemedSelect, WildIcon, type DataTableColumn,
} from '../src';

const tones = { 待约访: 'neutral', 采访中: 'info', 待审稿: 'warning', 已定稿: 'success' } as const;
type Pitch = { id: string; title: string; section: string; owner: string; stage: keyof typeof tones };

const pitchList: Pitch[] = [
  { id: '1', title: '最后一班渡船', section: '城市夜班', owner: '陈默', stage: '采访中' },
  { id: '2', title: '花市卸货口，凌晨两点十分', section: '城市夜班', owner: '苏禾', stage: '待审稿' },
  { id: '3', title: '公交车首发站的老乘客', section: '城市夜班', owner: '林青', stage: '待约访' },
  { id: '4', title: '屋顶花园的第一场雨', section: '日常观察', owner: '苏禾', stage: '已定稿' },
  { id: '5', title: '给老照片补上名字的人', section: '人物特写', owner: '陈默', stage: '待审稿' },
  { id: '6', title: '一间只修收音机的店', section: '人物特写', owner: '林青', stage: '已定稿' },
];
const options = (...labels: string[]) => labels.map(label => ({ value: label, label }));
const sections = options('城市夜班', '日常观察', '人物特写');
const owners = options('陈默', '苏禾', '林青');
const stages = options(...Object.keys(tones));
const stageFilters = [{ value: 'all', label: '全部进度' }, ...stages];

function PitchEditor({ item, onSave }: { item: Pitch; onSave: (item: Pitch) => void }) {
  const adding = !item.id;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(item);
  const [error, setError] = useState('');
  const title = useRef<HTMLInputElement>(null);
  function change(field: keyof Pitch, value: string | null) {
    if (value === null) return;
    if (field === 'title' && value.trim()) setError('');
    setDraft(previous => ({ ...previous, [field]: value }));
  }
  return <Dialog.Root open={open} onOpenChange={next => {
    if (next) { setDraft(item); setError(''); }
    setOpen(next);
  }}>
    {adding
      ? <Dialog.Trigger render={<Button />}><WildIcon name="add"/>新建选题</Dialog.Trigger>
      : <Dialog.Trigger render={<Button variant="ghost" />} aria-label={'编辑' + item.title}>编辑</Dialog.Trigger>}
    <Dialog.Content className="pd-editor" initialFocus={title}>
      <Dialog.Header>
        <Dialog.Title>{adding ? '新建选题' : '编辑选题'}</Dialog.Title>
        <Dialog.Description>城市周刊 · 第 24 期</Dialog.Description>
      </Dialog.Header>
      <form noValidate onSubmit={event => {
        event.preventDefault();
        if (!draft.title.trim()) {
          setError('请填写选题标题。');
          title.current?.focus();
          return;
        }
        onSave({ ...draft, title: draft.title.trim() });
        setOpen(false);
      }}>
        <TextField ref={title} label="选题标题" required maxLength={48}
          placeholder="例如：港口的第一缕晨光" value={draft.title} error={error}
          onChange={event => change('title', event.currentTarget.value)} />
        <ThemedSelect label="栏目" value={draft.section} options={sections}
          onValueChange={value => change('section', value)} />
        <div className="pd-editor-pair">
          <ThemedSelect label="负责人" value={draft.owner} options={owners}
            onValueChange={value => change('owner', value)} />
          <ThemedSelect label="进度" value={draft.stage} options={stages}
            onValueChange={value => change('stage', value)} />
        </div>
        <Dialog.Footer>
          <Dialog.Close>取消</Dialog.Close>
          <Button type="submit">{adding ? '创建选题' : '保存修改'}</Button>
        </Dialog.Footer>
      </form>
    </Dialog.Content>
  </Dialog.Root>;
}

export function ProductDesk({ active }: { active: boolean }) {
  const [items, setItems] = useState(pitchList);
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState('all');
  const [notice, setNotice] = useState('');
  // Keep the table data on scene changes, but unmount its open overlay portals on browser Back.
  if (!active) return null;
  const draft: Pitch = { id: '', title: '', section: '城市夜班', owner: '陈默', stage: '待约访' };
  const matches = (item: Pitch) => (stage === 'all' || item.stage === stage)
    && [item.title, item.owner, item.section].some(value => value.includes(query.trim()));
  function reset() { setQuery(''); setStage('all'); setNotice(''); }
  function save(item: Pitch) {
    setItems(previous => item.id ? previous.map(row => row.id === item.id ? item : row)
      : [{ ...item, id: String(previous.length + 1) }, ...previous]);
    const cleared = !matches(item);
    if (cleared) reset();
    setNotice((item.id ? '已更新' : '已创建') + '《' + item.title + '》' + (cleared ? '，已清除筛选' : ''));
  }
  const rows = items.filter(matches);
  const badge = (row: Pitch) => <Badge tone={tones[row.stage]}>{row.stage}</Badge>;
  const edit = (row: Pitch) => <PitchEditor item={row} onSave={save} />;
  const columns: DataTableColumn<Pitch>[] = [
    { id: 'title', header: '选题', rowHeader: true, cell: row => <strong>{row.title}</strong> },
    { id: 'section', header: '栏目', cell: row => row.section },
    { id: 'owner', header: '负责人', cell: row => row.owner },
    { id: 'stage', header: '进度', cell: badge },
    { id: 'edit', header: '操作', cell: edit },
  ];
  return <main className="pd-desk">
    <div className="pd-desk-heading">
      <div><h1>选题管理</h1><p>城市周刊 · 第 24 期</p></div>
      <PitchEditor item={draft} onSave={save} />
    </div>
    <div className="pd-desk-filters">
      <TextField label="搜索选题" placeholder="标题、栏目或负责人" value={query}
        onChange={event => { setQuery(event.currentTarget.value); setNotice(''); }} />
      <ThemedSelect label="筛选进度" value={stage} options={stageFilters}
        onValueChange={value => { setStage(value ?? 'all'); setNotice(''); }} />
      <Button variant="ghost" onClick={reset} disabled={!query && stage === 'all'}>重置</Button>
    </div>
    <DataTable className="pd-table" caption="本期选题" columns={columns} rows={rows} getRowId={row => row.id}
      responsive="cards" responsiveBreakpoint={640}
      renderCard={row => <div className="pd-pitch">
        <strong>{row.title}</strong>{badge(row)}
        <span>{row.section} · {row.owner}</span>{edit(row)}
      </div>}
      filtered={!!query || stage !== 'all'}
      noMatch="没有匹配的选题，请更换关键词或重置筛选。" />
    <div className="pd-desk-note">
      <span role="status">{notice || `共 ${rows.length} 条选题`}</span>
      <span>本地示例，刷新后还原</span>
    </div>
  </main>;
}
