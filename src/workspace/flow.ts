import type { FlowNode, FlowResult } from '../suite/studio.js';
export type Policy = {
  group?: string;
  breakpoint?: boolean;
  retries?: number;
  timeoutMs?: number;
  workflow?: string;
};
export function policy(n: Policy) {
  for (const [v, min, max] of [
    [n.retries, 0, 5],
    [n.timeoutMs, 1, 300000],
  ] as const)
    if (v !== undefined && (!Number.isInteger(v) || v < min || v > max))
      throw Error('Policy limit');
  if (
    (n.group !== undefined && typeof n.group !== 'string') ||
    (n.breakpoint !== undefined && typeof n.breakpoint !== 'boolean') ||
    (n.workflow !== undefined && (typeof n.workflow !== 'string' || !n.workflow))
  )
    throw Error('Invalid policy');
}
export function mapped(input: string, previous: FlowResult[], i: number) {
  return input.replace(/{{(iteration|\d+)}}/g, (_, key) =>
    key === 'iteration' ? String(i) : (previous[Number(key)]?.text ?? ''),
  );
}
// A timeout cancels the host signal. Retries are opt-in and require idempotent handlers.
export async function attempt(
  n: Policy,
  parent: AbortSignal,
  fn: (s: AbortSignal) => Promise<FlowResult>,
) {
  policy(n);
  for (let i = 0; ; i++) {
    parent.throwIfAborted();
    const c = new AbortController(),
      cancel = () => c.abort(parent.reason);
    parent.addEventListener('abort', cancel, { once: true });
    const timer = n.timeoutMs
      ? setTimeout(() => c.abort(new Error('Timeout')), n.timeoutMs)
      : undefined;
    try {
      return await new Promise<FlowResult>((resolve, reject) => {
        c.signal.addEventListener('abort', () => reject(c.signal.reason), { once: true });
        Promise.resolve()
          .then(() => {
            c.signal.throwIfAborted();
            return fn(c.signal);
          })
          .then(resolve, reject);
      });
    } catch (e) {
      if (parent.aborted || i >= (n.retries ?? 0)) throw e;
    } finally {
      clearTimeout(timer);
      parent.removeEventListener('abort', cancel);
    }
  }
}
export function copies(nodes: FlowNode[], ids: string[], key: () => string) {
  const list = nodes.filter(n => ids.includes(n.id)),
    map = new Map(list.map(n => [n.id, key()]));
  return list.map(n => ({
    ...n,
    id: map.get(n.id)!,
    x: n.x + 40,
    y: n.y + 88,
    after: n.after.map(k => map.get(k) ?? k),
  }));
}
/** Build a fresh local graph. Supply your own executor and approval persistence. */
export function agentTemplate(kind: 'research' | 'coding' | 'content' | 'multi'): FlowNode[] {
  const titles = {
    research: ['Query', 'Sources', 'Evidence', 'Report'],
    coding: ['Plan', 'Patch', 'Tests', 'Review diff'],
    content: ['Brief', 'Draft', 'Polish', 'Publish review'],
    multi: ['Coordinator', 'Analyst', 'Writer', 'Synthesis'],
  }[kind];
  const parallel = kind === 'multi' || kind === 'research';
  return titles.map((title, i) => ({
    title,
    id: String(i),
    after: !i ? [] : parallel && i === 3 ? ['1', '2'] : [String(parallel ? 0 : i - 1)],
    x: parallel ? [0, 216, 216, 432][i] : i * 216,
    y: parallel && i === 2 ? 112 : 0,
    input: i ? (i === 3 && parallel ? '{{0}} · {{1}}' : '{{0}}') : 'Atlas',
    kind: i === 3 && !parallel ? 'approval' : 'step',
  }));
}
