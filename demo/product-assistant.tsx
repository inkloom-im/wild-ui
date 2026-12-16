import { useEffect, useRef, useState } from 'react';
import { Button, Composer, Input, WildIcon, type ComposerDraft } from '../src';

type Turn = { prompt: string; answer: string };
type Thread = { id: string; title: string; turns: Turn[]; draft: ComposerDraft };
const starter = '把最后一班渡船展开成采访提纲。';
const threads: Thread[] = [
  { id: 'ferry', title: '城市夜班的三个选题', draft: { text: starter }, turns: [{
    prompt: '想做一期关于夜班的城市专栏。除了深夜食堂，还有哪些值得采访的地方？',
    answer: '去找那些把城市从今天交给明天的人。下面三个地方，从天黑到天亮可以连成一条线。',
  }] },
  { id: 'cover', title: '五月刊封面文案', draft: { text: '' }, turns: [{
    prompt: '封面主题是沿江慢行，想要一个短标题。', answer: '“沿江，走到没路。” 让读者先跟着走，再想知道路的尽头是什么。',
  }] },
  { id: 'garden', title: '屋顶花园采访准备', draft: { text: '' }, turns: [{
    prompt: '要采访一位种了十年番茄的邻居，怎么开场更自然？', answer: '请他带你看看最早种的那一盆。别急着开录音，先问一句：“这个架子也是你自己搭的吗？”',
  }] },
  { id: 'photos', title: '旧照片整理计划', draft: { text: '' }, turns: [{
    prompt: '街区照片很多，按年代很难排。', answer: '先按固定位置分组，例如渡口、邮局和菜场。每组挑出同一视角的两张，再依据招牌和公交路线推断年代。',
  }] },
  { id: 'podcast', title: '播客大纲 · 手艺人', draft: { text: '' }, turns: [{
    prompt: '想让听众听见手艺，开头怎么剪？', answer: '先留十秒木刨的声音。第二次刨过木面时，让师傅说说他如何听出木料已经刨平。',
  }] },
];
const leads = [
  ['22:40', '最后一班渡船', '问收缆人：谁总在开船前一分钟赶到？'],
  ['02:10', '花市卸货口', '跟一车鲜花，看它如何赶在早餐前进城。'],
  ['05:00', '公交车首发站', '听司机讲讲那些不用问站名的熟客。'],
];
const commands = [
  { name: 'outline', label: '采访提纲', prompt: starter },
  { name: 'brief', label: '会话摘要', prompt: '用一句话总结这次讨论。' },
];
const references = [{ id: 'notes', label: '渡口手记', content: '夜渡随船记录：码头的收缆人最后一个下船。' }];

function localReply(text: string, thread: Thread) {
  if (text.includes('渡船') && text.includes('提纲')) return '从船员的最后一个动作问起：\n一、什么时候知道今天不会再有人上船了？\n二、哪一次真的为乘客多等了一分钟？\n三、收好最后一根缆绳后，你怎么回家？';
  if (text.includes('总结') && thread.turns.length) return thread.turns.at(-1)!.answer.split('。')[0] + '。';
  return '这是本地交互示例，已将这条消息放入当前会话。未连接模型，也没有把内容发送到服务器。';
}

function Transcript({ thread }: { thread: Thread }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (thread.turns.length > 1 || thread.id.startsWith('new-')) end.current?.scrollIntoView({ block: 'nearest' });
  }, [thread.id, thread.turns.length]);
  return <div className="pd-log" role="log" aria-label="会话内容" tabIndex={0}>
    <div className="pd-messages">
      {!thread.turns.length && <h2>想先聊点什么？</h2>}
      {thread.turns.map((turn, index) => <div className="pd-turn" key={index}>
        <p className="pd-question"><span className="rw-sr-only">你：</span>{turn.prompt}</p>
        <section className="pd-answer">
          <h2><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true">
            <path d="M12 1v22M1 12h22M4 4l16 16M4 20 20 4"/>
          </svg>工作助手</h2>
          <p>{turn.answer}</p>
          {thread.id === 'ferry' && index === 0 && <ol>
            {leads.map(([time, title, story]) => <li key={time}>
              <time>{time}</time><div><strong>{title}</strong><p>{story}</p></div>
            </li>)}
          </ol>}
        </section>
      </div>)}
      <div ref={end}/>
    </div>
  </div>;
}

export function ProductAssistant() {
  const [items, setItems] = useState(threads);
  const [id, setId] = useState(threads[0].id);
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(false);
  const sequence = useRef(0);
  const railToggle = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const editor = useRef<HTMLElement>(null);
  const active = items.find(thread => thread.id === id)!;
  const shown = items.filter(thread => thread.title.includes(query.trim()));

  function select(next: string) {
    setId(next);
    setMenu(false);
    requestAnimationFrame(() => editor.current?.querySelector('textarea')?.focus());
  }
  function createThread() {
    const next = 'new-' + ++sequence.current;
    setItems([{ id: next, title: '新会话', turns: [], draft: { text: '' } }, ...items]);
    setQuery('');
    select(next);
  }
  function update(patch: Partial<Thread>) {
    setItems(previous => previous.map(thread => thread.id === id ? { ...thread, ...patch } : thread));
  }
  function send(draft: ComposerDraft) {
    const prompt = [draft.text, ...draft.references?.map(item => '@' + item.label) ?? [],
      ...draft.attachments?.map(item => item.name) ?? []].filter(Boolean).join('\n');
    const title = active.turns.length ? active.title : Array.from(prompt).slice(0, 18).join('');
    update({ title, draft: { text: '' }, turns: [...active.turns, { prompt, answer: localReply(prompt, active) }] });
  }
  function closeRail() {
    setMenu(false);
    requestAnimationFrame(() => railToggle.current?.focus());
  }
  useEffect(() => { if (menu) search.current?.focus(); }, [menu]);

  return <main className="pd-assistant" data-rail={menu}>
    <nav className="pd-rail" aria-label="会话目录" id="pd-rail"
      onKeyDown={event => { if (menu && event.key === 'Escape') closeRail(); }}>
      <div className="pd-rail-title"><strong>会话</strong>
        <Button variant="ghost" size="icon" aria-label="新建会话" onClick={createThread}><WildIcon name="add" size={20}/></Button>
        <Button variant="ghost" size="icon" aria-label="返回对话" className="pd-mobile" onClick={closeRail}><WildIcon name="close"/></Button>
      </div>
      <label className="pd-search"><WildIcon name="search"/>
        <Input type="search" ref={search} aria-label="搜索会话" placeholder="搜索会话"
          value={query} onChange={event => setQuery(event.currentTarget.value)}/>
      </label>
      {['今天', '过去七天'].map((label, group) => {
        const list = shown.filter(thread => Number(['photos', 'podcast'].includes(thread.id)) === group);
        return list.length ? <div key={label} className="pd-thread-group">
          <p>{label}</p>
          {list.map(thread => <Button variant="ghost" key={thread.id} aria-current={thread.id === id ? 'page' : undefined}
            onClick={() => select(thread.id)}>
            <WildIcon name="message" size={16}/><span>{thread.title}</span>
          </Button>)}
        </div> : null;
      })}
      {!shown.length && <p role="status">没有匹配的会话。</p>}
    </nav>
    <section className="pd-thread" ref={editor} aria-labelledby="pd-thread-title">
      <div className="pd-thread-head">
        <Button variant="ghost" className="pd-mobile" ref={railToggle} size="icon" aria-label="打开会话目录"
          aria-expanded={menu} aria-controls="pd-rail" onClick={() => setMenu(true)}>
          <WildIcon name="menu"/>
        </Button>
        <h1 id="pd-thread-title">{active.title}</h1>
        <span>本地示例</span>
      </div>
      <Transcript key={id} thread={active}/>
      <div className="pd-compose">
        <Composer key={id} references={references} commands={commands} label="给助手发消息"
          value={active.draft} onChange={draft => update({ draft })} onSend={send} placeholder="写下问题，或输入 / 选择指令"/>
      </div>
    </section>
  </main>;
}
