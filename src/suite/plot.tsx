'use client';
import { useMemo, useRef, useState } from 'react';
import { Button } from '../button.js';
import { useLocale } from '../locale.js';
import { downloadCsv, tableCsv } from '../table-csv.js';

export interface MetricRow {
  label: string;
  values: (number | null)[];
  at?: number;
  event?: string;
  /** Group for nested treemap rectangles. */
  group?: string;
  /** Sankey destination. label is the source. */
  to?: string;
}
export interface MetricSpec {
  kind: 'trend' | 'box' | 'gantt' | 'treemap' | 'sankey';
  series: { name: string; style?: 'line' | 'area' | 'bar' }[];
  rows: MetricRow[];
  threshold?: number;
}
export interface MetricProps {
  spec: MetricSpec;
  label: string;
  cursor?: number;
  onCursor?: (index: number) => void;
  range?: [number, number];
  onRange?: (range: [number, number]) => void;
}
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const inks = ['--rw-info', '--rw-focus', '--rw-success', '--rw-warning', '--rw-ink'];
const color = (i: number) => 'var(' + inks[i % inks.length] + ')';
const fmt = (n: number) => +n.toPrecision(4);
export function sampleRows(data: MetricRow[], count: number) {
  if (data.length <= count || count < 4) return data;
  const size = Math.ceil(data.length / Math.floor(count / 2)),
    out = new Set([0, data.length - 1]);
  for (let i = 0; i < data.length; i += size) {
    const low: number[] = [],
      high: number[] = [];
    for (let j = i; j < Math.min(i + size, data.length); j++) {
      if (data[j].event) out.add(j);
      data[j].values.forEach((v, s) => {
        if (!finite(v)) {
          if (finite(data[j - 1]?.values[s])) out.add(j);
          return;
        }
        if (low[s] === undefined || v < data[low[s]].values[s]!) low[s] = j;
        if (high[s] === undefined || v > data[high[s]].values[s]!) high[s] = j;
      });
    }
    low.forEach(x => out.add(x));
    high.forEach(x => out.add(x));
  }
  return [...out].sort((a, b) => a - b).map(i => data[i]);
}
function blocks(data: MetricRow[], flow: boolean) {
  const valid = data.filter(r => finite(r.values[0]) && r.values[0] > 0);
  const sum = valid.reduce((s, r) => s + r.values[0]!, 0);
  const keys = [...new Set(valid.map(r => (flow ? r.label : (r.group ?? ''))))];
  const ends = [...new Set(valid.map(r => r.to ?? '—'))];
  const totals = (list: string[], key: (r: MetricRow) => string) =>
    list.map(k => valid.filter(r => key(r) === k).reduce((s, r) => s + r.values[0]!, 0));
  const left = totals(keys, r => (flow ? r.label : (r.group ?? ''))),
    right = totals(ends, r => r.to ?? '—');
  const offset = (items: number[], i: number) => items.slice(0, i).reduce((a, b) => a + b, 0);
  const used = keys.map(() => 0),
    received = ends.map(() => 0);
  return valid.map((r, i) => {
    const a = keys.indexOf(flow ? r.label : (r.group ?? '')),
      b = ends.indexOf(r.to ?? '—'),
      value = r.values[0]!;
    const x = 54 + (offset(left, a) * 546) / sum,
      w = (left[a] * 546) / sum,
      y = 22 + (used[a] * 212) / left[a],
      h = (value * 212) / left[a];
    const from = 22 + ((offset(left, a) + used[a] + value / 2) * 212) / sum,
      to = 22 + ((offset(right, b) + received[b] + value / 2) * 212) / sum;
    const first = !used[a],
      last = !received[b];
    used[a] += value;
    received[b] += value;
    return (
      <g key={i}>
        <title>
          {r.label} {r.to} · {value}
        </title>
        {flow ? (
          <>
            <path
              d={'M105 ' + from + ' C290 ' + from + ' 350 ' + to + ' 533 ' + to}
              fill="none"
              stroke={color(a)}
              strokeOpacity=".65"
              strokeWidth={(value * 212) / sum}
            />
            {first && (
              <text x="100" y={27 + ((offset(left, a) + left[a] / 2) * 212) / sum} textAnchor="end">
                {r.label}
              </text>
            )}
            {last && (
              <text x="538" y={27 + ((offset(right, b) + right[b] / 2) * 212) / sum}>
                {r.to}
              </text>
            )}
          </>
        ) : (
          <>
            <rect
              x={x}
              y={y}
              width={Math.max(0, w - 2)}
              height={Math.max(0, h - 2)}
              fill={color(i)}
              fillOpacity=".18"
              stroke={color(i)}
            />
            {w > 54 && h > 26 && (
              <text x={x + 8} y={y + 19}>
                {r.label} · {value}
              </text>
            )}
          </>
        )}
      </g>
    );
  });
}
function save(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
/** Signed multi-series plots, gaps, box plots, Gantt ranges, grouped treemaps and two-column flows. */
export function InteractivePlot({ spec, label, cursor, onCursor, range, onRange }: MetricProps) {
  const en = useLocale() === 'en-US',
    svg = useRef<SVGSVGElement>(null);
  const [hidden, hide] = useState<number[]>([]),
    [hover, focus] = useState(0),
    [local, zoom] = useState<[number, number]>();
  const [start, drag] = useState<number>(),
    [notice, say] = useState('');
  const { kind, series, rows, threshold } = spec;
  const startAt = Math.max(0, Math.min(rows.length - 1, (range ?? local)?.[0] ?? 0));
  const endAt = Math.min(
    rows.length - 1,
    Math.max(startAt, (range ?? local)?.[1] ?? rows.length - 1),
  );
  const windowed = useMemo(() => rows.slice(startAt, endAt + 1), [rows, startAt, endAt]);
  const rendered = useMemo(
    () => (kind === 'trend' ? sampleRows(windowed, 420) : windowed),
    [kind, windowed],
  );
  const points = useMemo(() => new Map(windowed.map((r, i) => [r, i])), [windowed]);
  const index = Math.max(0, Math.min(windowed.length - 1, (cursor ?? hover) - startAt));
  const current = windowed[index];
  const [low, high] = useMemo(() => {
    let a = finite(threshold) ? Math.min(0, threshold) : 0,
      b = finite(threshold) ? Math.max(0, threshold) : 0;
    for (const r of windowed)
      r.values.forEach((v, i) => {
        if (finite(v) && !hidden.includes(i)) {
          a = Math.min(a, v);
          b = Math.max(b, v);
        }
      });
    return [a, b === a ? a + 1 : b];
  }, [windowed, threshold, hidden]);
  const time =
    windowed.length > 1 &&
    windowed.every((r, i) => finite(r.at) && (!i || r.at > windowed[i - 1].at!));
  const x = (i: number) =>
    58 +
    536 *
      (time
        ? (windowed[i].at! - windowed[0].at!) / (windowed.at(-1)!.at! - windowed[0].at!)
        : (i + 0.5) / windowed.length);
  const y = (n: number) => 232 - (210 * (n - low)) / (high - low);
  const horizontal = (n: number) => 55 + (540 * (n - low)) / (high - low);
  function point(px: number) {
    const rect = svg.current!.getBoundingClientRect();
    const col = ((px - rect.left) / rect.width) * 650;
    let a = 0,
      b = windowed.length - 1;
    while (a < b) {
      const i = (a + b) >> 1;
      if ((x(i) + x(i + 1)) / 2 < col) a = i + 1;
      else b = i;
    }
    return a;
  }
  function select(i: number) {
    focus(i + startAt);
    onCursor?.(i + startAt);
  }
  function setRange(pair: [number, number]) {
    zoom(pair);
    onRange?.(pair);
  }
  async function exportImage(png: boolean) {
    const el = svg.current;
    if (!el) return;
    const copy = el.cloneNode(true) as SVGSVGElement;
    const style = getComputedStyle(el);
    copy.setAttribute('width', '1300');
    copy.setAttribute('height', '540');
    for (const k of [...inks, '--rw-grid', '--rw-paper'])
      copy.style.setProperty(k, style.getPropertyValue(k));
    copy.style.color = style.color;
    const file = new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' });
    if (!png) {
      save(file, label + '.svg');
      return;
    }
    const image = new Image(),
      canvas = document.createElement('canvas');
    image.src = URL.createObjectURL(file);
    canvas.width = 1300;
    canvas.height = 540;
    try {
      await image.decode();
      canvas.getContext('2d')!.drawImage(image, 0, 0);
      canvas.toBlob(blob => {
        if (blob) save(blob, label + '.png');
        else say('PNG error');
      });
    } catch {
      say('PNG error');
    } finally {
      URL.revokeObjectURL(image.src);
    }
  }
  if (!current) return <p>{en ? 'No data' : '暂无数据'}</p>;
  const axes = kind === 'trend' || kind === 'box';
  return (
    <figure className="rw-metric rw-pro-stack">
      <figcaption>
        <strong>{label}</strong> · {current.label} {current.event} ·{' '}
        {current.values.map(v => v ?? '—').join(' / ')}
      </figcaption>
      <svg
        viewBox="0 0 650 270"
        tabIndex={axes ? 0 : undefined}
        onKeyDown={e => {
          if (!axes || !['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'].includes(e.key))
            return;
          e.preventDefault();
          if (e.key === 'Escape') {
            drag(undefined);
            setRange([0, rows.length - 1]);
            return;
          }
          select(
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? windowed.length - 1
                : Math.min(
                    windowed.length - 1,
                    Math.max(0, index + (e.key === 'ArrowLeft' ? -1 : 1)),
                  ),
          );
        }}
        role="img"
        aria-label={label}
        ref={svg}
        fontSize="13"
        fill="currentColor"
        onPointerDown={e => {
          if (!axes) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const i = point(e.clientX);
          drag(i);
          select(i);
        }}
        onPointerMove={e => {
          if (axes) select(point(e.clientX));
        }}
        onPointerCancel={() => drag(undefined)}
        onPointerUp={e => {
          const end = point(e.clientX);
          if (start !== undefined && start !== end)
            setRange([startAt + Math.min(start, end), startAt + Math.max(start, end)]);
          drag(undefined);
        }}
      >
        <rect width="650" height="270" fill="var(--rw-paper)" />
        {axes && (
          <>
            {[low, (low + high) / 2, high].map((v, i) => (
              <g key={i}>
                <text x="49" textAnchor="end" y={y(v) + 4}>
                  {fmt(v)}
                </text>
                <path d={'M55 ' + y(v) + 'H603'} stroke="var(--rw-grid)" />
              </g>
            ))}
            <path d={'M55 ' + y(0) + 'H603'} stroke="currentColor" />
            {finite(threshold) && (
              <path d={'M55 ' + y(threshold) + 'H603'} stroke={color(1)} strokeDasharray="5 3" />
            )}
            <text x="54" y="257">
              {windowed[0].label}
            </text>
            <text x="600" y="257" textAnchor="end">
              {windowed.at(-1)?.label}
            </text>
          </>
        )}
        {kind === 'trend' &&
          series.map((s, j) => {
            if (hidden.includes(j)) return null;
            const paths: string[][] = [];
            let run: string[] = [];
            const bars = rendered.map((p, i) => {
              const v = p.values[j],
                cx = x(points.get(p)!);
              if (!finite(v)) {
                run = [];
                return null;
              }
              if (s.style === 'bar') {
                const w = 480 / rendered.length / series.length;
                return (
                  <rect
                    key={i}
                    x={cx - (w * series.length) / 2 + w * j}
                    y={Math.min(y(0), y(v))}
                    width={w}
                    height={Math.abs(y(v) - y(0))}
                    fill={color(j)}
                  />
                );
              }
              if (!run.length) paths.push(run);
              run.push(cx + ',' + y(v));
              return null;
            });
            return (
              <g key={s.name}>
                {bars}
                {paths.map((line, i) => {
                  const from = line[0].split(',')[0],
                    to = line.at(-1)!.split(',')[0];
                  return (
                    <g key={i}>
                      {s.style === 'area' && (
                        <polygon
                          points={from + ',' + y(0) + ' ' + line.join(' ') + ' ' + to + ',' + y(0)}
                          fill={color(j)}
                          opacity=".18"
                        />
                      )}
                      {line.length === 1 ? (
                        <circle cx={from} cy={line[0].split(',')[1]} r="3" fill={color(j)} />
                      ) : (
                        <polyline
                          points={line.join(' ')}
                          stroke={color(j)}
                          strokeWidth="2"
                          fill="none"
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        {kind === 'box' &&
          rendered.map((r, i) => {
            if (r.values.length !== 5 || !r.values.every(finite)) return null;
            const [a, b, m, d, e] = r.values;
            return (
              <g key={i} transform={'translate(' + x(i) + ',0)'} stroke={color(i)}>
                <path d={'M0 ' + y(a) + 'V' + y(e) + 'M-7 ' + y(a) + 'h14M-7 ' + y(e) + 'h14'} />
                <rect
                  x="-15"
                  y={y(d)}
                  width="30"
                  height={Math.max(0, y(b) - y(d))}
                  fill="var(--rw-paper)"
                />
                <path d={'M-15 ' + y(m) + 'h30'} strokeWidth="3" />
              </g>
            );
          })}
        {kind === 'gantt' &&
          rendered.map((r, i) => {
            const [a, b] = r.values;
            if (!finite(a) || !finite(b) || b < a) return null;
            const band = 204 / rendered.length;
            return (
              <g key={i}>
                <text x={horizontal(a)} y={24 + band * i}>
                  {r.label}
                </text>
                <rect
                  x={horizontal(a)}
                  y={29 + band * i}
                  width={horizontal(b) - horizontal(a)}
                  height={band * 0.55}
                  fill={color(i)}
                />
              </g>
            );
          })}
        {(kind === 'sankey' || kind === 'treemap') && blocks(rendered, kind === 'sankey')}
        {axes && (
          <>
            {rendered.map(
              (r, i) =>
                r.event && (
                  <text key={i} x={x(points.get(r)!)} y="16" fill={color(1)}>
                    ! {r.event}
                  </text>
                ),
            )}
            {start !== undefined && start < windowed.length && (
              <rect
                x={Math.min(x(index), x(start))}
                y="22"
                width={Math.abs(x(index) - x(start))}
                height="210"
                fill={color(0)}
                opacity=".1"
              />
            )}
            <path
              d={
                'M' +
                x(index) +
                ' 20V232' +
                (finite(current.values[0]) ? 'M55 ' + y(current.values[0]) + 'H603' : '')
              }
              stroke="currentColor"
              strokeDasharray="3 3"
            />
          </>
        )}
      </svg>
      <div className="rw-pro-row">
        {kind === 'trend' &&
          series.map((s, i) => (
            <Button
              size="sm"
              key={s.name}
              variant="outline"
              aria-pressed={!hidden.includes(i)}
              onClick={() =>
                hide(hidden.includes(i) ? hidden.filter(x => x !== i) : [...hidden, i])
              }
            >
              {s.name}
            </Button>
          ))}
        <Button size="sm" variant="quiet" disabled={!index} onClick={() => select(index - 1)}>
          {en ? 'Previous' : '前一项'}
        </Button>
        <Button
          size="sm"
          variant="quiet"
          disabled={index === windowed.length - 1}
          onClick={() => select(index + 1)}
        >
          {en ? 'Next' : '后一项'}
        </Button>
        {axes && (
          <Button size="sm" variant="outline" onClick={() => setRange([0, rows.length - 1])}>
            {en ? 'Reset zoom' : '还原缩放'}
          </Button>
        )}
        {['SVG', 'PNG', 'CSV'].map(type => (
          <Button
            size="sm"
            key={type}
            variant="quiet"
            onClick={() =>
              type === 'CSV'
                ? downloadCsv(
                    tableCsv(windowed, [
                      { id: 'label', header: 'Label', value: r => r.label },
                      { id: 'to', header: 'Target', value: r => r.to },
                      ...Array.from(
                        { length: windowed.reduce((m, r) => Math.max(m, r.values.length), 0) },
                        (_, i) => ({
                          id: 'v' + i,
                          header: series[i]?.name ?? String(i + 1),
                          value: (r: MetricRow) => r.values[i],
                        }),
                      ),
                    ]),
                    label + '.csv',
                  )
                : void exportImage(type === 'PNG')
            }
          >
            {type}
          </Button>
        ))}
      </div>
      <span role="status">{notice}</span>
    </figure>
  );
}
