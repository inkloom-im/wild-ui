'use client';
import { ControlSelect } from '../control-select.js';
import {
  Component,
  createContext,
  useContext,
  useMemo,
  useState,
  useEffect,
  useRef,
  useId,
  type ReactNode,
} from 'react';
import { LocaleProvider, useLocale } from '../locale.js';
import { DesignProvider } from '../suite/design.js';
import { Button } from '../button.js';
import { Input } from '../input.js';
import { Textarea } from '../textarea.js';
import { DiffView } from '../diff-view.js';
import { createSystem, systemTokens, type SystemConfig } from './system.js';
import {
  createRegistry,
  reorder,
  type BlockDefinition,
  type Block,
  type Blueprint,
} from './blocks.js';
import { mergeText, type Channel } from './collaboration.js';
import { useSharedDocument } from './session.js';

export * from './core.js';
export { useSharedDocument } from './session.js';

const System = createContext<SystemConfig | undefined>(undefined);
export function useSystem() {
  const config = useContext(System);
  if (!config) throw Error('WildProvider required');
  return config;
}
export function WildProvider({
  system,
  children,
  className,
}: {
  system?: Partial<SystemConfig>;
  children: ReactNode;
  className?: string;
}) {
  const parent = useContext(System);
  const config = useMemo(() => createSystem({ ...parent, ...system }), [parent, system]);
  const [night, setNight] = useState(false);
  useEffect(() => {
    if (config.mode !== 'system' || !window.matchMedia) return;
    const media = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setNight(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, [config.mode]);
  const mode = config.mode === 'system' ? (night ? 'dark' : 'light') : config.mode;
  return (
    <System.Provider value={config}>
      <LocaleProvider locale={config.locale}>
        <DesignProvider
          className={className}
          data-rw-system="2"
          mode={mode}
          config={config[mode]}
          motion={config.motion}
          wildness={config.wildness}
          density={config.density}
          style={systemTokens(config, mode)}
        >
          {children}
        </DesignProvider>
      </LocaleProvider>
    </System.Provider>
  );
}
export type Plugin = BlockDefinition & { render: (props: { block: Block }) => ReactNode };
export type Registry = ReturnType<typeof createRegistry<Plugin>>;

export function SharedEditor({ label, channel }: { label: string; channel: Channel<string> }) {
  const en = useLocale() === 'en-US';
  const { session, error, change, save, saving, resolve, refresh } = useSharedDocument(
    channel,
    mergeText,
  );
  const input = useRef<HTMLTextAreaElement>(null);
  const [live, sync] = useState(true);
  const composing = useRef(false);
  useEffect(() => {
    if (!live || !session?.dirty || session.conflict || saving || error) return;
    const timer = setTimeout(() => {
      if (!composing.current) void save();
    }, 650);
    return () => clearTimeout(timer);
  }, [session, live, error, saving]);
  useEffect(() => {
    if (!session?.dirty) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, [session?.dirty]);
  return (
    <section className="rw-pro-stack" aria-label={label}>
      {error && (
        <p role="alert">
          {en ? 'Sync failed. Your edits remain local.' : '同步失败，编辑保留在当前窗口。'}
        </p>
      )}
      <div className="rw-pro-row">
        <Button variant="secondary" onClick={refresh} disabled={saving}>
          {en ? 'Reload' : '重新读取'}
        </Button>
        <Button variant="secondary" aria-pressed={live} onClick={() => sync(!live)}>
          {en ? 'Auto sync' : '自动同步'}
        </Button>
        <Button disabled={!session?.dirty || saving || !!session.conflict} onClick={save}>
          {en ? 'Save' : '保存文本'}
        </Button>
      </div>
      {session && (
        <>
          <output>
            V{session.base.version} · {session.base.author} ·{' '}
            {saving
              ? en
                ? 'Saving'
                : '保存中'
              : session.dirty
                ? en
                  ? 'Draft'
                  : '未提交'
                : en
                  ? 'Synced'
                  : '已同步'}
          </output>
          <Textarea
            ref={input}
            rows={9}
            aria-label={label}
            onCompositionStart={() => {
              composing.current = true;
            }}
            onCompositionEnd={e => {
              composing.current = false;
              change(e.currentTarget.value);
            }}
            value={session.draft}
            onChange={e => change(e.target.value)}
          />
          {session.conflict && (
            <div role="alert" className="rw-pro-stack">
              <strong>{en ? 'Overlapping edits' : '同一段发生冲突'}</strong>
              <DiffView kind="text" before={session.draft} after={session.conflict.value} />
              <div className="rw-pro-row">
                {(['remote', 'local'] as const).map(choice => (
                  <Button
                    key={choice}
                    variant="secondary"
                    onClick={() => {
                      if (choice === 'local') sync(false);
                      resolve(choice);
                      input.current?.focus();
                    }}
                  >
                    {choice === 'remote'
                      ? en
                        ? 'Read remote'
                        : '采用远端'
                      : en
                        ? 'Keep draft'
                        : '保留草稿'}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

class PluginBoundary extends Component<
  { children: ReactNode; label: string; retry: string; revision: Block },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(previous: Readonly<typeof this.props>) {
    if (
      this.state.failed &&
      JSON.stringify(this.props.revision) !== JSON.stringify(previous.revision)
    )
      this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? (
      <div role="alert">
        {this.props.label}
        <Button variant="secondary" onClick={() => this.setState({ failed: false })}>
          {this.props.retry}
        </Button>
      </div>
    ) : (
      this.props.children
    );
  }
}

export function BlueprintView({ registry, value }: { registry: Registry; value: Blueprint }) {
  const en = useLocale() === 'en-US';
  const plan = registry.parse(value);
  return (
    <div className="rw-v2-stage">
      <div className="rw-v2-grid">
        {plan.blocks.map(block => {
          const Render = registry.lookup(block.kind).render;
          return (
            <section
              key={block.kind + ':' + block.id}
              className="rw-v2-block rw-pro-stack"
              data-span={block.span}
            >
              <h3>{block.title}</h3>
              <PluginBoundary
                revision={block}
                label={en ? 'Block unavailable' : '区块无法显示'}
                retry={en ? 'Retry' : '重试'}
              >
                <Render block={block} />
              </PluginBoundary>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function StudioBuilder({
  registry,
  value,
  onChange,
}: {
  registry: Registry;
  value: Blueprint;
  onChange: (b: Blueprint) => void;
}) {
  const [id, select] = useState<string>(),
    [source, edit] = useState(''),
    [error, fail] = useState(false);
  const titleId = useId(),
    drag = useRef<string | null>(null),
    en = useLocale() === 'en-US';
  const plan = registry.parse(value);
  const active = plan.blocks.find(b => b.id === id) ?? plan.blocks[0],
    index = plan.blocks.indexOf(active);
  function patch(changes: Partial<Block>) {
    onChange({ ...plan, blocks: plan.blocks.map(b => (b === active ? { ...b, ...changes } : b)) });
  }
  function add(kind: string) {
    const item = registry.make(kind, 'b' + crypto.randomUUID());
    select(item.id);
    onChange({ ...plan, blocks: [...plan.blocks, item] });
  }
  return (
    <div className="rw-pro-stack">
      <label htmlFor={titleId}>{en ? 'Workspace title' : '工作空间标题'}</label>
      <Input
        id={titleId}
        value={plan.title}
        maxLength={120}
        onChange={e => onChange({ ...plan, title: e.target.value })}
      />
      <div className="rw-pro-row">
        {registry.definitions.map(spec => (
          <Button
            variant="secondary"
            size="sm"
            key={spec.kind}
            disabled={plan.blocks.length >= 48}
            onClick={() => add(spec.kind)}
          >
            + {spec.label}
          </Button>
        ))}
      </div>
      <div className="rw-v2-builder">
        <div className="rw-pro-stack">
          {plan.blocks.map((b, i) => (
            <div
              key={b.id}
              draggable
              onDragStart={() => {
                drag.current = b.id;
              }}
              onDragEnd={() => {
                drag.current = null;
              }}
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault();
                const from = plan.blocks.findIndex(x => x.id === drag.current);
                drag.current = null;
                if (from >= 0) onChange(reorder(plan, from, i));
              }}
            >
              <Button
                size="sm"
                variant="secondary"
                aria-pressed={b.id === active.id}
                onClick={() => select(b.id)}
              >
                {i + 1} · {b.title}
              </Button>
            </div>
          ))}
          {active && (
            <>
              <Input
                aria-label={en ? 'Block title' : '区块标题'}
                value={active.title}
                maxLength={120}
                onChange={e => patch({ title: e.target.value })}
              />
              <div className="rw-pro-row">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!index}
                  onClick={() => {
                    select(active.id);
                    onChange(reorder(plan, index, index - 1));
                  }}
                >
                  {en ? 'Up' : '上移'}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={index === plan.blocks.length - 1}
                  onClick={() => {
                    select(active.id);
                    onChange(reorder(plan, index, index + 1));
                  }}
                >
                  {en ? 'Down' : '下移'}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  aria-pressed={active.span === 2}
                  onClick={() => patch({ span: active.span === 2 ? 1 : 2 })}
                >
                  {en ? 'Wide' : '通栏'}
                </Button>
                <Button
                  size="sm"
                  variant="quiet"
                  onClick={() =>
                    onChange({ ...plan, blocks: plan.blocks.filter(b => b.id !== active.id) })
                  }
                >
                  {en ? 'Remove' : '移除'}
                </Button>
              </div>
              {registry.lookup(active.kind).fields.map(f => {
                const props = {
                  value: active.settings[f.key],
                  'aria-label': f.label,
                  onChange: (e: { target: { value: string } }) =>
                    patch({ settings: { ...active.settings, [f.key]: e.target.value } }),
                };
                return (
                  <label className="rw-field" key={f.key}>
                    {f.label}
                    {f.options ? (
                      <ControlSelect
                        label={f.label}
                        value={props.value}
                        options={f.options.map(value => ({ value, label: value }))}
                        onValueChange={value =>
                          patch({ settings: { ...active.settings, [f.key]: value } })
                        }
                      />
                    ) : (
                      <Textarea {...props} rows={3} maxLength={8192} />
                    )}
                  </label>
                );
              })}
            </>
          )}
        </div>
        <BlueprintView registry={registry} value={plan} />
      </div>
      <details>
        <summary className="rw-disclosure">{en ? 'Import and export' : '导入与导出'}</summary>
        <Textarea
          rows={8}
          maxLength={500000}
          aria-label="JSON"
          value={source}
          onChange={e => edit(e.target.value)}
        />
        <div className="rw-pro-row">
          <Button
            variant="secondary"
            onClick={() => {
              edit(JSON.stringify(plan, null, 2));
              fail(false);
            }}
          >
            {en ? 'Export JSON' : '导出 JSON'}
          </Button>
          <Button
            onClick={() => {
              try {
                const next = registry.parse(JSON.parse(source));
                onChange(next);
                fail(false);
              } catch {
                fail(true);
              }
            }}
          >
            {en ? 'Import JSON' : '导入 JSON'}
          </Button>
        </div>
        {error && <p role="alert">{en ? 'Invalid blueprint' : '格式、版本或区块不受支持'}</p>}
      </details>
    </div>
  );
}
