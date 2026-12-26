export interface Block {
  id: string;
  kind: string;
  version: number;
  title: string;
  span: 1 | 2;
  settings: Record<string, string>;
}
export type Blueprint = { schema: 2; title: string; blocks: Block[] };
export type BlockDefinition = {
  kind: string;
  version: number;
  label: string;
  fields: readonly { key: string; label: string; initial: string; options?: readonly string[] }[];
  migrate?: (version: number, raw: unknown) => unknown;
};
const key = (name: unknown): name is string =>
  typeof name === 'string' && /^[a-z][a-z0-9-]{0,47}$/i.test(name) && !(name in Object.prototype);
const text = (s: unknown, n = 120): s is string => typeof s === 'string' && s.length <= n;
function checkSettings(raw: unknown, spec: BlockDefinition) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Invalid settings');
  const data = raw as Record<string, unknown>;
  if (Object.keys(data).length !== spec.fields.length) throw Error('Unexpected settings');
  return Object.fromEntries(
    spec.fields.map(f => {
      const value = data[f.key];
      if (
        !Object.hasOwn(data, f.key) ||
        !text(value, 8192) ||
        (f.options && !f.options.includes(value))
      )
        throw Error('Invalid option for ' + f.key);
      return [f.key, value];
    }),
  ) as Record<string, string>;
}

/** Register trusted code locally. Import data only. No module names or executable expressions from JSON. */
export function createRegistry<D extends BlockDefinition>(definitions: readonly D[]) {
  const entries = new Map<string, D>();
  for (const spec of definitions) {
    if (
      !key(spec.kind) ||
      entries.has(spec.kind) ||
      !text(spec.label) ||
      !Number.isSafeInteger(spec.version) ||
      spec.version < 1 ||
      spec.fields.length > 32 ||
      new Set(spec.fields.map(f => f.key)).size !== spec.fields.length ||
      spec.fields.some(f => !key(f.key) || !text(f.label))
    )
      throw Error('Invalid plugin');
    checkSettings(Object.fromEntries(spec.fields.map(f => [f.key, f.initial])), spec);
    entries.set(spec.kind, spec);
  }
  function lookup(kind: string) {
    const spec = entries.get(kind);
    if (!spec) throw Error('Unknown block ' + kind);
    return spec;
  }
  function make(kind: string, id: string): Block {
    if (!key(id)) throw Error('Invalid block ID');
    const spec = lookup(kind);
    return {
      id,
      kind,
      version: spec.version,
      title: spec.label,
      span: 1,
      settings: Object.fromEntries(spec.fields.map(f => [f.key, f.initial])),
    };
  }
  function parse(value: unknown): Blueprint {
    const raw = value as Blueprint;
    if (
      raw?.schema !== 2 ||
      !text(raw.title) ||
      !Array.isArray(raw.blocks) ||
      raw.blocks.length > 48
    )
      throw Error('Invalid blueprint');
    const seen = new Set<string>();
    const blocks = raw.blocks.map(b => {
      if (
        !key(b?.id) ||
        !key(b.kind) ||
        !text(b.title) ||
        seen.has(b.id) ||
        ![1, 2].includes(b.span)
      )
        throw Error('Invalid block');
      seen.add(b.id);
      const spec = lookup(b.kind);
      if (!Number.isSafeInteger(b.version) || b.version < 1 || b.version > spec.version)
        throw Error('Incompatible block');
      const settings = checkSettings(
        b.version === spec.version ? b.settings : spec.migrate?.(b.version, b.settings),
        spec,
      );
      return {
        id: b.id,
        kind: b.kind,
        version: spec.version,
        title: b.title,
        span: b.span,
        settings,
      };
    });
    return { schema: 2, title: raw.title, blocks };
  }
  return {
    lookup,
    make,
    parse,
    definitions: definitions.slice(),
    isBlueprint: (v: unknown): v is Blueprint => {
      try {
        const parsed = parse(v);
        const input = v as Blueprint;
        return input.blocks.every((b, i) => b.version === parsed.blocks[i].version);
      } catch {
        return false;
      }
    },
  };
}

export function reorder(board: Blueprint, index: number, to: number) {
  if (
    !Number.isInteger(to) ||
    !Number.isInteger(index) ||
    !board.blocks[index] ||
    !board.blocks[to] ||
    index === to
  )
    return board;
  const blocks = board.blocks.slice();
  blocks.splice(to, 0, ...blocks.splice(index, 1));
  return { ...board, blocks };
}
