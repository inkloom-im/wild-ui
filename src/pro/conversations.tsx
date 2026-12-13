'use client';
import { useEffect, useState } from 'react';
import { Button } from '../button.js';
import { useLocale } from '../locale.js';

export interface SavedConversation<T> { id: string; title: string; content: T; search: string; savedAt: number }

/** An explicit archive. Each save gets a new ID, so tabs never overwrite another tab's draft. */
export function ConversationArchive<T>({ scope, snapshot, onOpen, validate }: {
  scope: string;
  snapshot: () => Pick<SavedConversation<T>, 'title' | 'content' | 'search'>;
  onOpen: (content: T) => void;
  validate: (content: unknown) => content is T;
}) {
  const en = useLocale() === 'en-US';
  const [rows, set] = useState<SavedConversation<T>[]>([]);
  const [query, filter] = useState('');
  const [fault, fail] = useState(false);
  const [store, connect] = useState<{ name: string; db: IDBDatabase; channel?: BroadcastChannel; refresh: () => void }>();
  const name = 'wild-ui:archive:' + scope;
  useEffect(() => {
    let active = true;
    let db: IDBDatabase | undefined;
    let channel: BroadcastChannel | undefined;
    let serial = 0;
    set([]);
    fail(false);
    function refresh() {
      if (!active || !db) return;
      const sequence = ++serial;
      const read = db.transaction('records').objectStore('records').getAll();
      read.onerror = () => { if (active) fail(true); };
      read.onsuccess = () => {
        if (active && serial === sequence) set(read.result.filter(item =>
          typeof item?.title === 'string' && typeof item.search === 'string' && typeof item.id === 'string'
          && Number.isFinite(item.savedAt)).sort((a,b) => b.savedAt-a.savedAt));
      };
    }
    try {
      const open = indexedDB.open(name,1);
      open.onupgradeneeded = () => open.result.createObjectStore('records',{ keyPath: 'id' });
      open.onerror = () => { if (active) fail(true); };
      open.onsuccess = () => {
        db = open.result;
        if (!active) return db.close();
        db.onversionchange = () => {
          db?.close();
          db = undefined;
          channel?.close();
          connect(undefined);
          set([]);
          fail(true);
        };
        if (typeof BroadcastChannel !== 'undefined') {
          channel = new BroadcastChannel(name);
          channel.onmessage = refresh;
        }
        connect({ name, db, channel, refresh });
        refresh();
      };
    } catch { fail(true); }
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
      channel?.close();
      db?.close();
    };
  }, [name]);
  function write(id?: string) {
    if (!store || store.name !== name) return;
    try {
      const tx = store.db.transaction('records','readwrite');
      const records = tx.objectStore('records');
      if (id) records.delete(id);
      else {
        const entry = snapshot();
        if (!validate(entry.content)) throw Error('Invalid snapshot');
        records.add({ ...entry, id: crypto.randomUUID(), savedAt: Date.now() });
      }
      tx.onabort = () => fail(true);
      tx.oncomplete = () => {
        store.refresh();
        try { store.channel?.postMessage('changed'); } catch { /* Closed tab. */ }
        fail(false);
      };
    } catch { fail(true); }
  }
  return <section className="rw-pro-stack">
    <div className="rw-pro-row">
      <input className="rw-input" type="search" aria-label={en ? 'Search archive' : '搜索归档'}
        placeholder={en ? 'Search archive' : '搜索归档'} value={query} onChange={e => filter(e.target.value)}/>
      <Button disabled={store?.name !== name} onClick={() => write()}>{en ? 'Archive locally' : '本机归档'}</Button>
    </div>
    {fault && <small role="alert">{en ? 'Archive unavailable' : '归档不可用'}</small>}
    {store?.name === name && rows.filter(item => (item.title+' '+item.search).toLowerCase().includes(query.trim().toLowerCase()))
      .map(item => <div key={item.id} className="rw-pro-row">
        <Button variant="secondary" size="sm" onClick={() => validate(item.content) ? onOpen(item.content) : fail(true)}>
          {item.title}</Button>
        <small>{new Date(item.savedAt).toLocaleString(en ? 'en-US' : 'zh-CN')}</small>
        <Button variant="quiet" size="sm" onClick={() => write(item.id)}>{en ? 'Remove snapshot' : '移除快照'}</Button>
      </div>)}
  </section>;
}
