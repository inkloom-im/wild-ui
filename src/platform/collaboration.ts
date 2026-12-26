/** Durable records are authored by the host. Transports report conflicts without dropping edits. */
export type Revision<T> = { version: number; value: T; author: string };
export type Update<T> = { ok: boolean; current: Revision<T> };
export interface Channel<T> {
  read(signal: AbortSignal): Promise<Revision<T>>;
  write(expected: number, value: T, signal: AbortSignal): Promise<Update<T>>;
  subscribe(invalidate: () => void): () => void;
}
export type Resolution<T> = { merged: true; value: T } | { merged: false };
export function mergeText(base: string, mine: string, other: string): Resolution<string> {
  if (mine === base || mine === other) return { merged: true, value: other };
  if (other === base) return { merged: true, value: mine };
  function span(next: string) {
    let start = 0,
      end = base.length,
      right = next.length;
    while (start < end && start < right && base[start] === next[start]) start++;
    while (end > start && right > start && base[end - 1] === next[right - 1]) {
      end--;
      right--;
    }
    return { start, end, text: next.slice(start, right) };
  }
  const [first, last] = [span(mine), span(other)].sort((a, b) => a.start - b.start);
  if (first.end > last.start || first.start === last.start) return { merged: false };
  return {
    merged: true,
    value:
      base.slice(0, first.start) +
      first.text +
      base.slice(first.end, last.start) +
      last.text +
      base.slice(last.end),
  };
}

export function parseRevision<T>(raw: unknown, valid: (v: unknown) => v is T): Revision<T> {
  const item = raw as Revision<T>;
  if (
    !Number.isSafeInteger(item?.version) ||
    item.version < 0 ||
    typeof item.author !== 'string' ||
    !valid(item.value)
  )
    throw Error('Invalid revision');
  return { version: item.version, value: item.value, author: item.author };
}

/** Same-origin tabs. No storage access until read/write/subscribe. Use a different account key on logout. */
export function browserChannel<T>(
  account: string,
  room: string,
  author: string,
  initial: T,
  valid: (v: unknown) => v is T,
): Channel<T> {
  if (!account.trim() || !room.trim() || !author.trim() || !valid(initial))
    throw Error('Invalid workspace');
  const key = 'wild:room:' + JSON.stringify([account, room]);
  function read() {
    const item = localStorage.getItem(key);
    return item === null
      ? { version: 0, value: initial, author: '' }
      : parseRevision(JSON.parse(item), valid);
  }
  return {
    async read(signal) {
      signal.throwIfAborted();
      return read();
    },
    async write(version, value, signal) {
      if (!valid(value)) throw Error('Invalid document');
      if (!navigator.locks) throw Error('Web Locks unavailable');
      return navigator.locks.request(key, { signal }, () => {
        signal.throwIfAborted();
        const current = read();
        if (current.version !== version) return { ok: false, current };
        const next = { version: current.version + 1, value, author };
        localStorage.setItem(key, JSON.stringify(next));
        window.dispatchEvent(new CustomEvent('wild-room-update', { detail: key }));
        return { ok: true, current: next };
      });
    },
    subscribe(notify) {
      const storage = (e: StorageEvent) => {
        if (e.key === key || e.key === null) notify();
      };
      const local = (e: Event) => {
        if ((e as CustomEvent).detail === key) notify();
      };
      window.addEventListener('storage', storage);
      window.addEventListener('wild-room-update', local);
      return () => {
        window.removeEventListener('storage', storage);
        window.removeEventListener('wild-room-update', local);
      };
    },
  };
}

/** Same-origin multi-user service. GET returns a Revision. PUT compares If-Match and returns 412 with current state on conflict.
 * EventSource notifications are invalidations, never a source of document content. */
export function networkChannel<T>(endpoint: string, valid: (v: unknown) => v is T): Channel<T> {
  if (!/^\/[a-zA-Z0-9_/-]+$/.test(endpoint) || endpoint.includes('//'))
    throw Error('Expected a same-origin path');
  async function fetchRevision(signal: AbortSignal, edit?: { version: number; value: T }) {
    if (edit && !valid(edit.value)) throw Error('Invalid document');
    const res = await fetch(endpoint, {
      signal,
      cache: 'no-store',
      mode: 'same-origin',
      redirect: 'error',
      ...(edit
        ? {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'If-Match': '"' + edit.version + '"' },
            body: JSON.stringify({ value: edit.value }),
          }
        : {}),
    });
    if (!res.ok && (!edit || res.status !== 412)) throw Error('Workspace request ' + res.status);
    const current = parseRevision(await res.json(), valid);
    if (edit && res.ok && current.version <= edit.version) throw Error('Unchanged revision');
    return { ok: res.ok, current };
  }
  return {
    read: async signal => (await fetchRevision(signal)).current,
    write: (version, value, signal) => fetchRevision(signal, { version, value }),
    subscribe(notify) {
      const events = new EventSource(endpoint + '/events');
      events.onmessage = notify;
      events.onopen = notify;
      return () => events.close();
    },
  };
}

export type Session<T> = { base: Revision<T>; draft: T; dirty: boolean; conflict?: Revision<T> };
export function startSession<T>(base: Revision<T>): Session<T> {
  return { base, draft: base.value, dirty: false };
}
export function reconcile<T>(
  state: Session<T>,
  remote: Revision<T>,
  resolve?: (base: T, mine: T, theirs: T) => Resolution<T>,
): Session<T> {
  if (remote.version <= Math.max(state.base.version, state.conflict?.version ?? 0)) return state;
  if (!state.dirty || Object.is(state.draft, remote.value)) return startSession(remote);
  const result = resolve?.(state.base.value, state.draft, remote.value);
  if (result?.merged)
    return {
      ...startSession(remote),
      draft: result.value,
      dirty: !Object.is(remote.value, result.value),
    };
  return { ...state, conflict: remote };
}
