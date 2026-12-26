'use client';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from '../locale.js';
import { Button } from '../button.js';
import { DiffView } from '../diff-view.js';
import { Textarea } from '../textarea.js';
export type CodeProps = {
  value: string;
  label: string;
  onChange: (value: string) => void;
  language?: 'javascript' | 'typescript' | 'markdown' | 'text';
  readOnly?: boolean;
  baseline?: string;
  diagnostics?: {
    from: number;
    to: number;
    severity: 'warning' | 'info' | 'error';
    message: string;
  }[];
};
/** Load a viewport-based CodeMirror editor on mount, with diagnostics, history, search and optional diff. */
export function CodeEditor(props: CodeProps) {
  const { value, label, onChange, baseline, language, readOnly } = props,
    en = useLocale() === 'en-US';
  const [diff, show] = useState(false),
    [fallback, fail] = useState(false);
  const host = useRef<HTMLDivElement>(null),
    api = useRef<ReturnType<typeof import('./cm.js').mount> | null>(null),
    latest = useRef(props);
  useEffect(() => {
    latest.current = props;
    api.current?.sync(props);
  });
  useEffect(() => {
    let active = true;
    import('./cm.js')
      .then(({ mount }) => {
        if (!active || !host.current) return;
        api.current = mount(host.current, latest.current, v => latest.current.onChange(v));
        api.current.sync(latest.current);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
      api.current?.destroy();
      api.current = null;
    };
  }, [language, readOnly, label]);
  return (
    <div className="rw-pro-stack">
      <div className="rw-pro-row">
        <strong>{label}</strong>
        {!fallback && (
          <Button size="sm" variant="quiet" onClick={() => api.current?.search()}>
            {en ? 'Search' : '查找替换'}
          </Button>
        )}
        {baseline !== undefined && (
          <Button size="sm" variant="outline" aria-pressed={diff} onClick={() => show(!diff)}>
            Diff
          </Button>
        )}
      </div>
      {fallback ? (
        <Textarea
          aria-label={label}
          readOnly={readOnly}
          value={value}
          onChange={e => onChange(e.target.value)}
        />
      ) : (
        <div className="rw-code-host" ref={host} />
      )}
      {diff && baseline !== undefined && <DiffView kind="code" before={baseline} after={value} />}
    </div>
  );
}
