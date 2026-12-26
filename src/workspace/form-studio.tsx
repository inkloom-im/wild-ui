'use client';
import { useRef, useState, type ComponentProps } from 'react';
import { Button } from '../button.js';
import { Input } from '../input.js';
import { Textarea } from '../textarea.js';
import { ConfigForm, formSchema, type DesignerField } from '../suite/builder.js';
import { formTypes, type Formula } from './rules.js';
import { useLocale } from '../locale.js';
import { ControlSelect } from '../control-select.js';

const kinds = [
  'text',
  'date',
  'select',
  'phone',
  'ip',
  'number',
  'money',
  'percent',
  'list',
] as const;
type Layout = 'sections' | 'tabs' | 'steps';
const layouts: Record<Layout, readonly [string, string]> = {
  sections: ['分区', 'Sections'],
  tabs: ['标签页', 'Tabs'],
  steps: ['步骤', 'Steps'],
};
/** Drag fields from a palette, configure safe rules, version the schema and preview the live form. */
export function FormStudio({
  initial,
  loadOptions,
  onSubmit,
  validate,
  onChange,
}: { initial: DesignerField[]; onChange?: (fields: DesignerField[]) => void } & Pick<
  ComponentProps<typeof ConfigForm>,
  'loadOptions' | 'validate' | 'onSubmit'
>) {
  const en = useLocale() === 'en-US';
  const [fields, set] = useState(initial),
    [index, pick] = useState(0),
    [versions, record] = useState([{ id: 1, fields: initial }]);
  const [activeVersion, selectVersion] = useState<number | null>(1);
  const [text, write] = useState(''),
    [note, say] = useState(''),
    [layout, mode] = useState<Layout>('sections');
  const drag = useRef<number | DesignerField['format'] | null>(null);
  const field = fields[index],
    previous = fields.slice(0, index);
  function update(next: DesignerField[], i = index, version: number | null = null) {
    try {
      formSchema(next);
    } catch {
      say(en ? 'Check paths and earlier dependencies' : '请检查路径、重名或前置依赖');
      return;
    }
    set(next);
    selectVersion(version);
    pick(Math.max(0, Math.min(i, next.length - 1)));
    say('');
    onChange?.(next);
  }
  function patch(change: Partial<DesignerField>) {
    update(fields.map(f => (f === field ? { ...f, ...change } : f)));
  }
  function insert(kind: DesignerField['format'], at = fields.length, clone?: DesignerField) {
    const next = fields.slice();
    next.splice(at, 0, {
      title: kind + ' ' + (fields.length + 1),
      format: kind,
      ...clone,
      key: 'f' + crypto.randomUUID().slice(0, 8),
    });
    update(next, at);
  }
  function drop(at: number) {
    const origin = drag.current;
    drag.current = null;
    if (origin === null) return;
    if (typeof origin === 'string') insert(origin, at);
    else {
      const next = fields.slice();
      next.splice(at, 0, ...next.splice(origin, 1));
      update(next, at);
    }
  }
  function options(
    label: string,
    value: string | undefined,
    keys: string[],
    change: (key: string) => void,
    empty = true,
  ) {
    const choices = [
      ...(empty ? [{ value: '', label: '—' }] : []),
      ...keys.map(k => ({ value: k, label: k })),
    ];
    return (
      <label>
        {label}
        <ControlSelect
          label={label}
          value={value ?? ''}
          onValueChange={change}
          placeholder="—"
          options={choices}
        />
      </label>
    );
  }
  const keys = previous.map(x => x.key),
    numbers = previous
      .filter(x => ['number', 'money', 'percent'].includes(x.format))
      .map(x => x.key);
  const rule = field?.formula;
  function saveVersion() {
    const id = (versions.at(-1)?.id ?? 0) + 1;
    record([...versions.slice(-19), { id, fields }]);
    selectVersion(id);
  }
  return (
    <div className="rw-pro-stack">
      <div className="rw-pro-row rw-form-studio-toolbar">
        <label className="rw-form-studio-layout">
          {en ? 'Layout' : '布局'}
          <ControlSelect
            label={en ? 'Layout' : '布局'}
            value={layout}
            options={(Object.keys(layouts) as Layout[]).map(key => ({
              value: key,
              label: layouts[key][en ? 1 : 0],
            }))}
            onValueChange={value => {
              if (value) mode(value as Layout);
            }}
          />
        </label>
        <Button variant="outline" onClick={saveVersion}>
          {en ? 'Save version' : '保存版本'}
        </Button>
        <div
          className="rw-form-studio-versions"
          role="group"
          aria-label={en ? 'Version history' : '历史版本'}
        >
          {versions.map(v => (
            <button
              type="button"
              key={v.id}
              className="rw-form-studio-version"
              aria-pressed={activeVersion === v.id}
              onClick={() => update(v.fields, 0, v.id)}
            >
              v{v.id}
            </button>
          ))}
        </div>
      </div>
      <div className="rw-designer">
        <aside className="rw-pro-stack">
          <strong>{en ? 'Palette' : '字段库'}</strong>
          {kinds.map(k => (
            <Button
              key={k}
              variant="outline"
              size="sm"
              draggable
              onDragStart={e => {
                drag.current = k;
                e.dataTransfer.setData('text/plain', k);
              }}
              onDragEnd={() => (drag.current = null)}
              onClick={() => insert(k)}
            >
              + {k}
            </Button>
          ))}
        </aside>
        <div
          className="rw-suite-panel"
          onDragOver={e => e.preventDefault()}
          onDrop={e => {
            e.preventDefault();
            drop(fields.length);
          }}
        >
          <strong>{en ? 'Canvas' : '表单画布'}</strong>
          <div className="rw-form-layout">
            {fields.map((f, i) => (
              <Button
                key={f.key}
                variant={index === i ? 'primary' : 'secondary'}
                onClick={() => pick(i)}
                style={{ gridColumn: f.span === 2 ? '1/-1' : undefined }}
                draggable
                onDragStart={e => {
                  drag.current = i;
                  e.dataTransfer.setData('text/plain', f.key);
                }}
                onDragEnd={() => (drag.current = null)}
                onDrop={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  drop(i);
                }}
              >
                {f.title}
                {f.required ? ' *' : ''}
              </Button>
            ))}
          </div>
        </div>
        {field && (
          <aside className="rw-pro-stack" key={index}>
            <strong>{en ? 'Properties' : '属性与规则'}</strong>
            <label>
              {en ? 'Label' : '标题'}
              <Input value={field.title} onChange={e => patch({ title: e.target.value })} />
            </label>
            <label>
              {en ? 'Path' : '路径'}
              <Input
                key={field.key}
                defaultValue={field.key}
                onBlur={e => patch({ key: e.target.value })}
              />
            </label>
            <label>
              {en ? 'Group' : '分组'}
              <Input
                value={field.section ?? ''}
                onChange={e => patch({ section: e.target.value })}
              />
            </label>
            {field.format === 'select' && (
              <label>
                {en ? 'Items' : '选项'}
                <Input
                  value={field.options?.join(',') ?? ''}
                  onChange={e =>
                    patch({ options: e.target.value ? e.target.value.split(',') : undefined })
                  }
                />
              </label>
            )}
            {field.format === 'select' && loadOptions && !field.options?.length && (
              <label>
                {en ? 'Remote source key' : '远程数据源键'}
                <Input
                  key={field.key + '-source'}
                  defaultValue={field.source}
                  placeholder="regions / models"
                  onBlur={e => patch({ source: e.target.value || undefined })}
                />
              </label>
            )}
            {field.format === 'list' && (
              <label>
                {en ? 'Item fields' : '对象子字段'}
                <Input
                  key={field.key}
                  defaultValue={field.itemFields?.map(p => p.key).join(',')}
                  onBlur={e =>
                    patch({
                      itemFields: e.target.value
                        .split(',')
                        .filter(Boolean)
                        .map(key => ({ key, title: key })),
                    })
                  }
                />
              </label>
            )}
            {options(en ? 'Show if' : '显示条件', field.depends, keys, key =>
              patch({ depends: key || undefined, equals: undefined }),
            )}
            {field.depends && (
              <Input
                aria-label={en ? 'Equals' : '等于'}
                placeholder={en ? 'Equals' : '等于'}
                value={field.equals ?? ''}
                onChange={e => patch({ equals: e.target.value || undefined })}
              />
            )}
            {options(en ? 'Must match' : '与字段一致', field.match, keys, k =>
              patch({ match: k || undefined }),
            )}
            {numbers.length > 0 && ['number', 'money', 'percent'].includes(field.format) && (
              <>
                {options(
                  en ? 'Calculate' : '计算',
                  rule?.op,
                  ['+', '-', '*', '/', 'min', 'max'],
                  op =>
                    patch({
                      computed: undefined,
                      formula: op
                        ? { left: numbers[0], right: numbers.at(-1)!, op: op as Formula['op'] }
                        : undefined,
                    }),
                )}
                {rule &&
                  (['left', 'right'] as const).map(key => (
                    <div key={key}>
                      {options(
                        key,
                        rule[key],
                        numbers,
                        value => patch({ formula: { ...rule, [key]: value } }),
                        false,
                      )}
                    </div>
                  ))}
              </>
            )}
            <div className="rw-pro-row">
              <Button
                variant="outline"
                size="sm"
                aria-pressed={!!field.required}
                onClick={() => patch({ required: !field.required })}
              >
                {en ? 'Required' : '必填'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                aria-pressed={field.span === 2}
                onClick={() => patch({ span: field.span === 2 ? 1 : 2 })}
              >
                {en ? 'Span' : '整行'}
              </Button>
              <Button
                variant="quiet"
                size="sm"
                disabled={!index}
                onClick={() => {
                  drag.current = index;
                  drop(index - 1);
                }}
              >
                {en ? 'Move up' : '上移'}
              </Button>
              <Button
                variant="quiet"
                size="sm"
                onClick={() => insert(field.format, index + 1, field)}
              >
                {en ? 'Duplicate' : '复制'}
              </Button>
              <Button
                variant="quiet"
                size="sm"
                onClick={() => update(fields.filter(x => x !== field))}
              >
                {en ? 'Remove' : '移除'}
              </Button>
            </div>
          </aside>
        )}
      </div>
      <span role="status">{note}</span>
      <div className="rw-pro-row">
        <Button
          variant="outline"
          onClick={() => write(JSON.stringify(formSchema(fields), null, 2))}
        >
          JSON Schema
        </Button>
        <Button variant="outline" onClick={() => write(formTypes(fields))}>
          TypeScript
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            write(
              'import { ConfigForm } from "wild-ui";\nimport type { ComponentProps } from "react";\nexport default function Editor(props: Omit<ComponentProps<typeof ConfigForm>,"fields">){return <ConfigForm {...props} fields={' +
                JSON.stringify(fields) +
                '} layout="' +
                layout +
                '"/>;}',
            )
          }
        >
          React TSX
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            try {
              const items = formSchema(JSON.parse(text));
              if (!Array.isArray(items)) throw Error();
              update(items, 0);
            } catch {
              say(en ? 'Invalid schema' : '无效配置');
            }
          }}
        >
          {en ? 'Import' : '导入配置'}
        </Button>
      </div>
      <Textarea
        value={text}
        rows={4}
        aria-label="Schema / TSX"
        onChange={e => write(e.target.value)}
      />
      <strong>{en ? 'Preview' : '运行预览'}</strong>
      <ConfigForm
        fields={fields}
        layout={layout}
        loadOptions={loadOptions}
        validate={validate}
        onSubmit={onSubmit}
      />
    </div>
  );
}
