'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import {
  reconcile,
  startSession,
  type Session,
  type Channel,
  type Resolution,
} from './collaboration.js';

/** Keep the channel instance stable. Changing its identity clears prior content synchronously. */
export function useSharedDocument<T>(
  channel: Channel<T>,
  merge?: (base: T, mine: T, theirs: T) => Resolution<T>,
) {
  type State = { channel: Channel<T>; session?: Session<T>; error?: string; saving?: boolean };
  const [current, update] = useState<State>({ channel });
  const state = current.channel === channel ? current : undefined,
    session = state?.session;
  const life = useRef<AbortController | null>(null);
  const resolver = useRef(merge);
  resolver.current = merge;
  const pending = useRef(false),
    queued = useRef(false),
    sequence = useRef(0);
  const refresh = useCallback(async () => {
    const signal = life.current?.signal;
    if (!signal || signal.aborted) return;
    if (pending.current) {
      queued.current = true;
      return;
    }
    const seq = ++sequence.current;
    try {
      const next = await channel.read(signal);
      if (signal.aborted || seq !== sequence.current) return;
      update(prev => ({
        channel,
        session:
          prev.channel === channel && prev.session
            ? reconcile(prev.session, next, resolver.current)
            : startSession(next),
      }));
    } catch {
      if (!signal.aborted && seq === sequence.current) update(prev => ({ ...prev, error: 'read' }));
    }
  }, [channel]);
  useEffect(() => {
    const ctl = (life.current = new AbortController());
    pending.current = false;
    queued.current = false;
    update({ channel });
    void refresh();
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = channel.subscribe(refresh);
    } catch {
      sequence.current++;
      update({ channel, error: 'subscribe' });
    }
    return () => {
      ctl.abort();
      unsubscribe?.();
    };
  }, [channel, refresh]);
  async function save() {
    const signal = life.current?.signal;
    if (!signal || signal.aborted || !session?.dirty || session.conflict || pending.current) return;
    pending.current = true;
    sequence.current++;
    update(prev => ({ ...prev, saving: true }));
    try {
      const result = await channel.write(session.base.version, session.draft, signal);
      if (signal.aborted) return;
      update(prev => {
        if (prev.channel !== channel || !prev.session) return prev;
        const local = prev.session;
        if (!result.ok)
          return { channel, session: reconcile(local, result.current, resolver.current) };
        const next = startSession(result.current);
        // Keep any input made after the server request started.
        if (!Object.is(local.draft, session.draft))
          return {
            channel,
            session: { ...next, draft: local.draft, dirty: !Object.is(local.draft, next.draft) },
          };
        return { channel, session: next };
      });
    } catch {
      if (!signal.aborted) update(prev => ({ ...prev, saving: false, error: 'write' }));
    } finally {
      if (!signal.aborted) {
        pending.current = false;
        if (queued.current) {
          queued.current = false;
          void refresh();
        }
      }
    }
  }
  function change(draft: T) {
    update(prev =>
      prev.channel === channel && prev.session
        ? {
            ...prev,
            session: {
              ...prev.session,
              draft,
              dirty: !!prev.saving || !Object.is(draft, prev.session.base.value),
            },
          }
        : prev,
    );
  }
  function resolve(choice: 'local' | 'remote') {
    if (!session?.conflict) return;
    const next = startSession(session.conflict);
    update({
      channel,
      session: choice === 'remote' ? next : { ...next, dirty: true, draft: session.draft },
    });
  }
  return { session, error: state?.error, saving: !!state?.saving, change, save, resolve, refresh };
}
