import { useSiteWildness } from './site-prefs';
import { LegacyNav, useLegacyTheme } from './legacy-nav';
import { useEffect, useRef, useState } from 'react';
import {
  AlertDialog, Button, Composer, Dialog, DiffView, Drawer, LocaleProvider, Queue,
  Textarea, Theme, useLocale, type ComposerDraft,
} from '../src';
import './editing.css';

const original = '船到渡口，雨停了。';
const revised = '船靠上渡口时，最后一滴雨落在缆绳上。';

function DraftEditor({ drawer = false }: { drawer?: boolean }) {
  const en = useLocale() === 'en-US';
  const Panel = drawer ? Drawer : Dialog;
  const [saved, save] = useState(original);
  const [draft, edit] = useState(saved);
  const [open, setOpen] = useState(false);
  const [confirm, ask] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saving' | 'failed'>('idle');
  const busy = status === 'saving';
  const input = useRef<HTMLTextAreaElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const title = drawer ? (en ? 'Edit in drawer' : '抽屉编辑') : (en ? 'Edit draft' : '编辑草稿');

  return <Panel.Root open={open} onOpenChange={(next, event) => {
    if (next) { edit(saved); setStatus('idle'); setOpen(true); return; }
    if (busy || confirm || draft !== saved) {
      event.cancel();
      if (!busy && !confirm) ask(true);
    } else setOpen(false);
  }}>
    <Panel.Trigger>{title}</Panel.Trigger>
    <Panel.Content className="ed-editor" initialFocus={input}>
      <Panel.Title>{title}</Panel.Title>
      <Panel.Description>{en ? 'Simulated save. Changes stay on this page.' : '模拟保存，内容只留在当前页面。'}</Panel.Description>
      <Textarea ref={input} aria-label={en ? 'Draft' : '草稿'} value={draft} rows={6} disabled={busy}
        onChange={e => edit(e.target.value)}/>
      <div role="status">{busy ? (en ? 'Waiting for a result' : '保存中') :
        status === 'failed' ? (en ? 'Save failed. Draft retained.' : '保存失败，已保留草稿。') : ''}</div>
      <div className="ed-actions site-control-row">
        <Panel.Close disabled={busy}>{en ? 'Close' : '关闭'}</Panel.Close>
        {busy ? <>
          <Button variant="secondary" onClick={() => setStatus('failed')}>{en ? 'Fail save' : '模拟失败'}</Button>
          <Button onClick={() => { save(draft); setStatus('idle'); setOpen(false); }}>{en ? 'Finish save' : '保存成功'}</Button>
        </> : <Button disabled={draft === saved} onClick={() => setStatus('saving')}>{en ? 'Save' : '保存'}</Button>}
      </div>
      <AlertDialog.Root open={confirm} onOpenChange={ask}>
        <AlertDialog.Content className="ed-editor" initialFocus={keep} finalFocus={input}>
          <AlertDialog.Title>{en ? 'Discard changes?' : '放弃修改？'}</AlertDialog.Title>
          <AlertDialog.Description>{en ? 'Your last saved draft will be kept.' : '关闭后只保留上次保存的内容。'}</AlertDialog.Description>
          <div className="ed-actions site-control-row">
            <Button ref={keep} onClick={() => ask(false)}>{en ? 'Keep editing' : '继续编辑'}</Button>
            <Button variant="danger" onClick={() => { ask(false); setOpen(false); }}>{en ? 'Discard' : '放弃修改'}</Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </Panel.Content>
  </Panel.Root>;
}

type Item = { id: string; draft: ComposerDraft };
function Session() {
  const en = useLocale() === 'en-US';
  const [draft, edit] = useState<ComposerDraft>({text:''});
  const [active, start] = useState<ComposerDraft | null>(null);
  const [queue, setQueue] = useState<Item[]>([]);
  const [interrupt, ask] = useState<ComposerDraft | null>(null);
  const [stopping, stop] = useState(false);
  const [paused, pause] = useState('');
  const serial = useRef(0);

  // Keep the old turn active until the mock host acknowledges the stop.
  useEffect(() => {
    if (!stopping || !interrupt) return;
    const timer = setTimeout(() => {
      start(interrupt); ask(null); stop(false); edit({text:''});
    }, 350);
    return () => clearTimeout(timer);
  }, [stopping, interrupt]);

  function next() {
    start(queue[0]?.draft ?? null);
    setQueue(queue.slice(1));
    pause('');
  }
  function hold(reason: string) { start(null); pause(reason); }
  function title(item: ComposerDraft) {
    return item.text || item.attachments?.[0]?.name || item.references?.[0]?.label || '';
  }
  const queued = queue.map(({id,draft: entry}) => ({
    id, state: 'queued' as const, title: title(entry),
    description: [...(entry.references ?? []).map(r => '@'+r.label), ...(entry.attachments ?? []).map(a => a.name)].join(' · '),
  }));
  return <section className="ed-panel">
    <h2>{en ? 'Writing queue' : '创作队列'}</h2>
    <p className="ed-status" role="status">{stopping ? (en ? 'Stopping…' : '正在停止…') : active ?
      (en ? 'Writing · ' : '生成中 · ') + title(active) : paused || (en ? 'Ready' : '等待输入')}</p>
    <Composer value={draft} onChange={edit} busy={!!active} disabled={stopping} sendDisabled={!!paused}
      label={en ? 'Instructions' : '创作指令'} placeholder={en ? 'Try @ or /review' : '输入指令，试试 @ 或 /review'}
      references={[{id:'port',label:en ? 'Harbour' : '渡口',content:original}]}
      commands={[{name:'review', label:en ? 'Show changes' : '查看差异',prompt:''},
        {name:'rewrite',label:en ? 'Rewrite' : '改写',prompt:en ? 'Rewrite ' : '请改写'}]}
      onCommandSelect={command => {
        if (command.name !== 'review') return false;
        document.getElementById('ed-review')?.focus();
        return true;
      }}
      onSend={item => { start(item); edit({text:''}); }}
      onStop={() => hold(en ? 'Stopped' : '已停止')}
      onEnqueue={item => {
        const entry = {id:String(++serial.current),draft:item};
        setQueue(q => [...q,entry]); edit({text:''});
      }}
      onInterruptRequest={ask}/>
    <div className="ed-actions site-control-row">
      {active && <>
        <Button disabled={stopping} onClick={next}>{en ? 'Complete' : '完成本轮'}</Button>
        <Button disabled={stopping} variant="secondary" onClick={() => hold(en ? 'Failed' : '生成失败')}>{en ? 'Fail' : '模拟失败'}</Button>
        <Button disabled={stopping} variant="secondary" onClick={() => hold(en ? 'Needs clarification' : '等待澄清')}>{en ? 'Clarify' : '请求澄清'}</Button>
      </>}
      {paused && <Button onClick={next}>{en ? 'Resolve and resume' : '处理后继续'}</Button>}
    </div>
    <Queue items={queued} title={en ? 'Queued' : '待发送'} renderActions={item =>
      <Button size="sm" variant="quiet" onClick={() => setQueue(q => q.filter(entry => entry.id !== item.id))}>{en ? 'Remove' : '移除'}</Button>}/>
    <AlertDialog.Root open={!!interrupt && !stopping} onOpenChange={open => { if (!open && !stopping) ask(null); }}>
      <AlertDialog.Content className="ed-editor">
        <AlertDialog.Title>{en ? 'Interrupt this turn?' : '中断当前生成？'}</AlertDialog.Title>
        <AlertDialog.Description>{en ? 'Queued drafts will be kept.' : '停止当前生成后发送新指令，保留队列。'}</AlertDialog.Description>
        <div className="ed-actions site-control-row">
          <Button variant="secondary" onClick={() => ask(null)}>{en ? 'Cancel' : '取消'}</Button>
          <Button onClick={() => stop(true)}>{en ? 'Interrupt now' : '确认插话'}</Button>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Root>
  </section>;
}

export default function Editing() {
  const wildness = useSiteWildness();
  const [en, english] = useState(false);
  const [dark, night] = useLegacyTheme();
  return <LocaleProvider locale={en?'en-US':'zh-CN'}>
    <Theme recipe="product" className="ed-page" scheme={dark?'dark':'light'} wildness={wildness}>
      <LegacyNav en={en}>
          <Button size="sm" variant="secondary" onClick={() => english(!en)}>{en ? '中文' : 'English'}</Button>
          <Button size="sm" variant="secondary" onClick={() => night(!dark)}>{dark ? (en ? 'Light' : '浅色') : (en ? 'Dark' : '深色')}</Button>
      </LegacyNav>
      <main className="ed-main">
        <h1>{en ? 'Draft review' : '稿件审阅'}</h1>
        <p>{en ? 'Send a prompt, queue another, then finish the first turn. All actions run locally.' : '先发送一条指令，再把下一条排进队列，点击“完成本轮”查看接续。所有操作均在本地模拟。'}</p>
        <div className="ed-grid">
          <Session/>
          <section className="ed-panel">
            <h2 id="ed-review" tabIndex={-1}>{en ? 'Read-only preview' : '只读预览'}</h2>
            <DiffView kind="text" before={original} after={revised} readOnly/>
            <p>{en ? 'Edit a draft to try the close confirmation.' : '修改草稿后尝试关闭，体验未保存保护。'}</p>
            <div className="ed-actions site-control-row"><DraftEditor/><DraftEditor drawer/></div>
          </section>
        </div>
      </main>
    </Theme>
  </LocaleProvider>;
}
