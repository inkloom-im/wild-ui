'use client';
import { useState } from 'react';
import { Button } from '../button.js';
import { useLocale } from '../locale.js';
import { AdvancedFilter, matchesFilter, validFilter, type FilterField, type FilterGroup } from '../advanced-filter.js';

export type Query = FilterGroup & { children: Query[] };

export function validQuery<T>(fields: readonly FilterField<T>[], value: unknown, depth = 0): value is Query {
  const q = value as Query;
  return depth <= 4 && validFilter(fields, q) && q.rules.length <= 100 && Array.isArray(q.children)
    && q.children.length <= 10 && q.children.every(child => validQuery(fields, child, depth+1));
}
export function matchesQuery<T>(row: T, fields: readonly FilterField<T>[], group: Query): boolean {
  function populated(q: Query): boolean { return !!q.rules.length || q.children.some(populated); }
  const parts = group.children.filter(populated)
    .map(child => matchesQuery(row, fields, child));
  if (group.rules.length) parts.push(matchesFilter(row, fields, group));
  return !parts.length || (group.match === 'all' ? parts.every(Boolean) : parts.some(Boolean));
}

export function QueryBuilder<T>({ fields, value, onChange, storageKey }: {
  fields: readonly FilterField<T>[]; value: Query; onChange: (next: Query) => void; storageKey?: string;
}) {
  const en = useLocale() === 'en-US';
  const [notice, setNotice] = useState('');
  function editor(group: Query, update: (q: Query) => void, depth: number): React.ReactNode {
    return <fieldset className="rw-pro-stack">
      <legend>{en ? 'Group' : '条件组'} {depth+1}</legend>
      <AdvancedFilter fields={fields} value={group} onChange={next => update({ ...group, ...next })}/>
      {group.children.map((child,i) => <div key={i}>
        {editor(child, next => update({ ...group, children: group.children.map((g,j) => i === j ? next : g) }), depth+1)}
        <Button size="sm" variant="quiet" onClick={() => update({ ...group, children: group.children.filter((_,j) => j !== i) })}>
          {en ? 'Remove group' : '移除条件组'}</Button>
      </div>)}
      {depth < 4 && group.children.length < 10 && <Button size="sm" variant="secondary"
        onClick={() => update({ ...group, children: [...group.children,{match:'all',rules:[],children:[]}] })}>
        {en ? 'Add group' : '添加条件组'}</Button>}
    </fieldset>;
  }
  function save(read: boolean) {
    if (!storageKey) return;
    try {
      if (read) {
        const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
        if (!validQuery(fields, stored)) throw Error();
        onChange(stored);
      } else localStorage.setItem(storageKey, JSON.stringify(value));
      setNotice(read ? en ? 'Restored' : '已恢复' : en ? 'Saved' : '已保存');
    } catch { setNotice(en ? 'Storage or query unavailable' : '存储或查询不可用'); }
  }
  return <div className="rw-pro-stack">
    {editor(value, next => { setNotice(''); onChange(next); }, 0)}
    {storageKey && <div className="rw-pro-row">
      <Button size="sm" disabled={!validQuery(fields,value)} onClick={() => save(false)}>{en ? 'Save query' : '保存查询'}</Button>
      <Button size="sm" variant="secondary" onClick={() => save(true)}>{en ? 'Restore query' : '恢复查询'}</Button>
      <span role="status">{notice}</span>
    </div>}
  </div>;
}
