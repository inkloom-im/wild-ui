'use client';
import { useEffect, useRef, useState, useId, type ReactNode } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '../button.js';
import { Collapsible } from '../collapsible.js';
import { Input } from '../input.js';
import { Popover } from '../popover.js';
import { DatePicker } from '../date-picker.js';
import { Dialog } from '../dialog.js';
import { Slider } from '../fields.js';
import { ThemedSelect } from '../themed-select.js';
import { useLocale } from '../locale.js';
import { contrastRatio, WildIcon } from '../suite/design.js';

type Choice = { id: string; label: string; detail?: string; icon?: ReactNode; disabled?: boolean };
type Controlled<T> = { label: string; value: T; onChange: (next: T) => void };
export function uniqueTags(items: string[], text: string, limit = 100) {
  return [
    ...new Set([...items, ...text.split(/[,，\n]/)].map(s => s.trim()).filter(Boolean)),
  ].slice(0, limit);
}
/** Delimited tag input with IME-aware Enter, paste and Backspace. */
export function TagInput({
  label,
  value,
  onChange,
  limit = 100,
}: Controlled<string[]> & { limit?: number }) {
  const [input, type] = useState(''),
    en = useLocale() === 'en-US';
  function add(s: string) {
    onChange(uniqueTags(value, s, limit));
    type('');
  }
  return (
    <div className="rw-pro-row" role="group" aria-label={label}>
      {value.map((s, i) => (
        <Button
          size="sm"
          variant="outline"
          key={s}
          aria-label={(en ? 'Remove ' : '移除') + s}
          onClick={() => onChange(value.filter((_, j) => i !== j))}
        >
          {s} ×
        </Button>
      ))}
      <Input
        aria-label={label}
        placeholder={label}
        value={input}
        onChange={e => type(e.target.value)}
        onPaste={e => {
          const text = e.clipboardData.getData('text/plain');
          if (/[,，\n]/.test(text)) {
            e.preventDefault();
            add(input + text);
          }
        }}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return;
          if (['Enter', ',', '，'].includes(e.key)) {
            e.preventDefault();
            add(input);
          }
          if (e.key === 'Backspace' && !input) onChange(value.slice(0, -1));
        }}
      />
    </div>
  );
}
/** Searchable multi-select with keyboard navigation, windowed options and cancellable remote lookup. */
export function MultiSelect({
  label,
  value,
  onChange,
  items,
  search,
  limit = Infinity,
}: Controlled<string[]> & {
  items: readonly Choice[];
  search?: (text: string, signal: AbortSignal) => Promise<Choice[]>;
  limit?: number;
}) {
  const [q, type] = useState(''),
    [remote, load] = useState<Choice[]>(),
    [state, status] = useState(''),
    [attempt, retry] = useState(0);
  const [active, pick] = useState(0),
    [start, move] = useState(0),
    [open, show] = useState(false);
  const list = useRef<HTMLDivElement>(null),
    known = useRef(new Map<string, string>());
  const en = useLocale() === 'en-US',
    id = useId(),
    get = useRef(search);
  get.current = search;
  const options = search
    ? (remote ?? [])
    : items.filter(x => x.label.toLowerCase().includes(q.toLowerCase()));
  useEffect(() => {
    if (!open) return;
    move(0);
    pick(0);
    if (list.current) list.current.scrollTop = 0;
    const fetch = get.current;
    if (!fetch) {
      status('');
      return;
    }
    const c = new AbortController();
    status('loading');
    load([]);
    const t = setTimeout(async () => {
      try {
        const result = await fetch(q, c.signal);
        if (!c.signal.aborted) {
          load(result);
          status('');
        }
      } catch {
        if (!c.signal.aborted) status('error');
      }
    }, 180);
    return () => {
      clearTimeout(t);
      c.abort();
    };
  }, [q, open, attempt, !!search]);
  function toggle(item?: Choice) {
    if (!item || item.disabled) return;
    known.current.set(item.id, item.label);
    if (value.includes(item.id)) onChange(value.filter(x => x !== item.id));
    else if (value.length < limit) onChange([...value, item.id]);
  }
  const first = Math.max(0, Math.min(start, options.length - 1));
  const name = (key: string) =>
    items.find(x => x.id === key)?.label ?? known.current.get(key) ?? key;
  return (
    <Popover.Root open={open} onOpenChange={show}>
      <Popover.Trigger>
        {label}
        {value.length
          ? ' · ' +
            value.slice(0, 2).map(name).join(', ') +
            (value.length > 2 ? ' +' + (value.length - 2) : '')
          : ''}{' '}
        ▾
      </Popover.Trigger>
      <Popover.Content className="rw-many">
        <Popover.Title>{label}</Popover.Title>
        <Input
          aria-label={en ? 'Find options' : '搜索选项'}
          autoFocus
          role="combobox"
          aria-expanded
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={
            options[active] && active >= first && active < first + 10
              ? id + '-' + active
              : undefined
          }
          value={q}
          onChange={e => type(e.target.value)}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === 'Enter') {
              e.preventDefault();
              toggle(options[active]);
            }
            if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
            e.preventDefault();
            const i = Math.max(
              0,
              Math.min(
                options.length - 1,
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? options.length - 1
                    : active + (e.key === 'ArrowUp' ? -1 : 1),
              ),
            );
            pick(i);
            if (list.current) list.current.scrollTop = Math.max(0, (i - 2) * 56);
          }}
        />
        <div
          role="listbox"
          aria-label={label}
          aria-multiselectable="true"
          id={id}
          ref={list}
          onScroll={e => move(Math.max(0, Math.floor(e.currentTarget.scrollTop / 56) - 2))}
          style={{ maxHeight: 280, overflow: 'auto' }}
        >
          <div style={{ height: options.length * 56, position: 'relative' }}>
            {options.slice(first, first + 10).map((item, n) => {
              const i = first + n,
                checked = value.includes(item.id);
              return (
                <div
                  key={item.id}
                  role="option"
                  id={id + '-' + i}
                  aria-selected={checked}
                  aria-disabled={item.disabled || (!checked && value.length >= limit)}
                  aria-posinset={i + 1}
                  aria-setsize={options.length}
                  data-active={i === active}
                  onClick={() => toggle(item)}
                  onMouseMove={() => pick(i)}
                  style={{ top: i * 56 }}
                >
                  {item.icon} {item.label} {checked ? '✓' : ''}
                  <small>{item.detail}</small>
                </div>
              );
            })}
          </div>
        </div>
        <div role="status">
          {state === 'loading' ? (
            '…'
          ) : state === 'error' ? (
            <Button onClick={() => retry(attempt + 1)}>{en ? 'Retry' : '重试'}</Button>
          ) : options.length ? (
            value.length + ' / ' + options.length
          ) : en ? (
            'No matches'
          ) : (
            '没有匹配项'
          )}
        </div>
        <Button variant="quiet" onClick={() => onChange([])}>
          {en ? 'Clear' : '清空'}
        </Button>
        <Popover.Close>{en ? 'Done' : '完成'}</Popover.Close>
      </Popover.Content>
    </Popover.Root>
  );
}
export type TreeChoice = Choice & { children?: TreeChoice[] };
/** Expandable hierarchy. Leaf selection closes the popover. */
export function TreeSelect({
  label,
  items,
  value,
  onChange,
}: Controlled<string> & { items: TreeChoice[] }) {
  const [open, show] = useState(false);
  let selected = label;
  function render(options: TreeChoice[]): ReactNode {
    return options.map(item => {
      if (item.id === value) selected = item.label;
      return item.children?.length ? (
        <Collapsible.Root key={item.id}>
          <Collapsible.Trigger>{item.label}</Collapsible.Trigger>
          <Collapsible.Panel keepMounted style={{ paddingInlineStart: 16 }}>
            {render(item.children)}
          </Collapsible.Panel>
        </Collapsible.Root>
      ) : (
        <Button
          key={item.id}
          variant="quiet"
          disabled={item.disabled}
          aria-pressed={value === item.id}
          onClick={() => {
            onChange(item.id);
            show(false);
          }}
        >
          {item.label}
        </Button>
      );
    });
  }
  const tree = render(items);
  return (
    <Popover.Root open={open} onOpenChange={show}>
      <Popover.Trigger>
        {label}
        {selected !== label ? ' · ' + selected : ''} ▾
      </Popover.Trigger>
      <Popover.Content>
        <Popover.Title>{label}</Popover.Title>
        {tree}
      </Popover.Content>
    </Popover.Root>
  );
}
/** Hue-independent RGB sliders, swatches and keyboard-editable hexadecimal value. */
export function ColorPicker({
  label,
  value,
  onChange,
  presets = [],
}: Controlled<string> & { presets?: string[] }) {
  const [draft, type] = useState(value),
    en = useLocale() === 'en-US';
  useEffect(() => type(value), [value]);
  const valid = (v: string) => /^#[\da-f]{6}$/i.test(v);
  const hex = valid(value) ? value : '#000000';
  const channels = hex
    .slice(1)
    .match(/../g)!
    .map(x => parseInt(x, 16));
  return (
    <fieldset className="rw-pro-stack">
      <legend>{label}</legend>
      <div className="rw-pro-row">
        <Input
          aria-label={label}
          value={draft}
          invalid={!valid(draft)}
          onChange={e => {
            type(e.target.value);
            if (valid(e.target.value)) onChange(e.target.value);
          }}
        />
        <span
          style={{
            background: hex,
            color: contrastRatio(hex, '#ffffff') >= 4.5 ? 'white' : 'black',
            padding: 10,
          }}
        >
          {hex}
        </span>
        {presets.filter(valid).map(c => (
          <Button key={c} size="sm" variant="outline" onClick={() => onChange(c)}>
            {c}
          </Button>
        ))}
      </div>
      <small>
        {en ? 'Contrast on white / black' : '白底 / 黑底对比度'}{' '}
        {contrastRatio(hex, '#ffffff').toFixed(2)} / {contrastRatio(hex, '#000000').toFixed(2)}
      </small>
      {channels.map((v, i) => (
        <Slider
          key={i}
          label={'RGB'[i] + ' · ' + v}
          min={0}
          max={255}
          value={v}
          onChange={e => {
            const next = channels.map((x, k) => (k === i ? +e.target.value : x));
            onChange('#' + next.map(x => x.toString(16).padStart(2, '0')).join(''));
          }}
        />
      ))}
    </fieldset>
  );
}
const digits = (n: number) => String(n).padStart(2, '0');
/** Local 24-hour time. No timezone conversion. */
export function TimePicker({
  label,
  value,
  onChange,
  step = 1,
}: Controlled<string> & { step?: number }) {
  const [h, m] = /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value.split(':') : ['00', '00'];
  const en = useLocale() === 'en-US';
  return (
    <div className="rw-pro-row" role="group" aria-label={label} data-rw-clock="">
      <strong>{label}</strong>
      {[h, m].map((v, i) => (
        <ThemedSelect
          key={i}
          label={label + ' ' + (i ? (en ? 'minute' : '分') : en ? 'hour' : '时')}
          value={v}
          options={Array.from({ length: i ? 60 : 24 }, (_, n) => digits(n))
            .filter(s => !i || s === v || +s % Math.max(1, Math.floor(step)) === 0)
            .map(s => ({ value: s, label: s }))}
          onValueChange={next => {
            if (next !== null) onChange(i ? h + ':' + next : next + ':' + m);
          }}
        />
      ))}
    </div>
  );
}
/** Combine the themed calendar with local time in YYYY-MM-DDTHH:mm format. */
export function DateTimePicker({ label, value, onChange }: Controlled<string>) {
  const en = useLocale() === 'en-US';
  const [day, time] = value.split('T'),
    [clock, set] = useState('00:00');
  return (
    <div className="rw-pro-row">
      <DatePicker
        label={label}
        value={day || null}
        onValueChange={d => onChange(d ? d + 'T' + (time || clock) : '')}
      />
      <TimePicker
        label={en ? 'Time' : '时间'}
        value={time || clock}
        onChange={v => {
          set(v);
          if (day) onChange(day + 'T' + v);
        }}
      />
    </div>
  );
}
/** Primary action with an adjacent disclosure for alternatives. */
export function SplitButton({
  label,
  onClick,
  items,
  onSelect,
}: {
  label: string;
  onClick: () => void;
  items: Choice[];
  onSelect: (key: string) => void;
}) {
  const [open, set] = useState(false),
    en = useLocale() === 'en-US';
  return (
    <div className="rw-pro-row">
      <Button onClick={onClick}>{label}</Button>
      <Popover.Root open={open} onOpenChange={set}>
        <Popover.Trigger aria-label={en ? 'More actions' : '更多操作'}>▾</Popover.Trigger>
        <Popover.Content>
          <Popover.Title>{label}</Popover.Title>
          {items.map(item => (
            <Button
              key={item.id}
              variant="quiet"
              disabled={item.disabled}
              onClick={() => {
                set(false);
                onSelect(item.id);
              }}
            >
              {item.label}
            </Button>
          ))}
        </Popover.Content>
      </Popover.Root>
    </div>
  );
}
/** Focus-managed tour. Hosts provide targets without evaluating selectors from user input. */
export function Tour({
  open,
  onOpenChange,
  steps,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  steps: { title: string; body: ReactNode; target?: () => HTMLElement | null }[];
}) {
  const [i, go] = useState(0),
    step = steps[i],
    en = useLocale() === 'en-US';
  useEffect(() => {
    if (!open) {
      go(0);
      return;
    }
    const el = step?.target?.();
    if (!el) return;
    el.scrollIntoView?.({ block: 'nearest' });
    el.setAttribute('data-rw-tour', '');
    return () => el.removeAttribute('data-rw-tour');
  }, [open, i, step]);
  if (!step) return null;
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Content>
        <Dialog.Title>
          {step.title} · {i + 1}/{steps.length}
        </Dialog.Title>
        <Dialog.Description>{step.body}</Dialog.Description>
        <div className="rw-pro-row">
          <Button disabled={!i} variant="outline" onClick={() => go(i - 1)}>
            {en ? 'Back' : '上一步'}
          </Button>
          <Button onClick={() => (i === steps.length - 1 ? onOpenChange(false) : go(i + 1))}>
            {i === steps.length - 1 ? (en ? 'Finish' : '完成') : en ? 'Next' : '下一步'}
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
/** Decorative repeated text overlay. */
export function Watermark({ children, text }: { children: ReactNode; text: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <div style={{ position: 'relative' }}>
      {children}
      <svg
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          width: '100%',
          height: '100%',
          opacity: 0.14,
        }}
      >
        <defs>
          <pattern id={id} patternUnits="userSpaceOnUse" width="185" height="110">
            <text x="18" y="85" transform="rotate(-22 18 85)" fill="currentColor">
              {text.slice(0, 32)}
            </text>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={'url(#' + id + ')'} />
      </svg>
    </div>
  );
}
/** Scannable vector QR using a four-module quiet zone. */
export function QRCode({
  value,
  label,
  size = 144,
}: {
  value: string;
  label: string;
  size?: number;
}) {
  return new TextEncoder().encode(value).length <= 1200 ? (
    <QRCodeSVG
      value={value}
      title={label}
      role="img"
      aria-label={label}
      marginSize={4}
      level="M"
      size={size}
      style={{ maxWidth: '100%', height: 'auto' }}
    />
  ) : (
    <span role="alert">{label} · 1200 bytes max</span>
  );
}
/** Controlled input with optional adornments, reveal and clear buttons. */
export function InputActions({
  label,
  value,
  onChange,
  prefix,
  suffix,
  password,
}: Controlled<string> & { prefix?: ReactNode; suffix?: ReactNode; password?: boolean }) {
  const [show, set] = useState(false),
    en = useLocale() === 'en-US';
  return (
    <div className="rw-pro-row rw-input-actions">
      {prefix}
      <Input
        aria-label={label}
        type={password && !show ? 'password' : 'text'}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
      {suffix}
      {password && (
        <Button variant="outline" aria-pressed={show} onClick={() => set(!show)}>
          {en ? 'Reveal' : '显示'}
        </Button>
      )}
      <Button
        variant="quiet"
        aria-label={en ? 'Clear' : '清空'}
        disabled={!value}
        onClick={() => onChange('')}
      >
        <WildIcon name="close" />
      </Button>
    </div>
  );
}
