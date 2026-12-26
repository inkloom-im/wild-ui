import type { ChatRecord } from '../suite/chat.js';

export function parseArchive(input: unknown): ChatRecord[] {
  if (!Array.isArray(input) || input.length > 2000) throw Error('Invalid archive');
  const ids = new Set<string>();
  let total = 0;
  return input.map(r => {
    if (
      !r ||
      typeof r.id !== 'string' ||
      !r.id ||
      ids.has(r.id) ||
      typeof r.name !== 'string' ||
      typeof r.group !== 'string' ||
      !Array.isArray(r.entries)
    )
      throw Error('Thread');
    ids.add(r.id);
    const seen = new Set<string>();
    const entries = r.entries.map((e: ChatRecord['entries'][number]) => {
      if (
        ++total > 50000 ||
        !e ||
        typeof e.id !== 'string' ||
        !e.id ||
        seen.has(e.id) ||
        typeof e.question !== 'string' ||
        typeof e.reply !== 'string' ||
        !['done', 'running', 'failed', 'stopped'].includes(e.status) ||
        !Number.isFinite(e.elapsed) ||
        e.elapsed < 0 ||
        (e.parent !== undefined && !seen.has(e.parent))
      )
        throw Error('Message');
      seen.add(e.id);
      return {
        id: e.id,
        starred: !!e.starred,
        comments: Array.isArray(e.comments)
          ? e.comments.filter(x => typeof x === 'string')
          : undefined,
        parent: e.parent,
        question: e.question,
        reply: e.reply,
        elapsed: e.elapsed,
        first: Number.isFinite(e.first) ? e.first : undefined,
        status: e.status === 'running' ? 'stopped' : e.status,
      };
    });
    if (r.head !== undefined && !seen.has(r.head)) throw Error('Head');
    return { id: r.id, group: r.group, name: r.name, pinned: !!r.pinned, entries, head: r.head };
  });
}
export function serialize(records: ChatRecord[], format: 'md' | 'json' | 'html') {
  if (format === 'json') return JSON.stringify(records, null, 2);
  const text = records
    .map(
      r =>
        '# ' +
        r.name +
        '\n\n' +
        r.entries.map(e => '## ' + e.question + '\n\n' + e.reply).join('\n\n'),
    )
    .join('\n\n');
  return format === 'md'
    ? text
    : '<!doctype html><meta charset="utf-8"><title>Chat</title><pre style="white-space:pre-wrap">' +
        text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') +
        '</pre>';
}
export function hits(records: ChatRecord[], query: string) {
  const key = query.trim().toLowerCase();
  if (!key) return [];
  return records.flatMap(r =>
    r.entries
      .filter(e => (e.question + '\n' + e.reply).toLowerCase().includes(key))
      .map(e => ({
        thread: r.id,
        entry: e.id,
        title: r.name,
        question: e.question,
        reply: e.reply,
      })),
  );
}
/** Account-scoped IndexedDB chat storage. Writes use a revision check in a read-write transaction. */
export function indexedChatStorage(scope: string) {
  if (!scope.trim()) throw Error('Use an account-specific scope');
  let revision = 0;
  function open() {
    return new Promise<IDBDatabase>((ok, no) => {
      const req = indexedDB.open('wild-ui:chat:12', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('sessions');
      req.onsuccess = () => ok(req.result);
      req.onerror = () => no(req.error);
    });
  }
  async function access(next?: ChatRecord[], force = false) {
    const db = await open();
    try {
      return await new Promise<ChatRecord[]>((ok, no) => {
        const tx = db.transaction('sessions', next ? 'readwrite' : 'readonly'),
          store = tx.objectStore('sessions');
        const req = store.get(scope);
        let result: ChatRecord[] = [],
          version = 0;
        tx.onabort = () => no(tx.error ?? Error('Conflict'));
        tx.oncomplete = () => {
          revision = version;
          ok(result);
        };
        req.onsuccess = () => {
          try {
            version = req.result?.version ?? 0;
            if (next) {
              if (!force && revision !== version) {
                tx.abort();
                return;
              }
              store.put({ version: ++version, items: next }, scope);
            } else result = parseArchive(req.result?.items ?? []);
          } catch {
            tx.abort();
          }
        };
      });
    } finally {
      db.close();
    }
  }
  const listeners = new Set<() => void>();
  let channel: BroadcastChannel | undefined;
  const topic = 'wild:chat:' + scope;
  return {
    read: () => access(),
    async write(items: ChatRecord[], force = false) {
      await access(items, force);
      if (channel) channel.postMessage(revision);
      else if (typeof BroadcastChannel === 'function') {
        const c = new BroadcastChannel(topic);
        c.postMessage(revision);
        c.close();
      }
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (!channel && typeof BroadcastChannel === 'function') {
        channel = new BroadcastChannel(topic);
        channel.onmessage = e => {
          if (e.data > revision) listeners.forEach(f => f());
        };
      }
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          channel?.close();
          channel = undefined;
        }
      };
    },
  };
}
