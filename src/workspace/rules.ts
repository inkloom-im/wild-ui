import type { DesignerField } from '../suite/builder.js';
const operators = ['+', '-', '*', '/', 'min', 'max'] as const;
export type Formula = { left: string; op: (typeof operators)[number]; right: string };
export function calculate(op: Formula['op'], a: number, b: number) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const n =
    op === '+'
      ? a + b
      : op === '-'
        ? a - b
        : op === '*'
          ? a * b
          : op === '/'
            ? a / b
            : op === 'min'
              ? Math.min(a, b)
              : op === 'max'
                ? Math.max(a, b)
                : NaN;
  return Number.isFinite(n) ? +n.toPrecision(14) : null;
}
export function verifyRule(field: DesignerField, earlier: Set<string>) {
  const f = field.formula;
  if (
    f !== undefined &&
    (!f ||
      !operators.includes(f.op) ||
      !earlier.has(f.left) ||
      !earlier.has(f.right) ||
      !!field.computed)
  )
    throw Error('Formula');
  if (field.match !== undefined && !earlier.has(field.match)) throw Error('Match');
  const parts = field.itemFields;
  if (
    parts !== undefined &&
    (field.format !== 'list' ||
      !Array.isArray(parts) ||
      parts.length > 30 ||
      new Set(parts.map(p => p.key)).size !== parts.length ||
      parts.some(
        p =>
          !p ||
          typeof p.key !== 'string' ||
          !/^[a-z][a-z0-9_]*$/i.test(p.key) ||
          p.key in Object.prototype ||
          typeof p.title !== 'string',
      ))
  )
    throw Error('Item schema');
}
/** Generate a typed submission contract from fields. Paths become nested object properties. */
export function formTypes(fields: DesignerField[]) {
  type Tree = Map<string, string | Tree>;
  const root: Tree = new Map(),
    optional = new Set<string>();
  for (const f of fields) {
    if (f.readOnly) continue;
    const path = f.key.split('.'),
      leaf = path.pop()!;
    let parent = root;
    for (const key of path) {
      if (!parent.has(key)) parent.set(key, new Map());
      parent = parent.get(key) as Tree;
    }
    const extras = (f.itemFields ?? []).map(p => JSON.stringify(p.key) + ': string').join('; ');
    const type =
      f.format === 'list'
        ? 'Array<{id:string; value:string' + (extras ? '; extras?:{' + extras + '}' : '') + '}>'
        : ['number', 'money', 'percent'].includes(f.format)
          ? f.required
            ? 'number'
            : 'number | ""'
          : f.options?.length
            ? [...f.options, ...(f.required ? [] : [''])].map(v => JSON.stringify(v)).join(' | ')
            : 'string';
    if (f.depends)
      for (let i = 1; i <= path.length + 1; i++)
        optional.add([...path, leaf].slice(0, i).join('.'));
    parent.set(leaf, type);
  }
  function print(t: Tree, depth: number, path: string): string {
    const pad = '  '.repeat(depth);
    return (
      '{\n' +
      Array.from(
        t,
        ([k, v]) =>
          pad +
          '  ' +
          JSON.stringify(k) +
          (optional.has(path + k) ? '?' : '') +
          ': ' +
          (typeof v === 'string' ? v : print(v, depth + 1, path + k + '.')) +
          ';',
      ).join('\n') +
      '\n' +
      pad +
      '}'
    );
  }
  return 'export type Submission = ' + print(root, 0, '') + ';';
}
