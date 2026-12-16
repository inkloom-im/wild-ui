import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../src';
import './docs-code.css';

type PanelProps = {
  title: string;
  regionLabel?: string;
  code: string;
  children?: ReactNode;
  className?: string;
  en?: boolean;
  /** One short name for the main example, descriptive labels for secondary examples. */
  primary?: boolean;
  lang?: string;
};

function Source({ code }: { code: string }) {
  const tokens = code.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\/\/[^\n]*|\b(?:import|export|default|from|return|const|function|true|false|async|await|type|interface)\b|<\/?[A-Za-z][\w.]*)/g);
  return tokens.map((token, i) => i % 2 === 0 ? token : <span key={i} className={
    token.startsWith('//') ? 'ds-comment' : token.startsWith('<') ? 'ds-tag' : /^['"]/.test(token) ? 'ds-value' : 'ds-keyword'
  }>{token}</span>);
}

export function ExamplePanel({ title, regionLabel, code, children, className = '', en = false, primary, lang = 'tsx' }: PanelProps) {
  const id = useId();
  const source = useRef<HTMLElement>(null);
  const [reading, read] = useState(!children);
  const [notice, notify] = useState('');
  const [manual, select] = useState(false);
  const lastCode = useRef(code);
  useLayoutEffect(() => {
    lastCode.current = code;
    notify(''); select(false);
  }, [code]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => notify(''), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useLayoutEffect(() => {
    if (!manual || !reading || !source.current) return;
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(source.current);
      selection.removeAllRanges();
      selection.addRange(range);
      source.current.scrollIntoView({ block: 'nearest' });
    }
    notify(selection ? en ? 'Selected. Copy manually.' : '已选中，请手动复制' : en ? 'Select and copy the text.' : '请手动选择代码');
    select(false);
  }, [manual, reading, en]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      if (lastCode.current === code) notify(en ? 'Copied' : '已复制');
    } catch {
      if (lastCode.current === code) { read(true); select(true); }
    }
  }
  const toggle = reading ? 'Preview' : 'View Code';
  const copyLabel = en ? 'Copy code' : '复制代码';
  return <div className={'docs-example ' + className} data-mode={reading ? 'code' : 'preview'}>
    <div className="docs-example-toolbar">
      <strong>{title}</strong>
      <div className="docs-example-actions site-toolbar site-toolbar-primary">
        <span role="status">{notice}</span>
        {children && <Button type="button" size="sm" variant="quiet" aria-controls={id} aria-expanded={reading}
          title={reading ? '返回预览' : '查看代码'} onClick={() => { read(!reading); notify(''); }}>
          <span aria-hidden="true">{reading ? '◉' : '</>'}</span>{toggle}
        </Button>}
        <Button type="button" size="icon" variant="quiet" onClick={copy}
          aria-label={primary ? copyLabel : en ? 'Copy ' + title + ' code' : '复制「' + title + '」的代码'} title={copyLabel}>
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" width="16" height="16">
            <rect x="7" y="7" width="10" height="10" rx="2"/><path d="M13 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h1"/>
          </svg>
        </Button>
      </div>
    </div>
    {children && <div className="docs-example-preview" hidden={reading}>{children}</div>}
    <div id={id} role="region" aria-label={regionLabel ?? (primary ? '代码示例' : title + ' · ' + lang)}>
      {(reading || primary) && <pre className="docs-example-code" hidden={!reading} tabIndex={0} aria-label={primary ? 'TSX 示例' : title + ' ' + lang}>
        <code ref={source}><Source code={code}/></code>
      </pre>}
    </div>
  </div>;
}
