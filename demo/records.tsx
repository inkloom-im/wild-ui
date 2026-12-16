import { useSiteWildness } from './site-prefs';
import { LegacyNav, useLegacyTheme } from './legacy-nav';
import { useRef, useState, type FormEvent } from 'react';
import { Button, Card, Dialog, DropdownMenu, Field, Theme, Toast, useToast } from '../src';
import { Input } from '../src/input';

function Records() {
  const [records, setRecords] = useState([{ id: 0, title: '素材清单 · 默认预设' }]);
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState('');
  const nextId = useRef(1);
  const input = useRef<HTMLInputElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const removed = useRef(false);
  const toasts = useToast();
  const selected = records.find(row => row.id === pending);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = input.current?.value.trim();
    if (!title) { setError('请输入预设名称。'); input.current?.focus(); return; }
    const id = nextId.current++;
    setRecords(rows => [...rows, { id, title }]);
    setError('');
    event.currentTarget.reset();
    toasts.add({ title: '已添加预设', description: title });
  }

  return <main className="records-demo">
    <p className="docs-kicker">WORKING PATTERN / 001</p>
    <h1>预设工作台</h1>
    <p>不是四个孤立样例。试一次添加、菜单、确认和反馈；这里不会写入业务数据。</p>
    <Card>
      <form noValidate onSubmit={submit}>
        <Field label="预设名称" description="例如：导出周报素材" error={error} required>
          {attrs => <Input {...attrs} ref={input} name="preset"
            onChange={() => { if (error) setError(''); }} />}
        </Field>
        <Button ref={add} type="submit">添加预设</Button>
      </form>
    </Card>
    <ul aria-label="已保存预设" className="records-list">
      {records.map(row => <PresetRow key={row.id} title={row.title} onRemove={node => {
        removed.current = false;
        returnTo.current = node;
        setPending(row.id);
      }} />)}
    </ul>
    {!records.length && <p>暂无预设，可以添加一条试试。</p>}
    <Dialog.Root open={pending !== null} onOpenChange={open => { if (!open) setPending(null); }}>
      <Dialog.Content initialFocus={cancel} finalFocus={() => removed.current ? add.current : returnTo.current ?? add.current}>
        <Dialog.Title>删除预设？</Dialog.Title>
        <Dialog.Description>此操作只会移除演示列表中的预设，不会改动现有项目。</Dialog.Description>
        <div className="rw-dialog-actions">
          <Dialog.Close render={<Button ref={cancel} variant="secondary" />}>取消</Dialog.Close>
          <Button variant="danger" onClick={() => {
            if (!selected) return;
            removed.current = true;
            setRecords(rows => rows.filter(row => row.id !== selected.id));
            setPending(null);
            toasts.add({ title: '已删除预设', description: selected.title });
          }}>确认删除</Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  </main>;
}

function PresetRow({ title, onRemove }: { title: string; onRemove: (trigger: HTMLButtonElement | null) => void }) {
  const trigger = useRef<HTMLButtonElement>(null);
  return <li>
    <span>{title}</span>
    <DropdownMenu.Root>
      <DropdownMenu.Trigger ref={trigger} render={<Button variant="secondary" />} aria-label={`更多操作：${title}`}>更多操作</DropdownMenu.Trigger>
      <DropdownMenu.Content align="end">
        <DropdownMenu.Item variant="danger" onClick={() => onRemove(trigger.current)}>删除预设</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  </li>;
}

export function RecordsDemo() {
  const wildness = useSiteWildness();
  const [dark, setDark] = useLegacyTheme();
  return <Theme recipe="product" scheme={dark ? 'dark' : 'light'} wildness={wildness} className="records-page">
    <LegacyNav dark={dark} onDark={setDark}/>
    <Toast.Provider timeout={5500}>
      <Records />
      <Toast.Viewport closeLabel="关闭通知" />
    </Toast.Provider>
  </Theme>;
}
