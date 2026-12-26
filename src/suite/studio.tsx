'use client';
import { ControlSelect } from '../control-select.js';
import { Checkbox } from '../selection.js';
import { useEffect, useId, useRef, useState } from 'react';
import { attempt, policy, copies, mapped, type Policy } from '../workspace/flow.js';
import { Button } from '../button.js';
import { Input } from '../input.js';
import { Textarea } from '../textarea.js';
import { Slider } from '../fields.js';
import { useLocale } from '../locale.js';
import { ToolInspector, RunHistory, type RunNode } from '../advanced/agent.js';
import { DiffView } from '../diff-view.js';

export type FlowNode = Policy & {
  id: string;
  title: string;
  x: number;
  y: number;
  after: string[];
  kind: 'step' | 'condition' | 'approval' | 'loop';
  input: string;
  repeat?: number;
  when?: boolean;
};
export type FlowResult = { text: string; condition?: boolean };
type Snapshot = {
  node: FlowNode;
  state: 'queued' | 'running' | 'success' | 'cancelled' | 'error';
  output?: FlowResult;
  error?: string;
  elapsed?: number;
};
/** Topological execution layers. Repetition is bounded inside one node. */
export function flowLayers(nodes: FlowNode[]) {
  if (!Array.isArray(nodes) || nodes.length > 100) throw Error('Node limit');
  const ids = new Set<string>();
  for (const n of nodes) {
    if (
      !n ||
      typeof n.id !== 'string' ||
      !n.id ||
      ids.has(n.id) ||
      typeof n.title !== 'string' ||
      typeof n.input !== 'string' ||
      !Number.isFinite(n.x) ||
      !Number.isFinite(n.y) ||
      Math.abs(n.x) > 20000 ||
      Math.abs(n.y) > 20000 ||
      !Array.isArray(n.after) ||
      new Set(n.after).size !== n.after.length ||
      !['step', 'condition', 'approval', 'loop'].includes(n.kind) ||
      (n.repeat !== undefined && (!Number.isInteger(n.repeat) || n.repeat < 1 || n.repeat > 20)) ||
      (n.when !== undefined && typeof n.when !== 'boolean')
    )
      throw Error('Node');
    policy(n);
    ids.add(n.id);
  }
  const done = new Set<string>(),
    levels: FlowNode[][] = [];
  while (done.size < nodes.length) {
    const level = nodes.filter(n => !done.has(n.id) && n.after.every(k => done.has(k)));
    if (!level.length) throw Error('Missing node or cycle');
    level.forEach(n => done.add(n.id));
    levels.push(level);
  }
  return levels;
}
const format = (nodes: FlowNode[]) => JSON.stringify(nodes, null, 2);
/** Pan, zoom, wire, inspect and replay DAGs. Approval opens a gate and never invokes the executor by itself. */
export function AgentStudio({
  initial,
  execute,
  advanced = false,
  draftKey,
  workflows,
  onApproval,
}: {
  initial: FlowNode[];
  advanced?: boolean;
  draftKey?: string;
  workflows?: ReadonlyMap<string, (input: string, signal: AbortSignal) => Promise<FlowResult>>;
  onApproval?: (event: { id: string; approved: boolean; at: number }) => void;
  execute: (
    node: FlowNode,
    previous: FlowResult[],
    signal: AbortSignal,
    iteration: number,
  ) => Promise<FlowResult>;
}) {
  const en = useLocale() === 'en-US',
    marker = useId().replace(/:/g, '');
  const [nodes, set] = useState(() => {
    flowLayers(initial);
    return initial;
  });
  const [id, select] = useState(initial[0]?.id),
    [zoom, scale] = useState(1),
    [pan, shift] = useState([24, 24]);
  const [mode, status] = useState<'idle' | 'running' | 'paused' | 'approval'>('idle');
  const [notice, say] = useState(''),
    [source, edit] = useState(() => format(initial));
  const [states, paint] = useState<Snapshot[]>([]),
    [events, record] = useState<{ label: string; value: Snapshot[] }[]>([]);
  const [baseline, save] = useState(() => format(initial));
  const [approvals, ask] = useState<string[]>([]);
  const paused = useRef(false),
    cancel = useRef<AbortController | null>(null);
  const permits = useRef(new Map<string, (approved: boolean) => void>());
  const drag = useRef<{ x: number; y: number; start: number[]; node?: string } | undefined>(
    undefined,
  );
  const chosen = nodes.find(n => n.id === id),
    busy = mode !== 'idle';
  const view = states.find(x => x.node.id === id);
  const find = (key: string) => nodes.find(n => n.id === key)!;
  const [past, back] = useState<FlowNode[][]>([]),
    [future, forward] = useState<FlowNode[][]>([]);
  const [selection, mark] = useState<string[]>([]),
    [port, wire] = useState('');
  const [runs, archive] = useState<Snapshot[][]>([]),
    [versions, version] = useState<FlowNode[][]>([]);
  const [area, draw] = useState<number[]>(),
    [guides, guide] = useState<number[]>([]);
  const [ready, loaded] = useState<string>();
  const gestures = useRef<FlowNode[] | null>(null);
  useEffect(() => {
    if (!draftKey) return;
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const list: FlowNode[] = JSON.parse(raw);
        flowLayers(list);
        set(list);
        select(list[0]?.id);
        edit(format(list));
      }
      loaded(draftKey);
    } catch {
      say('Draft unavailable');
    }
  }, [draftKey]);
  useEffect(() => {
    if (!draftKey || ready !== draftKey) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, format(nodes));
      } catch {
        say('Draft unavailable');
      }
    }, 250);
    return () => clearTimeout(t);
  }, [draftKey, nodes, ready]);
  function restore(next: FlowNode[]) {
    set(next);
    paint([]);
    record([]);
    mark([]);
    wire('');
    select(next[0]?.id);
  }
  function finish() {
    if (advanced && gestures.current && gestures.current !== nodes) {
      const old = gestures.current;
      back(p => [...p.slice(-49), old]);
      forward([]);
    }
    gestures.current = null;
    drag.current = undefined;
    draw(undefined);
    guide([]);
  }
  const picked = selection.length ? selection : id ? [id] : [];
  function stop() {
    cancel.current?.abort();
    paused.current = false;
    permits.current.forEach(resolve => resolve(false));
    permits.current.clear();
  }
  useEffect(() => stop, []);
  function update(next: FlowNode[]) {
    if (busy) return;
    try {
      flowLayers(next);
      if (advanced && !gestures.current) {
        back(p => [...p.slice(-49), nodes]);
        forward([]);
      }
      set(next);
      say('');
      paint([]);
      record([]);
    } catch {
      say(en ? 'Invalid dependency or node' : '节点无效、引用缺失或存在循环依赖');
    }
  }
  function patch(key: string, change: Partial<FlowNode>) {
    update(nodes.map(n => (n.id === key ? { ...n, ...change } : n)));
  }
  function layout() {
    update(
      flowLayers(nodes).flatMap((level, i) =>
        level.map((n, j) => ({ ...n, x: i * 216, y: j * 120 })),
      ),
    );
    shift([24, 24]);
    scale(1);
  }
  function pointer(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const x = e.clientX - d.x,
      y = e.clientY - d.y;
    if (area) {
      const end = [area[0] + x / zoom, area[1] + y / zoom];
      draw([...area.slice(0, 2), ...end]);
      mark(
        nodes
          .filter(
            n =>
              n.x + 164 >= Math.min(area[0], end[0]) &&
              n.x <= Math.max(area[0], end[0]) &&
              n.y + 72 >= Math.min(area[1], end[1]) &&
              n.y <= Math.max(area[1], end[1]),
          )
          .map(n => n.id),
      );
      return;
    }
    if (d.node) {
      const focus = find(d.node),
        selected = selection.includes(d.node) ? selection : [d.node];
      const other = nodes.filter(n => !selected.includes(n.id));
      const snap = (v: number, k: 'x' | 'y') =>
        (advanced ? other.find(n => Math.abs(n[k] - v) < 5)?.[k] : undefined) ??
        Math.round(v / 8) * 8;
      const a = snap(d.start[0] + x / zoom, 'x'),
        b = snap(d.start[1] + y / zoom, 'y');
      if (advanced) guide([a, b]);
      update(
        nodes.map(n =>
          selected.includes(n.id) ? { ...n, x: n.x + a - focus.x, y: n.y + b - focus.y } : n,
        ),
      );
    } else shift([d.start[0] + x, d.start[1] + y]);
  }
  async function run(only?: FlowNode) {
    if (cancel.current || !nodes.length) return;
    const c = new AbortController();
    cancel.current = c;
    status('running');
    say('');
    record([]);
    ask([]);
    let snapshots: Snapshot[] = nodes.map(node => ({ node, state: 'queued' }));
    const results = new Map<string, FlowResult>();
    function commit(key: string, change: Partial<Snapshot>) {
      if (cancel.current !== c) return;
      snapshots = snapshots.map(s => (s.node.id === key ? { ...s, ...change } : s));
      const frame = snapshots;
      paint(frame);
      record(old => [...old, { label: find(key).title + ' · ' + change.state, value: frame }]);
    }
    async function checkpoint() {
      while (paused.current && !c.signal.aborted) await new Promise(r => setTimeout(r, 80));
      c.signal.throwIfAborted();
    }
    try {
      for (const level of only ? [[only]] : flowLayers(nodes)) {
        if (advanced && !only && level.some(n => n.breakpoint)) {
          paused.current = true;
          status('paused');
        }
        await checkpoint();
        await Promise.all(
          level.map(async n => {
            const inputs = n.after.map(k =>
              only ? (states.find(s => s.node.id === k)?.output ?? { text: '' }) : results.get(k),
            );
            if (
              inputs.some(
                (v, i) =>
                  !v || (find(n.after[i]).kind === 'condition' && v.condition !== (n.when ?? true)),
              )
            ) {
              commit(n.id, { state: 'cancelled' });
              return;
            }
            const started = performance.now();
            commit(n.id, { state: 'running' });
            try {
              if (n.kind === 'approval') {
                ask(list => [...list, n.id]);
                status('approval');
                const ok = await new Promise<boolean>(resolve =>
                  permits.current.set(n.id, resolve),
                );
                if (!ok) {
                  commit(n.id, { state: 'cancelled' });
                  return;
                }
                const result = { text: en ? 'Approved' : '已批准' };
                results.set(n.id, result);
                commit(n.id, { state: 'success', output: result });
                return;
              }
              let output: FlowResult = { text: '' };
              for (let i = 0; i < (n.kind === 'loop' ? (n.repeat ?? 1) : 1); i++) {
                await checkpoint();
                const previous = inputs as FlowResult[],
                  input = advanced ? mapped(n.input, previous, i + 1) : n.input;
                output = await attempt(advanced ? n : {}, c.signal, signal => {
                  if (advanced && n.workflow) {
                    const child = workflows?.get(n.workflow);
                    if (!child) throw Error('Missing workflow');
                    return child(input, signal);
                  }
                  return execute(advanced ? { ...n, input } : n, previous, signal, i + 1);
                });
                c.signal.throwIfAborted();
              }
              if (n.kind === 'condition' && typeof output.condition !== 'boolean') throw Error();
              results.set(n.id, output);
              commit(n.id, {
                state: 'success',
                output,
                elapsed: Math.round(performance.now() - started),
              });
            } catch {
              commit(n.id, {
                state: c.signal.aborted ? 'cancelled' : 'error',
                error: en ? 'Execution interrupted' : '执行中断',
              });
            }
          }),
        );
      }
    } catch {
      say(en ? 'Stopped' : '已停止');
    } finally {
      if (cancel.current === c) {
        if (advanced) archive(old => [...old.slice(-9), snapshots]);
        paused.current = false;
        cancel.current = null;
        status('idle');
        ask([]);
      }
    }
  }
  function decide(key: string, ok: boolean) {
    permits.current.get(key)?.(ok);
    permits.current.delete(key);
    ask(list => list.filter(k => k !== key));
    if (!permits.current.size) status(paused.current ? 'paused' : 'running');
    onApproval?.({ id: key, at: Date.now(), approved: ok });
  }
  const box = { x: Math.min(0, ...nodes.map(n => n.x)), y: Math.min(0, ...nodes.map(n => n.y)) };
  const inspector: RunNode | undefined = view && {
    id: view.node.id,
    title: view.node.title,
    state: view.state,
    input: view.node.input,
    elapsedMs: view.elapsed,
    error: view.error,
    output: view.output?.text,
  };
  return (
    <div className="rw-pro-stack">
      <div className="rw-pro-row">
        <Button
          disabled={busy || nodes.length >= 100}
          variant="outline"
          onClick={() => {
            const id = crypto.randomUUID();
            update([
              ...nodes,
              {
                id,
                x: 24 - pan[0] / zoom,
                y: 24 - pan[1] / zoom,
                title: 'Step ' + (nodes.length + 1),
                after: [],
                kind: 'step',
                input: '',
              },
            ]);
            select(id);
          }}
        >
          {en ? 'Add node' : '添加节点'}
        </Button>
        <Button disabled={busy} variant="outline" onClick={layout}>
          {en ? 'Arrange' : '自动布局'}
        </Button>
        {!busy ? (
          <Button disabled={!nodes.length} onClick={() => void run()}>
            {en ? 'Run' : '运行工作流'}
          </Button>
        ) : (
          <>
            <Button
              disabled={mode === 'approval'}
              onClick={() => {
                paused.current = !paused.current;
                status(paused.current ? 'paused' : 'running');
              }}
            >
              {mode === 'paused' ? (en ? 'Resume' : '恢复') : en ? 'Pause' : '暂停'}
            </Button>
            <Button variant="outline" onClick={stop}>
              {en ? 'Stop' : '停止'}
            </Button>
          </>
        )}
      </div>
      <Slider
        label={(en ? 'Zoom ' : '缩放 ') + Math.round(zoom * 100) + '%'}
        min={0.3}
        max={1.8}
        step={0.1}
        value={zoom}
        onChange={e => scale(e.target.valueAsNumber)}
      />
      {advanced && (
        <div className="rw-pro-row">
          {(['step', 'condition', 'approval', 'loop'] as const).map(kind => (
            <Button
              key={kind}
              disabled={busy}
              variant="outline"
              size="sm"
              draggable
              onDragStart={e => e.dataTransfer.setData('application/x-wild-node', kind)}
              onClick={() => {
                const id = crypto.randomUUID();
                update([
                  ...nodes,
                  { id, kind, x: 0, y: nodes.length * 96, title: kind, after: [], input: '' },
                ]);
                select(id);
              }}
            >
              + {kind}
            </Button>
          ))}
          <Button
            size="sm"
            disabled={busy || !past.length}
            onClick={() => {
              forward([nodes, ...future]);
              restore(past[past.length - 1]);
              back(past.slice(0, -1));
            }}
          >
            {en ? 'Undo' : '撤销'}
          </Button>
          <Button
            size="sm"
            disabled={busy || !future.length}
            onClick={() => {
              back([...past, nodes]);
              restore(future[0]);
              forward(future.slice(1));
            }}
          >
            {en ? 'Redo' : '重做'}
          </Button>
          <Button
            size="sm"
            disabled={busy || !picked.length}
            onClick={() => {
              const list = copies(nodes, picked, () => crypto.randomUUID());
              if (nodes.length + list.length <= 100) mark(list.map(n => n.id));
              update([...nodes, ...list]);
            }}
          >
            {en ? 'Duplicate' : '复制节点'}
          </Button>
          <Button
            size="sm"
            disabled={busy || !picked.length}
            onClick={() => {
              const group = crypto.randomUUID();
              update(nodes.map(n => (picked.includes(n.id) ? { ...n, group } : n)));
            }}
          >
            {en ? 'Group' : '组合'} ({picked.length})
          </Button>
          <small>
            {en
              ? 'Shift + drag to select · output → input'
              : 'Shift 拖动框选 · 从输出端连接至输入端'}
          </small>
        </div>
      )}
      <div
        className="rw-stage"
        data-advanced={advanced || undefined}
        onDragOver={e => {
          if (advanced) e.preventDefault();
        }}
        onDrop={e => {
          if (!advanced || busy) return;
          e.preventDefault();
          const kind = e.dataTransfer.getData('application/x-wild-node') as FlowNode['kind'];
          if (!['step', 'condition', 'approval', 'loop'].includes(kind)) return;
          const rect = e.currentTarget.getBoundingClientRect(),
            id = crypto.randomUUID();
          update([
            ...nodes,
            {
              id,
              kind,
              title: kind,
              x: (e.clientX - rect.left - pan[0]) / zoom,
              y: (e.clientY - rect.top - pan[1]) / zoom,
              after: [],
              input: '',
            },
          ]);
          select(id);
        }}
        onPointerDown={e => {
          if ((e.target as Element).closest('.rw-port') || e.button !== 0) return;
          const key = (e.target as HTMLElement).closest('[data-node]')?.getAttribute('data-node');
          if (key) {
            select(key);
            if (busy) return;
          }
          if (advanced && !busy) {
            if (key && (e.ctrlKey || e.metaKey)) {
              mark(selection.includes(key) ? selection.filter(k => k !== key) : [...picked, key]);
              return;
            }
            if (!key && e.shiftKey) {
              const rect = e.currentTarget.getBoundingClientRect(),
                x = (e.clientX - rect.left - pan[0]) / zoom,
                y = (e.clientY - rect.top - pan[1]) / zoom;
              draw([x, y, x, y]);
              mark([]);
            } else if (key) {
              gestures.current = nodes;
              const group = find(key).group;
              if (!selection.includes(key))
                mark(group ? nodes.filter(n => n.group === group).map(n => n.id) : []);
            } else mark([]);
          }
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            start: key ? [find(key).x, find(key).y] : pan,
            node: key ?? undefined,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={pointer}
        onLostPointerCapture={finish}
        onPointerUp={finish}
      >
        <div
          style={{
            transform: 'translate(' + pan[0] + 'px,' + pan[1] + 'px) scale(' + zoom + ')',
            transformOrigin: '0 0',
          }}
        >
          <svg
            width="1"
            height="1"
            aria-hidden="true"
            style={{ overflow: 'visible', position: 'absolute' }}
          >
            {area && (
              <rect
                x={Math.min(area[0], area[2])}
                y={Math.min(area[1], area[3])}
                width={Math.abs(area[2] - area[0])}
                height={Math.abs(area[3] - area[1])}
                fill="var(--rw-accent)"
                opacity=".25"
              />
            )}
            {!!guides.length && (
              <path
                stroke="var(--rw-accent)"
                strokeDasharray="2 6"
                d={'M' + guides[0] + ' -20000v40000 M-20000 ' + guides[1] + 'h40000'}
              />
            )}
            <defs>
              <marker
                id={marker}
                viewBox="0 0 10 10"
                refX="10"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto"
              >
                <path fill="currentColor" d="M0 0L10 5L0 10Z" />
              </marker>
            </defs>
            {nodes.flatMap(n =>
              n.after.map(k => {
                const p = find(k),
                  x = p.x + 164,
                  y = p.y + 36,
                  end = n.y + 36;
                return (
                  <path
                    key={JSON.stringify([k, n.id])}
                    d={
                      'M' +
                      x +
                      ' ' +
                      y +
                      'C' +
                      (x + 34) +
                      ' ' +
                      y +
                      ' ' +
                      (n.x - 34) +
                      ' ' +
                      end +
                      ' ' +
                      n.x +
                      ' ' +
                      end
                    }
                    fill="none"
                    strokeWidth="2"
                    markerEnd={'url(#' + marker + ')'}
                    stroke={
                      states.find(x => x.node.id === k)?.state === 'success'
                        ? 'var(--rw-success)'
                        : 'var(--rw-muted)'
                    }
                  />
                );
              }),
            )}
          </svg>
          {advanced &&
            nodes.flatMap(n =>
              [false, true].map(out => (
                <button
                  type="button"
                  className="rw-port"
                  key={n.id + ':' + out}
                  disabled={busy || (!out && !port)}
                  aria-label={n.title + (out ? ' Output' : ' Input')}
                  style={{ left: n.x + (out ? 153 : -11), top: n.y + 25 }}
                  onClick={() => {
                    if (out) wire(port === n.id ? '' : n.id);
                    else {
                      if (!n.after.includes(port)) patch(n.id, { after: [...n.after, port] });
                      wire('');
                    }
                  }}
                >
                  {out ? (port === n.id ? '●' : '→') : '+'}
                </button>
              )),
            )}
          {nodes.map(n => {
            const state = states.find(x => x.node.id === n.id)?.state;
            return (
              <Button
                data-node={n.id}
                key={n.id}
                aria-pressed={n.id === id || selection.includes(n.id)}
                data-run={state}
                variant={n.id === id ? 'primary' : 'secondary'}
                style={{ left: n.x, top: n.y }}
                onClick={() => select(n.id)}
                onKeyDown={e => {
                  if (!e.key.startsWith('Arrow')) return;
                  e.preventDefault();
                  patch(n.id, {
                    x: n.x + 8 * (Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')),
                    y: n.y + 8 * (Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')),
                  });
                }}
              >
                {n.breakpoint ? '● ' : ''}
                {n.title}
                <small>{state ?? n.kind}</small>
              </Button>
            );
          })}
        </div>
        <svg
          className="rw-mini"
          aria-hidden="true"
          viewBox={[
            box.x - 10,
            box.y - 10,
            Math.max(200, ...nodes.map(n => n.x + 180)) - box.x,
            Math.max(100, ...nodes.map(n => n.y + 90)) - box.y,
          ].join(' ')}
        >
          {nodes.map(n => (
            <rect
              key={n.id}
              x={n.x}
              y={n.y}
              width="164"
              height="72"
              fill={n.id === id ? 'var(--rw-accent)' : 'var(--rw-muted)'}
            />
          ))}
        </svg>
      </div>
      <div className="rw-pro-row">
        {nodes.map(n => (
          <Button
            size="sm"
            variant="quiet"
            key={n.id}
            onClick={() => {
              select(n.id);
              shift([20 - n.x * zoom, 20 - n.y * zoom]);
            }}
          >
            {n.title}
          </Button>
        ))}
      </div>
      {approvals.map(k => (
        <div role="group" className="rw-pro-row" key={k}>
          {find(k).title} · {find(k).input}
          <Button onClick={() => decide(k, true)}>{en ? 'Approve' : '批准'}</Button>
          <Button variant="outline" onClick={() => decide(k, false)}>
            {en ? 'Reject' : '拒绝'}
          </Button>
        </div>
      ))}
      {chosen && (
        <fieldset disabled={busy} className="rw-pro-stack">
          <legend>{en ? 'Parameters' : '节点参数'}</legend>
          <div className="rw-pro-row">
            <Input
              aria-label={en ? 'Node title' : '节点标题'}
              value={chosen.title}
              onChange={e => patch(id, { title: e.target.value })}
            />
            <ControlSelect
              label={en ? 'Type' : '节点类型'}
              value={chosen.kind}
              options={['step', 'condition', 'loop', 'approval']}
              onValueChange={kind => patch(id, { kind: kind as FlowNode['kind'] })}
            />
            {chosen.kind === 'loop' && (
              <Input
                type="number"
                min={1}
                max={20}
                aria-label={en ? 'Repeat' : '循环次数'}
                value={chosen.repeat ?? 1}
                onChange={e => patch(id, { repeat: e.target.valueAsNumber })}
              />
            )}
            <Input
              aria-label={en ? 'Input' : '节点输入'}
              value={chosen.input}
              onChange={e => patch(id, { input: e.target.value })}
            />
            <Button
              variant="quiet"
              onClick={() => {
                const next = nodes
                  .filter(n => n !== chosen)
                  .map(n => ({ ...n, after: n.after.filter(k => k !== id) }));
                update(next);
                select(next[0]?.id);
              }}
            >
              {en ? 'Remove' : '删除节点'}
            </Button>
          </div>
          {advanced && (
            <div className="rw-pro-row">
              <label>
                {en ? 'Timeout (ms)' : '超时 (ms)'}
                <Input
                  type="number"
                  value={chosen.timeoutMs ?? ''}
                  min={1}
                  max={300000}
                  onChange={e => patch(id, { timeoutMs: e.target.valueAsNumber || undefined })}
                />
              </label>
              <label>
                {en ? 'Retries' : '重试'}
                <Input
                  type="number"
                  min={0}
                  max={5}
                  value={chosen.retries ?? 0}
                  onChange={e => patch(id, { retries: e.target.valueAsNumber || 0 })}
                />
              </label>
              <Checkbox
                label={en ? 'Breakpoint' : '断点'}
                checked={!!chosen.breakpoint}
                onChange={e => patch(id, { breakpoint: e.target.checked })}
              />
              {workflows && (
                <ControlSelect
                  label={en ? 'Workflow' : '子工作流'}
                  value={chosen.workflow ?? ''}
                  options={[{ value: '', label: '—' }, ...workflows.keys()]}
                  onValueChange={workflow => patch(id, { workflow: workflow || undefined })}
                />
              )}
              <Button variant="outline" onClick={() => void run(chosen)}>
                {en ? 'Debug node' : '调试节点'}
              </Button>
            </div>
          )}
          <div className="rw-pro-row">
            {en ? 'Depends on' : '连接上游'}
            {nodes
              .filter(n => n !== chosen)
              .map(n => (
                <Checkbox
                  key={n.id}
                  label={n.title}
                  checked={chosen.after.includes(n.id)}
                  onChange={e =>
                    patch(id, {
                      after: e.target.checked
                        ? [...chosen.after, n.id]
                        : chosen.after.filter(k => k !== n.id),
                    })
                  }
                />
              ))}
            {chosen.after.some(k => find(k).kind === 'condition') && (
              <Checkbox
                label={en ? 'True branch' : '条件为真'}
                checked={chosen.when !== false}
                onChange={e => patch(id, { when: e.target.checked })}
              />
            )}
          </div>
        </fieldset>
      )}
      {advanced && (
        <div className="rw-pro-stack">
          <div className="rw-pro-row">
            {states.map(s => (
              <small key={s.node.id}>
                {s.node.title} · {s.state} {s.elapsed !== undefined && s.elapsed + ' ms'}
              </small>
            ))}
          </div>
          <div className="rw-pro-row">
            <Button
              disabled={busy}
              variant="outline"
              onClick={() => version(v => [...v.slice(-9), nodes])}
            >
              {en ? 'Save version' : '保存版本'}
            </Button>
            {versions.map((v, i) => (
              <Button
                key={i}
                disabled={busy}
                size="sm"
                onClick={() => {
                  update(v);
                  select(v[0]?.id);
                }}
              >
                ↶ V{i + 1}
              </Button>
            ))}
          </div>
          {runs.length > 1 && (
            <details>
              <summary className="rw-disclosure">
                {en ? 'Compare last two runs' : '对比最近两次运行'}
              </summary>
              <DiffView
                kind="code"
                before={JSON.stringify(runs[runs.length - 2], null, 2)}
                after={JSON.stringify(runs[runs.length - 1], null, 2)}
              />
            </details>
          )}
        </div>
      )}
      {inspector && <ToolInspector key={id} node={inspector} />}
      {!busy && !!events.length && <RunHistory events={events} onReplay={paint} />}
      <details className="rw-disclosure-stack">
        <summary className="rw-disclosure">
          {en ? 'Versions and JSON' : '工作流版本与 JSON'}
        </summary>
        <div className="rw-disclosure-body">
          <Textarea
            rows={5}
            aria-label="Workflow JSON"
            value={source}
            onChange={e => edit(e.target.value)}
          />
          <div className="rw-pro-row">
            <Button variant="outline" onClick={() => edit(format(nodes))}>
              {en ? 'Export' : '导出 JSON'}
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                try {
                  const list = JSON.parse(source);
                  flowLayers(list);
                  update(list);
                  select(list[0]?.id);
                } catch {
                  say(en ? 'Invalid graph' : '工作流无效');
                }
              }}
            >
              {en ? 'Import' : '导入 JSON'}
            </Button>
            <Button onClick={() => save(format(nodes))}>{en ? 'Snapshot' : '保存当前基线'}</Button>
          </div>
          <DiffView kind="code" before={baseline} after={format(nodes)} />
        </div>
      </details>
      <span role="status">{notice}</span>
    </div>
  );
}
