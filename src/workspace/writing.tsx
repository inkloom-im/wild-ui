'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../button.js';
import { Textarea } from '../textarea.js';
import { ThemedSelect } from '../themed-select.js';
import { useLocale } from '../locale.js';
import { RichMarkdown } from './format.js';

type Action = 'rewrite' | 'polish' | 'expand';
export type WritingProps = {
  value: string;
  label: string;
  onChange: (text: string) => void;
  mentions?: string[];
  draftKey?: string;
  upload?: (file: File) => Promise<string>;
  assist?: (text: string, action: Action, signal: AbortSignal) => Promise<string>;
};
/** Controlled Markdown editor with contextual commands, image drop, selection actions and local snapshots. */
export function WritingStudio({
  value,
  onChange,
  label,
  mentions = [],
  draftKey,
  assist,
  upload,
}: WritingProps) {
  const en = useLocale() === 'en-US',
    input = useRef<HTMLTextAreaElement>(null),
    file = useRef<HTMLInputElement>(null);
  const [selection, select] = useState([0, 0]),
    [versions, save] = useState([value]),
    [note, say] = useState(''),
    [busy, wait] = useState(false);
  const [draft, key] = useState<string>(),
    request = useRef<AbortController | null>(null);
  const [a, b] = selection,
    selected = value.slice(a, b),
    cmd = value.slice(0, a).match(/(?:^|\s)([@/][^\s]*)$/)?.[1];
  const buttons = [
    [en ? 'Heading' : '标题', '## '],
    [en ? 'List' : '列表', '- '],
    [en ? 'Quote' : '引用', '> '],
    [en ? 'Table' : '表格', '\n| A | B |\n| --- | --- |\n| 1 | 2 |\n'],
  ];
  const menu = cmd?.startsWith('@') ? mentions.map(m => [m, '@' + m + ' ']) : buttons;
  useEffect(() => {
    if (!draftKey) return;
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved !== null && saved !== value) save([saved, value]);
      key(draftKey);
    } catch {
      say('Storage unavailable');
    }
  }, [draftKey]);
  useEffect(() => {
    if (!draftKey || draft !== draftKey) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, value);
      } catch {
        say('Storage unavailable');
      }
    }, 500);
    return () => clearTimeout(t);
  }, [value, draft, draftKey]);
  useEffect(() => () => request.current?.abort(), []);
  function insert(text: string, start = a, end = b) {
    onChange(value.slice(0, start) + text + value.slice(end));
    const pos = start + text.length;
    select([pos, pos]);
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(pos, pos);
    });
  }
  async function apply(fn: (s: AbortSignal) => Promise<string>) {
    if (busy) return;
    const c = (request.current = new AbortController());
    wait(true);
    say('');
    try {
      const result = await fn(c.signal);
      if (c.signal.aborted) return;
      if (input.current?.value !== value) throw Error();
      save(v => [...v.slice(-19), value]);
      insert(result);
    } catch {
      if (!c.signal.aborted) say(en ? 'Content changed or request failed' : '内容已变化或处理失败');
    } finally {
      if (!c.signal.aborted) wait(false);
    }
  }
  function image(f?: File) {
    if (!f || !upload || !/^image\/(png|webp|jpeg|gif)$/.test(f?.type ?? '')) return;
    void apply(async () => {
      const src = await upload(f);
      if (!/^https?:\/\/[^\s()]+$/.test(src)) throw Error();
      return '\n![image](' + src + ')\n';
    });
  }
  return (
    <div className="rw-pro-stack">
      <div className="rw-pro-row">
        {buttons.map(([k, s]) => (
          <Button variant="outline" key={k} size="sm" onClick={() => insert(s + selected)}>
            {k}
          </Button>
        ))}
        {upload && (
          <>
            <input
              type="file"
              hidden
              ref={file}
              accept="image/png,image/jpeg,image/webp,image/gif"
              aria-label="Image"
              onChange={e => {
                image(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <Button size="sm" onClick={() => file.current?.click()}>
              {en ? 'Image' : '图片'}
            </Button>
          </>
        )}
        <Button size="sm" onClick={() => save(v => [...v.slice(-19), value])}>
          {en ? 'Snapshot' : '快照'}
        </Button>
        <ThemedSelect
          label={en ? 'Version' : '版本'}
          placeholder={en ? 'Restore' : '恢复版本'}
          value={null}
          options={versions.map((_, i) => ({ value: String(i), label: 'V' + (i + 1) }))}
          onValueChange={next => {
            if (next !== null && versions[+next] !== undefined) onChange(versions[+next]);
          }}
        />
      </div>
      <div className="rw-pro-pair">
        <div
          className="rw-pro-stack"
          onDragOver={e => {
            if (upload) e.preventDefault();
          }}
          onDrop={e => {
            if (upload) {
              e.preventDefault();
              image(e.dataTransfer.files[0]);
            }
          }}
        >
          {selected && (
            <div className="rw-floating rw-pro-row">
              <Button size="sm" onClick={() => insert('**' + selected + '**')}>
                {en ? 'Bold' : '加粗'}
              </Button>
              {assist &&
                (['rewrite', 'polish', 'expand'] as const).map((k, i) => (
                  <Button
                    key={k}
                    disabled={busy}
                    size="sm"
                    onClick={() => void apply(s => assist(selected, k, s))}
                  >
                    {en ? k : ['改写', '润色', '扩写'][i]}
                  </Button>
                ))}
            </div>
          )}
          <Textarea
            ref={input}
            aria-label={label}
            value={value}
            rows={14}
            placeholder="@ /"
            onSelect={e => select([e.currentTarget.selectionStart, e.currentTarget.selectionEnd])}
            onChange={e => {
              select([e.target.selectionStart, e.target.selectionEnd]);
              onChange(e.target.value);
            }}
          />
          {cmd && !selected && (
            <div className="rw-pro-row">
              {menu
                .filter(([k]) => k.includes(cmd.slice(1)))
                .map(([k, t]) => (
                  <Button key={k} size="sm" onClick={() => insert(t, a - cmd.length)}>
                    {k}
                  </Button>
                ))}
            </div>
          )}
        </div>
        <div className="rw-pro-preview">
          {value
            .split(/^!\[image\]\((https?:\/\/[^\s()]+)\)$/m)
            .map((s, i) =>
              i % 2 ? (
                <img key={i} referrerPolicy="no-referrer" alt="image" src={s} />
              ) : (
                <RichMarkdown key={i} source={s} />
              ),
            )}
        </div>
      </div>
      <span role="status">{busy ? '…' : note}</span>
    </div>
  );
}
