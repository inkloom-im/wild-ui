'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Input } from '../input.js';
import { DateAwareInput } from '../date-entry.js';
import { validDay } from '../date-range.js';
import { Button } from '../button.js';
import { Textarea } from '../textarea.js';
import { useLocale } from '../locale.js';
import { FormList } from '../advanced/forms.js';
import { ControlSelect } from '../control-select.js';

const formats = [
  'text',
  'phone',
  'money',
  'percent',
  'ip',
  'number',
  'select',
  'date',
  'list',
] as const;
type Format = (typeof formats)[number];
import { calculate, verifyRule, type Formula } from '../workspace/rules.js';
export interface DesignerField {
  source?: string;
  formula?: Formula;
  match?: string;
  itemFields?: { key: string; title: string }[];
  key: string;
  title: string;
  format: Format;
  section?: string;
  span?: 1 | 2;
  required?: boolean;
  options?: string[];
  depends?: string;
  equals?: string;
  computed?: [string, string];
  readOnly?: boolean;
  private?: boolean;
}
type Item = { id: string; value: string; extras?: Record<string, string> };
type Value = string | Item[];
export type DesignerValues = Record<string, Value>;
const numeric = (f: Format) => ['money', 'percent', 'number'].includes(f);
function isKey(key: string) {
  return (
    typeof key === 'string' &&
    key.split('.').length <= 6 &&
    key.split('.').every(k => /^[a-zA-Z][\w-]{0,63}$/.test(k) && !(k in Object.prototype))
  );
}
export function validateEntry(kind: Format, value: string) {
  if (!value) return true;
  if (kind === 'ip')
    return (
      value.split('.').length === 4 &&
      value.split('.').every(x => /^(0|[1-9]\d{0,2})$/.test(x) && Number(x) < 256)
    );
  if (kind === 'phone') return /^\+?\d{7,15}$/.test(value.replace(/[ ()-]/g, ''));
  if (kind === 'money') return /^\d{1,12}(\.\d{1,2})?$/.test(value);
  if (kind === 'date') return validDay(value);
  if (numeric(kind))
    return (
      /^-?\d+(\.\d+)?$/.test(value) &&
      Number.isFinite(Number(value)) &&
      (kind !== 'percent' || (+value >= 0 && +value <= 100))
    );
  return true;
}
function checked(input: DesignerField[]) {
  if (!Array.isArray(input) || input.length > 100) throw Error('fields');
  const seen = new Set<string>();
  for (const f of input) {
    if (
      !isKey(f?.key) ||
      seen.has(f.key) ||
      !formats.includes(f.format) ||
      typeof f.title !== 'string' ||
      !f.title.trim() ||
      (f.source !== undefined &&
        (f.format !== 'select' ||
          typeof f.source !== 'string' ||
          !/^[a-z][\w-]{0,63}$/i.test(f.source))) ||
      (f.options !== undefined &&
        (!Array.isArray(f.options) || !f.options.every(x => typeof x === 'string'))) ||
      (f.depends !== undefined && !seen.has(f.depends)) ||
      (f.computed !== undefined &&
        (!Array.isArray(f.computed) ||
          f.computed.length !== 2 ||
          !f.computed.every(k => seen.has(k)))) ||
      (f.section !== undefined && typeof f.section !== 'string') ||
      (f.span !== undefined && ![1, 2].includes(f.span)) ||
      [f.required, f.readOnly, f.private].some(x => x !== undefined && typeof x !== 'boolean')
    )
      throw Error('Invalid field ' + f?.key);
    if (
      [...seen].some(k => f.key.startsWith(k + '.') || k.startsWith(f.key + '.')) ||
      (f.equals !== undefined && typeof f.equals !== 'string')
    )
      throw Error('Invalid path');
    verifyRule(f, seen);
    seen.add(f.key);
  }
  return input;
}
type Submitted = { [key: string]: Value | number | Submitted };
export function nested(entries: [string, Value | number][]) {
  const root: Submitted = {};
  for (const [key, v] of entries) {
    if (!isKey(key)) throw Error('Path');
    const parts = key.split('.'),
      last = parts.pop()!;
    let parent = root;
    for (const name of parts) parent = (parent[name] ??= {}) as Submitted;
    parent[last] = v;
  }
  return root;
}
interface Branch {
  type: 'object';
  required: string[];
  properties: Record<string, unknown>;
}
function branch(): Branch {
  return { type: 'object', required: [], properties: {} };
}
/** Convert the supported object schema subset to fields or export a JSON Schema with UI extensions. */
export function formSchema(input: unknown): DesignerField[] | Record<string, unknown> {
  if (Array.isArray(input)) {
    const fields = checked(input);
    const root = branch();
    for (const f of fields) {
      const path = f.key.split('.'),
        name = path.pop()!;
      let current = root;
      for (const part of path) {
        if (f.required && !current.required.includes(part)) current.required.push(part);
        current = (current.properties[part] ??= branch()) as Branch;
      }
      if (f.required) current.required.push(name);
      current.properties[name] = {
        title: f.title,
        type: numeric(f.format) ? 'number' : f.format === 'list' ? 'array' : 'string',
        ...(f.format === 'list'
          ? {
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  value: { type: 'string' },
                  ...(f.itemFields?.length
                    ? {
                        extras: {
                          type: 'object',
                          properties: Object.fromEntries(
                            f.itemFields.map(p => [p.key, { title: p.title, type: 'string' }]),
                          ),
                        },
                      }
                    : {}),
                },
              },
            }
          : {}),
        ...(f.format === 'date' ? { format: 'date' } : {}),
        ...(f.options?.length ? { enum: f.options } : {}),
        readOnly: !!f.readOnly,
        'x-wild': f,
      };
    }
    return { ...root };
  }
  const schema = input as {
    type: string;
    required?: string[];
    properties: Record<
      string,
      {
        type: string;
        title?: string;
        enum?: string[];
        format?: string;
        readOnly?: boolean;
        'x-wild'?: DesignerField;
      }
    >;
  };
  if (
    schema?.type !== 'object' ||
    !schema.properties ||
    typeof schema.properties !== 'object' ||
    Array.isArray(schema.properties) ||
    (schema.required !== undefined && !Array.isArray(schema.required))
  )
    throw Error('schema');
  function decode(obj: typeof schema, prefix = ''): DesignerField[] {
    if (
      !obj.properties ||
      typeof obj.properties !== 'object' ||
      Array.isArray(obj.properties) ||
      (obj.required !== undefined &&
        (!Array.isArray(obj.required) || obj.required.some(k => !Object.hasOwn(obj.properties, k))))
    )
      throw Error('Invalid schema');
    return Object.entries(obj.properties).flatMap(([name, v]): DesignerField[] => {
      const key = prefix + name;
      if (!isKey(key) || name.includes('.')) throw Error('Invalid path');
      if (v.type === 'object') return decode(v as unknown as typeof schema, key + '.');
      if (!['array', 'number', 'string', 'integer'].includes(v.type))
        throw Error('Unsupported type');
      const format: Format =
        v.type === 'array'
          ? 'list'
          : v.type === 'string'
            ? v.enum
              ? 'select'
              : v.format === 'date'
                ? 'date'
                : 'text'
            : 'number';
      return [
        {
          format,
          ...v['x-wild'],
          key,
          title: v.title ?? key,
          options: v.enum,
          required: obj.required?.includes(name),
          readOnly: v.readOnly,
        },
      ];
    });
  }
  return checked(decode(schema));
}

type Loader = (field: DesignerField, parent: string, signal: AbortSignal) => Promise<string[]>;
function Options({
  field,
  parent,
  value,
  choose,
  load,
  disabled,
  invalid,
}: {
  field: DesignerField;
  parent: string;
  value: string;
  choose: (v: string) => void;
  load?: Loader;
  disabled: boolean;
  invalid: boolean;
}) {
  const [items, set] = useState(field.options ?? []),
    [state, status] = useState(''),
    [retry, again] = useState(0);
  const en = useLocale() === 'en-US';
  const get = useRef(load);
  get.current = load;
  useEffect(() => {
    if (!get.current || field.options?.length) {
      set(field.options ?? []);
      status('');
      return;
    }
    const c = new AbortController();
    status('loading');
    set([]);
    Promise.resolve()
      .then(() => get.current!(field, parent, c.signal))
      .then(list => {
        if (!c.signal.aborted) {
          set(list);
          status('');
        }
      })
      .catch(() => {
        if (!c.signal.aborted) status('error');
      });
    return () => c.abort();
  }, [field.key, parent, retry, field.options, !!load]);
  const empty = state === 'loading' ? '…' : '—';
  return (
    <>
      <ControlSelect
        label={field.title}
        disabled={disabled || !!state}
        value={items.includes(value) ? value : ''}
        required={field.required}
        aria-invalid={invalid || undefined}
        placeholder={empty}
        onValueChange={choose}
        options={[
          { value: '', label: empty },
          ...Array.from(new Set(items), o => ({ value: o, label: o })).filter(o => o.value),
        ]}
      />
      {state === 'error' && (
        <Button variant="quiet" onClick={() => again(retry + 1)}>
          {en ? 'Retry' : '重试'}
        </Button>
      )}
    </>
  );
}
function safeDraft(fields: DesignerField[], value: DesignerValues) {
  const result: DesignerValues = {};
  for (const f of fields) {
    if (f.private || f.readOnly || f.computed || f.formula) continue;
    const x = value?.[f.key];
    if (f.format === 'list') {
      if (
        Array.isArray(x) &&
        x.every(v => typeof v?.id === 'string' && typeof v.value === 'string')
      )
        result[f.key] = x.map(({ id, value, extras }) => ({
          id,
          value,
          ...(f.itemFields?.length
            ? {
                extras: Object.fromEntries(
                  f.itemFields.map(p => [
                    p.key,
                    typeof extras?.[p.key] === 'string' ? extras[p.key] : '',
                  ]),
                ),
              }
            : {}),
        }));
    } else if (typeof x === 'string') result[f.key] = x;
  }
  return result;
}
/** Configurable two-column form with cancellable child lookups and opt-in, field-filtered drafts. */
export type FieldRenderer = (context: {
  field: DesignerField;
  value: string;
  disabled: boolean;
  invalid: boolean;
  change: (value: string) => void;
}) => ReactNode;
/** Configurable form with versioned drafts and cancellable validation. */
export function ConfigForm({
  renderers,
  migrateDraft,
  validateChange,
  fields,
  initial = {},
  draftKey,
  loadOptions,
  onSubmit,
  access,
  validate,
  layout,
  stepped = false,
}: {
  renderers?: Record<string, FieldRenderer>;
  migrateDraft?: (oldSchema: string, values: unknown) => DesignerValues;
  validateChange?: (
    values: DesignerValues,
    signal: AbortSignal,
  ) => Promise<{ key: string; message: string } | undefined>;
  fields: DesignerField[];
  initial?: DesignerValues;
  draftKey?: string;
  loadOptions?: Loader;
  layout?: 'sections' | 'steps' | 'tabs';
  stepped?: boolean;
  validate?: (
    values: Submitted,
    signal: AbortSignal,
  ) => Promise<{ key: string; message: string } | undefined>;
  access?: (key: string) => 'hidden' | 'read' | 'edit';
  onSubmit: (value: Submitted) => void | Promise<void>;
}) {
  checked(fields);
  return (
    <Editor
      key={draftKey ?? ''}
      {...{
        renderers,
        migrateDraft,
        validateChange,
        fields,
        initial,
        draftKey,
        loadOptions,
        onSubmit,
        access,
        validate,
        layout,
        stepped,
      }}
    />
  );
}
function Editor({
  renderers,
  migrateDraft,
  validateChange,
  fields,
  initial = {},
  draftKey,
  loadOptions,
  onSubmit,
  access,
  validate,
  layout,
  stepped,
}: Parameters<typeof ConfigForm>[0]) {
  const en = useLocale() === 'en-US';
  const [values, set] = useState(initial),
    [dirty, flag] = useState(false),
    [step, go] = useState(0),
    [busy, lock] = useState(false);
  const [note, say] = useState(''),
    [conflict, warn] = useState(false),
    [error, mark] = useState('');
  const check = useRef<AbortController | null>(null);
  const signature = JSON.stringify(fields);
  useEffect(
    () => () => {
      check.current?.abort();
      lock(false);
    },
    [signature],
  );
  const allowed = fields.filter(f => !access || access(f.key) === 'edit');
  const visible: DesignerField[] = [],
    result: DesignerValues = {};
  for (const f of fields) {
    if (
      access?.(f.key) === 'hidden' ||
      (f.depends &&
        (!result[f.depends] || (f.equals !== undefined && result[f.depends] !== f.equals)))
    )
      continue;
    visible.push(f);
    const rule = f.formula;
    result[f.key] = rule
      ? String(calculate(rule.op, Number(result[rule.left]), Number(result[rule.right])) ?? '')
      : f.computed
        ? String(Number(result[f.computed[0]] || 0) * Number(result[f.computed[1]] || 0))
        : (values[f.key] ?? (f.format === 'list' ? [] : ''));
  }
  const sections = [...new Set(visible.map(f => f.section || '·'))];
  stepped = layout ? layout === 'steps' : stepped;
  const current = Math.max(0, Math.min(step, sections.length - 1));
  const eligible = visible.filter(f => allowed.includes(f));
  const draft = JSON.stringify({ signature, values: safeDraft(eligible, result) });
  function restore() {
    if (!draftKey) return;
    try {
      const data = JSON.parse(localStorage.getItem(draftKey) ?? 'null');
      if (data?.signature === signature) set({ ...initial, ...safeDraft(allowed, data.values) });
      else if (!data) set(initial);
      else if (migrateDraft && typeof data.signature === 'string') {
        set({ ...initial, ...safeDraft(allowed, migrateDraft(data.signature, data.values)) });
        say(en ? 'Draft migrated' : '草稿已迁移');
      } else say(en ? 'Draft version mismatch' : '草稿版本不同');
      flag(false);
      warn(false);
      go(0);
    } catch {
      say(en ? 'Draft unavailable' : '草稿不可用');
    }
  }
  useEffect(() => {
    if (!draftKey) return;
    restore();
    const listen = (e: StorageEvent) => {
      if (e.key === draftKey) warn(true);
    };
    window.addEventListener('storage', listen);
    return () => window.removeEventListener('storage', listen);
  }, [draftKey, signature]);
  useEffect(() => {
    if (!dirty || conflict || !draftKey || busy) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, draft);
        say(en ? 'Draft saved' : '草稿已保存');
      } catch {
        say(en ? 'Cannot save draft' : '草稿保存失败');
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [dirty, draft, conflict, draftKey, busy]);
  const validator = useRef(validateChange);
  validator.current = validateChange;
  const [hint, advise] = useState('');
  useEffect(() => {
    advise('');
    if (!dirty || busy || !validator.current) return;
    const c = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const issue = await validator.current?.(result, c.signal);
        if (!c.signal.aborted) advise(issue?.message ?? '');
      } catch {
        if (!c.signal.aborted) advise(en ? 'Validation unavailable' : '校验暂不可用');
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      c.abort();
    };
  }, [dirty, busy, values, signature, !!validateChange, en]);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!error) return;
    const el = Array.from(
      form.current?.querySelectorAll<HTMLElement>('[data-wild-field]') ?? [],
    ).find(n => n.dataset.wildField === error);
    const panel = el?.closest('details');
    if (panel) panel.open = true;
    el?.querySelector<HTMLElement>('input,textarea,select,button,[tabindex]')?.focus();
  }, [error, note, busy]);
  function update(key: string, value: Value) {
    const next = { ...values, [key]: value },
      invalid = new Set([key]);
    for (const f of fields)
      if (f.depends && invalid.has(f.depends)) {
        delete next[f.key];
        invalid.add(f.key);
      }
    set(next);
    flag(true);
    say('');
    mark('');
  }
  async function submit() {
    if (busy || conflict) return;
    const last = !stepped || current === sections.length - 1;
    for (const f of visible) {
      if (!last && sections[current] !== (f.section || '·')) continue;
      const v = result[f.key];
      if (f.readOnly || !allowed.includes(f)) continue;
      if (
        (f.match !== undefined && v !== result[f.match]) ||
        (f.formula && v === '') ||
        (f.required && (!v.length || (typeof v === 'string' && !v.trim()))) ||
        (typeof v === 'string' &&
          (!validateEntry(f.format, v) || !!(v && f.options?.length && !f.options.includes(v))))
      ) {
        go(sections.indexOf(f.section || '·'));
        mark(f.key);
        say(f.title + (en ? ' · Invalid' : ' · 请检查输入'));
        return;
      }
    }
    if (!last) {
      go(current + 1);
      return;
    }
    const controller = new AbortController();
    check.current = controller;
    lock(true);
    try {
      for (const f of eligible) {
        if (loadOptions && f.format === 'select' && !f.options?.length && result[f.key]) {
          const list = await loadOptions(
            f,
            String(result[f.depends ?? ''] ?? ''),
            controller.signal,
          );
          controller.signal.throwIfAborted();
          if (!list.includes(String(result[f.key]))) {
            go(sections.indexOf(f.section || '·'));
            mark(f.key);
            say(f.title + (en ? ' · Choose again' : ' · 请重新选择'));
            return;
          }
        }
      }
      const submitted = nested(
        eligible
          .filter(f => !f.readOnly)
          .map(f => [
            f.key,
            numeric(f.format) && result[f.key] !== '' ? Number(result[f.key]) : result[f.key],
          ]),
      );
      const issue = await validate?.(submitted, controller.signal);
      controller.signal.throwIfAborted();
      if (issue) {
        const f = visible.find(f => f.key === issue.key);
        if (f) go(sections.indexOf(f.section || '·'));
        mark(issue.key);
        say(issue.message);
        return;
      }
      await onSubmit(submitted);
      controller.signal.throwIfAborted();
      flag(false);
      say(en ? 'Submitted' : '已提交');
      if (draftKey)
        try {
          localStorage.removeItem(draftKey);
        } catch {
          say(en ? 'Submitted, draft retained' : '已提交，草稿保留');
        }
    } catch {
      if (!controller.signal.aborted) say(en ? 'Submit failed' : '提交失败，请重试');
    } finally {
      if (check.current === controller) lock(false);
    }
  }
  return (
    <form
      noValidate
      ref={form}
      className="rw-pro-stack"
      onSubmit={e => {
        e.preventDefault();
        void submit();
      }}
    >
      {hint && <output>{hint}</output>}
      {conflict && (
        <div role="alert">
          {en ? 'Draft changed elsewhere' : '其他窗口修改了草稿'}
          <Button onClick={restore}>{en ? 'Reload' : '读取新草稿'}</Button>
          <Button
            variant="outline"
            onClick={() => {
              warn(false);
              flag(true);
            }}
          >
            {en ? 'Keep mine' : '保留当前'}
          </Button>
        </div>
      )}
      {layout === 'tabs' && (
        <div className="rw-pro-row">
          {sections.map((s, i) => (
            <Button
              key={s}
              disabled={busy}
              variant="outline"
              aria-pressed={i === current}
              onClick={() => go(i)}
            >
              {s}
            </Button>
          ))}
        </div>
      )}
      {sections.map((section, i) =>
        (stepped || layout === 'tabs') && i !== current ? null : (
          <details key={section} open className="rw-suite-panel">
            <summary className="rw-disclosure">
              {i + 1} · {section}
            </summary>
            <div className="rw-form-layout">
              {visible
                .filter(f => (f.section || '·') === section)
                .map(f => {
                  const v = result[f.key],
                    disabled =
                      busy ||
                      !!f.readOnly ||
                      !!f.computed ||
                      !!f.formula ||
                      access?.(f.key) === 'read';
                  const change = (value: Value) => update(f.key, value);
                  const render =
                    renderers && Object.hasOwn(renderers, f.key) ? renderers[f.key] : undefined;
                  return (
                    <div
                      key={f.key}
                      data-wild-field={f.key}
                      style={{ gridColumn: f.span === 2 ? '1/-1' : undefined }}
                    >
                      <span>
                        {f.title}
                        {f.required ? ' *' : ''}
                      </span>
                      {render && typeof v === 'string' ? (
                        render({
                          field: f,
                          value: v,
                          disabled,
                          invalid: f.key === error,
                          change: next => {
                            if (!disabled) change(next);
                          },
                        })
                      ) : f.format === 'list' ? (
                        <fieldset disabled={disabled}>
                          <FormList
                            label={f.title}
                            items={Array.isArray(v) ? v : []}
                            create={() => ({ id: crypto.randomUUID(), value: '' })}
                            identify={x => x.id}
                            onChange={change}
                            render={(x, set, i) => (
                              <div className="rw-pro-row">
                                <Input
                                  aria-label={f.title + (i + 1)}
                                  value={x.value}
                                  onChange={e => set({ ...x, value: e.target.value })}
                                />
                                {f.itemFields?.map(p => (
                                  <Input
                                    key={p.key}
                                    aria-label={p.title + (i + 1)}
                                    placeholder={p.title}
                                    value={x.extras?.[p.key] ?? ''}
                                    onChange={e =>
                                      set({
                                        ...x,
                                        extras: { ...x.extras, [p.key]: e.target.value },
                                      })
                                    }
                                  />
                                ))}
                              </div>
                            )}
                          />
                        </fieldset>
                      ) : f.format === 'select' ? (
                        <Options
                          field={f}
                          value={String(v)}
                          parent={String(result[f.depends ?? ''] ?? '')}
                          load={loadOptions}
                          choose={change}
                          disabled={disabled}
                          invalid={error === f.key}
                        />
                      ) : (
                        <DateAwareInput
                          label={f.title}
                          aria-required={f.required}
                          invalid={error === f.key}
                          readOnly={disabled}
                          type={
                            f.private
                              ? 'password'
                              : f.format === 'date'
                                ? 'date'
                                : f.format === 'phone'
                                  ? 'tel'
                                  : 'text'
                          }
                          inputMode={numeric(f.format) ? 'decimal' : undefined}
                          value={String(v)}
                          onValueChange={change}
                        />
                      )}
                    </div>
                  );
                })}
            </div>
          </details>
        ),
      )}
      <div className="rw-pro-row">
        {stepped && current > 0 && (
          <Button variant="outline" disabled={busy} onClick={() => go(current - 1)}>
            {en ? 'Back' : '返回'}
          </Button>
        )}
        <Button type="submit" disabled={busy || conflict} loading={busy}>
          {stepped && current < sections.length - 1
            ? en
              ? 'Next'
              : '下一步'
            : en
              ? 'Submit'
              : '提交'}
        </Button>
        <span role={error ? 'alert' : 'status'}>{note}</span>
      </div>
    </form>
  );
}

/** Reorder and configure fields, import/export the supported JSON Schema subset and generate JSX. */
export function FormDesigner({
  fields,
  onChange,
}: {
  fields: DesignerField[];
  onChange: (items: DesignerField[]) => void;
}) {
  const en = useLocale() === 'en-US';
  const [source, edit] = useState(''),
    [note, say] = useState('');
  const drag = useRef(-1);
  function update(next: DesignerField[]) {
    try {
      checked(next);
      onChange(next);
      say('');
    } catch {
      say(en ? 'Keep dependencies above their fields' : '依赖必须放在字段前面');
    }
  }
  function move(from: number, to: number) {
    if (from < 0 || to < 0 || to >= fields.length) return;
    const next = fields.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    update(next);
  }
  return (
    <div className="rw-pro-stack">
      {fields.map((f, i) => {
        const set = (patch: Partial<DesignerField>) =>
          update(fields.map(x => (x === f ? { ...x, ...patch } : x)));
        return (
          <div
            key={f.key}
            className="rw-pro-row"
            draggable
            onDragStart={e => {
              drag.current = i;
              e.dataTransfer.setData('text/plain', f.key);
            }}
            onDragEnd={() => (drag.current = -1)}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              move(drag.current, i);
            }}
          >
            <Input
              aria-label={'Label ' + f.key}
              value={f.title}
              onChange={e => set({ title: e.target.value })}
            />
            <ControlSelect
              label={'Format ' + f.key}
              value={f.format}
              options={formats.map(k => ({ value: k, label: k }))}
              onValueChange={format => {
                if (format)
                  set({
                    format: format as Format,
                    options: undefined,
                    computed: undefined,
                    formula: undefined,
                    itemFields: undefined,
                  });
              }}
            />
            <Input
              aria-label={'Section ' + f.key}
              value={f.section ?? ''}
              onChange={e => set({ section: e.target.value })}
            />
            <Button
              size="sm"
              variant="outline"
              aria-pressed={!!f.required}
              onClick={() => set({ required: !f.required })}
            >
              {en ? 'Required' : '必填'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              aria-pressed={!!f.readOnly}
              onClick={() => set({ readOnly: !f.readOnly })}
            >
              {en ? 'Read only' : '只读'}
            </Button>
            {f.format === 'select' && (
              <Input
                aria-label={'Options ' + f.key}
                placeholder={en ? 'Comma separated' : '选项用逗号分隔'}
                value={f.options?.join(',') ?? ''}
                onChange={e =>
                  set({ options: e.target.value ? e.target.value.split(',') : undefined })
                }
              />
            )}
            <Button
              size="sm"
              variant="outline"
              aria-pressed={f.span === 2}
              onClick={() => set({ span: f.span === 2 ? 1 : 2 })}
            >
              {en ? 'Full' : '整行'}
            </Button>
            <Button
              size="sm"
              variant="quiet"
              disabled={!i}
              onClick={() => move(i, i - 1)}
              aria-label={'Move ' + f.key}
            >
              ↑
            </Button>
            <Button size="sm" variant="quiet" onClick={() => update(fields.filter(x => x !== f))}>
              {en ? 'Remove' : '移除'}
            </Button>
          </div>
        );
      })}
      <div className="rw-pro-row">
        <Button
          onClick={() =>
            update([
              ...fields,
              { key: 'f' + crypto.randomUUID(), title: en ? 'Field' : '新字段', format: 'text' },
            ])
          }
        >
          {en ? 'Add field' : '新增字段'}
        </Button>
        <Button variant="outline" onClick={() => edit(JSON.stringify(formSchema(fields), null, 2))}>
          {en ? 'Export' : '导出 Schema'}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            try {
              const result = formSchema(JSON.parse(source));
              if (!Array.isArray(result)) throw Error();
              update(result);
            } catch {
              say(en ? 'Invalid schema' : '无法导入');
            }
          }}
        >
          {en ? 'Import' : '导入 Schema'}
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            edit(
              'import { ConfigForm } from "wild-ui";\nexport default function Editor({onSubmit,loadOptions}){return <ConfigForm loadOptions={loadOptions} fields={' +
                JSON.stringify(fields) +
                '} onSubmit={onSubmit} />;}',
            )
          }
        >
          {en ? 'Generate JSX' : '生成 JSX'}
        </Button>
      </div>
      <Textarea
        rows={6}
        aria-label="Schema / JSX"
        value={source}
        onChange={e => edit(e.target.value)}
      />
      <span role="status">{note}</span>
    </div>
  );
}
