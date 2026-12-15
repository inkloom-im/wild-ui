'use client';
import { useEffect, useRef, useState } from 'react';
import { Checkbox } from '../selection.js';
import { Collapsible } from '../collapsible.js';
import { Textarea } from '../textarea.js';
import { ControlSelect } from '../control-select.js';
import { Button } from '../button.js';
import { FilePicker } from '../file-picker.js';
import { useLocale } from '../locale.js';
import { StreamingMarkdown } from '../streaming-markdown.js';

export interface DocumentImage { name: string; src: string }
export function RichTextEditor({ value, onChange, label, images = [] }: {
  value: string; onChange: (markdown: string) => void; label: string; images?: readonly DocumentImage[];
}) {
  const en = useLocale() === 'en-US';
  const input = useRef<HTMLTextAreaElement>(null);
  const [preview, show] = useState(true);
  function insert(before: string, after = '', replacement?: string) {
    const el = input.current!;
    const start = el.selectionStart;
    const middle = replacement ?? value.slice(start,el.selectionEnd);
    onChange(value.slice(0,start) + before + middle + after + value.slice(el.selectionEnd));
    el.focus();
    requestAnimationFrame(() => el.setSelectionRange(start + before.length, start + before.length + middle.length));
  }
  const fence = String.fromCharCode(96).repeat(3);
  return <div className="rw-pro-stack">
    <div role="group" className="rw-pro-row" aria-label={label}>
      <Button variant="secondary" size="sm" onClick={() => insert('**','**')}>{en ? 'Bold' : '粗体'}</Button>
      <Button variant="secondary" size="sm" onClick={() => insert('*','*')}>{en ? 'Italic' : '斜体'}</Button>
      <Button variant="secondary" size="sm" onClick={() => insert('\n## ')}>{en ? 'Heading' : '标题'}</Button>
      <Button variant="secondary" size="sm" onClick={() => insert('\n'+fence+'\n','\n'+fence+'\n')}>{en ? 'Code' : '代码'}</Button>
      {images.map((image,i) => <Button variant="secondary" size="sm" key={i} onClick={() =>
        insert('\n','\n','![image](asset:' + i + ')')}>+ {image.name}</Button>)}
      <Button size="sm" aria-pressed={preview} onClick={() => show(!preview)}>{en ? 'Preview' : '预览'}</Button>
    </div>
    <div className="rw-pro-pair">
      <Textarea rows={10} value={value} aria-label={label} ref={input} onChange={e => onChange(e.target.value)}/>
      {preview && <div className="rw-pro-preview">{value.split(/^!\[image\]\(asset:(\d+)\)$/m).map((fragment,i) => {
        const asset = images[Number(fragment)];
        return i%2 ? asset && <img key={i} alt={asset.name} src={asset.src}/> :
          <StreamingMarkdown key={i} markdown={fragment}/>;
      })}</div>}
    </div>
  </div>;
}

export interface ManagedFile { id: string; folder: string; name: string; file: File }
function FilePreview({ item }: { item: ManagedFile }) {
  const en = useLocale() === 'en-US';
  const [text, set] = useState('');
  const image = /^image\/(png|jpeg|webp|gif)$/.test(item.file.type);
  useEffect(() => {
    let alive = true;
    const url = image ? URL.createObjectURL(item.file) : undefined;
    if (url) set(url);
    else if (/^(text\/|application\/json)/.test(item.file.type)) {
      item.file.slice(0,65536).text().then(content => { if (alive) set(content); }).catch(() => {});
    }
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [item.file,image]);
  return <div className="rw-pro-preview"><strong>{item.name} · {item.file.size} B</strong>
    {image && text ? <img src={text} alt={item.name}/> : <pre>{text || (en ? 'Preview unavailable' : '无可用预览')}</pre>}
  </div>;
}

function folderTree(folders:readonly string[], choose:(path:string)=>void, active:string, prefix=''):React.ReactNode{
  const names=new Set(folders.filter(x=>x.startsWith(prefix)).map(x=>x.slice(prefix.length).split('/')[0]).filter(Boolean));
  return <ul>{[...names].map(name=>{
    const path=prefix+name;
    const branch=folders.some(x=>x.startsWith(path+'/'));
    const button=folders.includes(path)?<Button size="sm" variant="quiet" aria-pressed={active===path}
      onClick={()=>choose(path)}>{branch?path:name}</Button>:null;
    return <li key={name}>{branch?<Collapsible.Root defaultOpen><Collapsible.Trigger>{name}</Collapsible.Trigger>
      <Collapsible.Panel>{button}{folderTree(folders,choose,active,path+'/')}</Collapsible.Panel>
    </Collapsible.Root>:button}</li>;
  })}</ul>;
}
export function FileManager({ folders, files, onChange }: {
  folders: readonly string[]; files: readonly ManagedFile[]; onChange: (next: ManagedFile[]) => void;
}) {
  const en = useLocale() === 'en-US';
  const [folder, open] = useState(folders[0]);
  const [ids, select] = useState<string[]>([]);
  const [id, view] = useState('');
  const items = files.filter(f => f.folder === folder);
  const current = items.find(f => f.id === id);
  return <div className="rw-pro-stack">
    <div className="rw-pro-row rw-file-tools">
      {folders.some(f=>f.includes('/')) ? folderTree(folders,name=>{ open(name); select([]); view(''); },folder) : folders.map(name => <Button key={name} size="sm" aria-pressed={folder === name}
        variant={folder === name ? 'primary' : 'secondary'} onClick={() => { open(name); select([]); view(''); }}>{name}</Button>)}
      <FilePicker label={en ? 'Add local files' : '添加本地文件'} multiple onSelect={picked => {
        const added = picked.map(file => ({ file, name: file.name, folder, id: crypto.randomUUID() }));
        onChange([...files,...added]);
        view(added[0].id);
      }}/>
    </div>
    {!!items.length && <div className="rw-pro-pair">
      <div>
        {items.map(f => <div className="rw-pro-row" key={f.id}>
          <Checkbox label="" checked={ids.includes(f.id)} aria-label={f.name}
            onChange={e => select(e.currentTarget.checked ? [...ids,f.id] : ids.filter(x => x !== f.id))}/>
          <Button variant="quiet" size="sm" aria-pressed={id === f.id} onClick={() => view(f.id)}>{f.name}</Button>
        </div>)}
        <ControlSelect disabled={!ids.length} value={null} label={en ? 'Move files' : '移动文件'}
          placeholder={(en ? 'Move selected' : '移动所选') + ' · ' + ids.length}
          options={folders.filter(name => name !== folder).map(name => ({value:name,label:name}))}
          onValueChange={destination => {
            if (!folders.includes(destination) || destination === folder) return;
            onChange(files.map(f => ids.includes(f.id) ? { ...f, folder: destination } : f));
            select([]); view('');
          }}/>
      </div>
      {current && <FilePreview key={current.id} item={current}/>}
    </div>}
  </div>;
}
