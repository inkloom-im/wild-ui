import { useEffect, useRef, useState } from 'react';
import { Button, Input, LocaleProvider, Textarea, Theme, WildIcon } from '../src';
import { saveSiteTheme, useSiteTheme } from './site-prefs';
import { Harbour } from './product-art';
import { ProductAssistant } from './product-assistant';
import { ProductDesk } from './product-desk';
import './product-scenes.css';

const tools = [
  { id: 'tiles', name: '九宫格切图', note: '一张图切成九张，按顺序发布。', category: '图像', icon: 'grid', action: '预览切分', result: '九张切分预览' },
  { id: 'clean', name: '段落清理', note: '删除空行和段落首尾空格。', category: '文本', icon: 'file', action: '清理段落', result: '段落已整理' },
  { id: 'palette', name: '提取配色', note: '从矢量插画中提取一组常用色。', category: '图像', icon: 'eye', action: '查看配色', result: '5 个主题色' },
  { id: 'count', name: '字数统计', note: '统计字数、段落和预计阅读时间。', category: '文本', icon: 'edit', action: '统计字数', result: '已完成统计' },
  { id: 'cover', name: '方形封面', note: '从横图中裁出正方形封面。', category: '图像', icon: 'expand', action: '预览裁切', result: '正方形 · 1:1' },
  { id: 'line', name: '逐行编号', note: '逐行编号，跳过空行。', category: '文本', icon: 'drag', action: '添加序号', result: '已添加序号' },
] as const;

type Tool = typeof tools[number];
const categories = ['全部', '图像', '文本', '已收藏'] as const;
const sample = '  邻海公路的尽头有一座小灯塔。\n\n  我们在天黑前赶到了那里。\n远处的船开了灯。';

function formatText(tool: Tool, input: string) {
  const lines = input.split('\n').map(line => line.trim()).filter(Boolean);
  if (tool.id === 'line') return lines.map((line, index) => String(index + 1).padStart(2, '0') + '  ' + line).join('\n');
  if (tool.id === 'count') {
    const count = Array.from(input.replace(/\s/g, '')).length;
    return count + ' 字（不计空白） · ' + lines.length + ' 段 · 约 ' + Math.ceil(count / 300) + ' 分钟';
  }
  return lines.join('\n');
}

function Star({ filled }: { filled: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"
    fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round">
    <path d="m12 3 3.1 5.8 6.5 1-4.7 4.6 1.1 6.4-6-3-6 3 1.1-6.4-4.7-4.6 6.5-1Z"/>
  </svg>;
}

function ToolDetail({ tool, back, text, onText }: {
  tool: Tool; back: () => void; text: string; onText: (next: string) => void;
}) {
  const [applied, setApplied] = useState(false);
  const image = tool.category === '图像';
  return <section className="pd-detail" aria-labelledby="pd-tool-title">
    <Button variant="ghost" className="pd-return" onClick={back}><WildIcon name="back"/> 返回目录</Button>
    <div className="pd-specimen">
      {image ? <Harbour tool={tool.id} transformed={applied}/> :
        <Textarea aria-label="待处理文本" placeholder="粘贴一段文字…" value={text} rows={6}
          onChange={event => { onText(event.currentTarget.value); setApplied(false); }}/>}
      <div className="pd-meta"><span>{image ? '示例素材 / 海湾' : '可编辑示例'}</span>
        <span role="status">{applied ? tool.result : '本地预览'}</span></div>
    </div>
    <h2 id="pd-tool-title">{tool.name}</h2>
    <p>{tool.note}</p>
    {applied && !image && <output>{formatText(tool, text)}</output>}
    <Button disabled={!image && !text.trim()} onClick={() => setApplied(!applied)}>
      {applied ? '返回原稿' : tool.action} <WildIcon name={applied ? 'undo' : 'next'}/>
    </Button>
  </section>;
}

function ToolDirectory() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<typeof categories[number]>('全部');
  const [saved, setSaved] = useState<string[]>(['clean', 'count']);
  const [selected, setSelected] = useState<Tool>(tools[0]);
  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState(sample);
  const page = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const visible = tools.filter(tool => (category === '全部' || (category === '已收藏' ? saved.includes(tool.id) :
    category === tool.category)) && (tool.name + tool.note + tool.category).includes(query.trim()));
  const current = visible.find(tool => tool === selected) ?? visible[0];

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    const root = page.current;
    if (root && getComputedStyle(root.querySelector('.pd-directory')!).display === 'none') {
      root.querySelector<HTMLButtonElement>('.pd-return')?.focus();
    } else if (!expanded) root?.querySelector<HTMLButtonElement>('.pd-item[aria-pressed=true]')?.focus();
  }, [expanded]);

  return <main ref={page} className="pd-tools" data-expanded={!!current && expanded}>
    <div className="pd-directory">
      <div className="pd-heading">
        <h1>创作工具</h1>
        <label className="pd-search">
          <WildIcon name="search" size={20}/>
          <Input type="search" aria-label="搜索工具" placeholder="搜索工具或用途" value={query}
            onChange={event => setQuery(event.currentTarget.value)}/>
        </label>
      </div>
      <div className="pd-filters" role="group" aria-label="工具分类">
        {categories.map(label => <Button key={label} variant="ghost" aria-pressed={category === label}
          onClick={() => setCategory(label)}>{label}</Button>)}
        <span role="status">{visible.length} 项</span>
      </div>
      <div className="pd-list">
        {visible.map(tool => {
          const starred = saved.includes(tool.id);
          return <div key={tool.id} className="pd-row" data-selected={current === tool}>
            <Button className="pd-item" variant="ghost" aria-pressed={current === tool}
              onClick={() => {
                setSelected(tool);
                if (window.matchMedia('(max-width: 47rem)').matches) setExpanded(true);
              }}>
              <span className="pd-tile" data-kind={tool.category}><WildIcon name={tool.icon} size={20}/></span>
              <span><strong>{tool.name}</strong><span>{tool.note}</span></span>
              <svg viewBox="0 0 20 20" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m7 4 6 6-6 6"/>
              </svg>
            </Button>
            <Button variant="ghost" size="icon" aria-label={'收藏' + tool.name} aria-pressed={starred}
              onClick={() => setSaved(starred ? saved.filter(id => id !== tool.id) : [...saved, tool.id])}>
              <Star filled={starred}/>
            </Button>
          </div>;
        })}
        {!visible.length && <div className="pd-empty">
          <p>{category === '已收藏' && !query ? '点工具旁的星号，就能在这里找到它。' : '没有找到匹配的工具。'}</p>
          <Button variant="outline" onClick={() => { setQuery(''); setCategory('全部'); }}>查看全部工具</Button>
        </div>}
      </div>
    </div>
    {current && <ToolDetail key={current.id} tool={current} back={() => setExpanded(false)} text={text} onText={setText}/>}
  </main>;
}

export type ProductScene = 'tools' | 'assistant' | 'desk';
export function ProductScenes({ scene = 'tools', examplesHref = '#/examples' }: { scene?: ProductScene; examplesHref?: string }) {
  const scheme = useSiteTheme();
  const dark = scheme === 'dark';
  return <LocaleProvider locale="zh-CN"><Theme recipe="product" className="pd-scene" wildness="wild" scheme={scheme}>
    <div className="pd-mast">
      <nav aria-label="业务样板">
        <a className="pd-mark rw-nav-key" href={examplesHref} aria-label="返回 Wild UI 示例">
          <svg width="32" height="26" viewBox="0 0 32 26" fill="currentColor" aria-hidden="true">
            <path d="M0 2h6l3 13L14 2h4l4 13 4-13h6l-7 22h-6L16 13l-4 11H6Z"/>
          </svg><span>Wild UI</span>
        </a>
        <a className="rw-nav-key" href="#/patterns/product/tools" aria-current={scene === 'tools' ? 'page' : undefined}>工具目录</a>
        <a className="rw-nav-key" href="#/patterns/product/assistant" aria-current={scene === 'assistant' ? 'page' : undefined} aria-label="助手工作台">助手<span>工作台</span></a>
        <a className="rw-nav-key" href="#/patterns/product/desk" aria-current={scene === 'desk' ? 'page' : undefined}>选题管理</a>
        <Button size="icon" variant="ghost" aria-label={dark ? '切换至浅色' : '切换至深色'}
          onClick={() => saveSiteTheme(dark ? 'light' : 'dark')}>
          <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9"/><path d="M12 3v18A9 9 0 0 0 12 3" fill="currentColor"/>
          </svg>
        </Button>
      </nav>
    </div>
    {/* Keep local drafts and filters while comparing layouts. */}
    <div hidden={scene !== 'tools'}><ToolDirectory/></div>
    <div hidden={scene !== 'assistant'}><ProductAssistant/></div>
    <ProductDesk active={scene === 'desk'}/>
  </Theme></LocaleProvider>;
}
export default ProductScenes;
