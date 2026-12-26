'use client';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { StreamingMarkdown } from '../streaming-markdown.js';
import { CodeBlock } from '../code-block.js';

function readThemePalette(node: Element | null) {
  const scope = node?.closest('[data-rw-theme]') ?? node;
  if (!scope || typeof getComputedStyle !== 'function') {
    return { bg: '#faf7f0', fg: '#191816', accent: '#af3422' };
  }
  const style = getComputedStyle(scope);
  return {
    bg: style.getPropertyValue('--rw-paper').trim() || '#faf7f0',
    fg: style.getPropertyValue('--rw-ink').trim() || '#191816',
    accent: style.getPropertyValue('--rw-accent').trim() || '#af3422',
  };
}

function Embedded({ kind, source }: { kind: string; source: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [output, set] = useState('');
  useEffect(() => {
    let live = true;
    set('');
    async function render() {
      if (source.length > 16000) throw Error('Too long');
      if (kind === 'mermaid') {
        const { renderMermaidSVG } = await import('beautiful-mermaid');
        const palette = readThemePalette(containerRef.current);
        return (
          'data:image/svg+xml;charset=utf-8,' +
          encodeURIComponent(renderMermaidSVG(source, palette))
        );
      }
      const { default: math } = await import('katex');
      return math.renderToString(source, {
        trust: false,
        strict: 'error',
        throwOnError: true,
        displayMode: true,
        output: 'mathml',
        maxExpand: 500,
        maxSize: 20,
      });
    }
    render()
      .then(s => {
        if (live) set(s);
      })
      .catch(() => {
        if (live) set('');
      });
    return () => {
      live = false;
    };
  }, [kind, source]);
  if (!output)
    return (
      <div ref={containerRef}>
        <CodeBlock code={source} language={kind} label={kind} />
      </div>
    );
  if (kind === 'mermaid')
    return (
      <figure ref={containerRef}>
        <img style={{ maxWidth: '100%' }} alt={source} src={output} />
      </figure>
    );
  return (
    <div
      ref={containerRef}
      style={{ overflow: 'auto' }}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: KaTeX MathML output with trust:false and strict:'error'
      dangerouslySetInnerHTML={{ __html: output }}
    />
  );
}
function Syntax({ source, ts }: { source: string; ts: boolean }) {
  const [parts, set] = useState<{ text: string; name: string }[]>([]);
  useEffect(() => {
    let live = true;
    set([]);
    if (source.length <= 100000)
      import('./cm.js')
        .then(m => {
          if (live) set(m.tokens(source, ts));
        })
        .catch(() => {});
    return () => {
      live = false;
    };
  }, [source, ts]);
  return (
    <pre>
      <code>
        {parts.length
          ? parts.map((p, i) => (
              <span key={i} className={p.name}>
                {p.text}
              </span>
            ))
          : source}
      </code>
    </pre>
  );
}
const Chunk = memo(function Chunk({ text, streaming }: { text: string; streaming: boolean }) {
  const code = /^\x60{3}(js|javascript|ts|typescript)\s*\n([\s\S]*?)\n\x60{3}\s*$/.exec(
    text.trim(),
  );
  if (code) return <Syntax source={code[2]} ts={code[1].startsWith('t')} />;
  const block = /^\x60{3}(mermaid|math|latex)\s*\n([\s\S]*?)\n\x60{3}\s*$/.exec(text.trim());
  if (block) return <Embedded kind={block[1]} source={block[2]} />;
  const equation = /^\$\$([\s\S]+?)\$\$$/.exec(text.trim());
  if (equation) return <Embedded kind="math" source={equation[1]} />;
  return <StreamingMarkdown markdown={text} streaming={streaming} />;
});
export function splitBlocks(source: string) {
  const blocks: string[] = [];
  let buffer = '',
    delimiter = '';
  for (const line of source.split('\n')) {
    const marker = /^\s*(\x60{3,}|~{3,}|\$\$)/.exec(line)?.[1];
    if (marker && !delimiter) {
      if (buffer.trim()) blocks.push(buffer);
      buffer = '';
      delimiter = marker;
      if (marker === '$$' && line.trim().length > 3 && line.trim().endsWith('$$')) delimiter = '';
    } else if (marker === delimiter && line.trim() === delimiter && delimiter) {
      delimiter = '';
      blocks.push(buffer + line);
      buffer = '';
      continue;
    }
    buffer += line + '\n';
    if (!delimiter && !line.trim() && buffer.length > 2048) {
      blocks.push(buffer);
      buffer = '';
    }
  }
  if (buffer) blocks.push(buffer.slice(0, -1));
  return blocks;
}
/** Render incremental Markdown with isolated Mermaid diagrams and MathML equations. */
export function RichMarkdown({
  source,
  streaming = false,
}: {
  source: string;
  streaming?: boolean;
}) {
  const chunks = useMemo(() => splitBlocks(source), [source]);
  return (
    <div className="rw-rich-md">
      {chunks.map((text, i) => (
        <Chunk key={i} text={text} streaming={streaming && i === chunks.length - 1} />
      ))}
    </div>
  );
}
/** Preview generated HTML in an opaque sandbox with scripts and remote resources blocked. */
export function ArtifactPreview({
  title,
  source,
  format = 'markdown',
}: {
  title: string;
  source: string;
  format?: 'markdown' | 'html' | 'text';
}) {
  if (format === 'text') return <pre>{source}</pre>;
  if (format === 'markdown') return <RichMarkdown source={source} />;
  const html = source.replace(/<meta\b[^>]*>/gi, '');
  return (
    <iframe
      sandbox=""
      referrerPolicy="no-referrer"
      title={title}
      style={{ width: '100%', minHeight: 260, background: 'var(--rw-paper, #ffffff)' }}
      srcDoc={
        "<!doctype html><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'\">" +
        html
      }
    />
  );
}
