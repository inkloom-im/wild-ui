'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { peaks } from '../production/query.js';
import { Button } from '../button.js';
import { ThemedSelect } from '../themed-select.js';
import { DockLayout } from '../suite/dock.js';
import { useLocale } from '../locale.js';
import { MatrixGrid, type MatrixColumn } from './matrix.js';

export type Metric = {
  id: string;
  label: string;
  value: number;
  secondary?: number;
  links?: string[];
  children?: Metric[];
  date?: string;
};
const titles = ['热力图', '日历热力图', '漏斗图', '瀑布图', '仪表盘', '网络关系图', '双轴趋势'];
const kinds = ['heatmap', 'calendar', 'funnel', 'waterfall', 'gauge', 'network', 'axes'] as const;
export type InsightKind = (typeof kinds)[number];
export function ranges(data: Metric[]) {
  let total = 0,
    low = 0,
    high = 0,
    max = 1,
    other = 1;
  const starts = data.map(d => {
    const start = total;
    total += d.value;
    low = Math.min(low, total);
    high = Math.max(high, total);
    max = Math.max(max, Math.abs(d.value));
    other = Math.max(other, Math.abs(d.secondary ?? 0));
    return start;
  });
  return { starts, low, high, max, other, total };
}
export function sampled<T>(data: T[], limit = 360) {
  const count = Math.min(data.length, Math.max(2, Math.trunc(limit)));
  return count === data.length
    ? data
    : Array.from(
        { length: count },
        (_, i) => data[Math.round((i * (data.length - 1)) / (count - 1))],
      );
}
/** Interactive, theme-aware charts with a tabular equivalent. Calendar dates are interpreted in UTC. */
export function InsightChart({
  data,
  kind,
  label,
  selected,
  onSelect,
  tooltip,
  threshold,
  onBrush,
}: {
  threshold?: number;
  onBrush?: (start: Metric, end: Metric) => void;
  data: Metric[];
  kind: InsightKind;
  label: string;
  selected?: string;
  onSelect?: (d: Metric) => void;
  tooltip?: (d: Metric) => ReactNode;
}) {
  const en = useLocale() === 'en-US',
    [table, show] = useState(false),
    [hover, hint] = useState<string>();
  const brush = useRef<number | undefined>(undefined);
  const [limit, grow] = useState(48);
  const rows = useMemo(
    () =>
      kind === 'calendar'
        ? data.slice(0, 366)
        : kind === 'axes'
          ? peaks(data, 360, d => d.value)
          : sampled(data, kind === 'network' ? 80 : kind === 'funnel' ? 24 : 360),
    [data, kind],
  );
  const choices = useMemo(() => rows.map(d => ({ value: d.id, label: d.label })), [rows]);
  useEffect(() => {
    if (limit >= rows.length) return;
    const id = requestAnimationFrame(() => grow(n => n + 48));
    return () => cancelAnimationFrame(id);
  }, [limit, rows.length]);
  const points = rows.slice(0, limit),
    n = rows.length || 1,
    w = 536 / n,
    cols = Math.ceil(Math.sqrt(n * 2));
  const { starts, low, high, max, other } = ranges(rows);
  const active = data.find(x => x.id === (hover ?? selected)) ?? rows[0];
  const pos = (i: number) => [
    300 + 218 * Math.sin((i * 2 * Math.PI) / n),
    152 - 120 * Math.cos((i * 2 * Math.PI) / n),
  ];
  const indices = new Map(rows.map((p, i) => [p.id, i]));
  const dates = rows.map(r => Date.parse(r.date ?? '')),
    base = Math.min(...dates.filter(Number.isFinite));
  const accent = 'var(--rw-action-face)',
    ink = 'var(--rw-ink)',
    line = 'var(--rw-success)';
  const y = (v: number) => 282 - (260 * (v - low)) / (high - low || 1);
  function shape(d: Metric, i: number) {
    const v = d.value,
      q = Math.abs(v) / max,
      x = 32 + i * w;
    if (kind === 'heatmap' || kind === 'calendar') {
      const calendar = kind === 'calendar',
        width = calendar ? 10 : 540 / cols,
        height = calendar ? 36 : 260 / Math.ceil(n / cols);
      const day = Number.isFinite(dates[i])
        ? Math.floor((dates[i] - base) / 86400000) + new Date(base).getUTCDay()
        : i;
      return (
        <rect
          x={30 + (calendar ? Math.floor(day / 7) : i % cols) * width}
          y={22 + (calendar ? day % 7 : Math.floor(i / cols)) * height}
          width={Math.max(1, width - 1)}
          height={height - 2}
          rx="2"
          opacity={0.15 + 0.85 * q}
        />
      );
    }
    if (kind === 'funnel') {
      const a = 260 * q,
        b = (260 * Math.abs(rows[i + 1]?.value ?? v)) / max,
        t = 16 + (i * 272) / n;
      return (
        <path
          d={
            'M' +
            (300 - a) +
            ' ' +
            t +
            'h' +
            a * 2 +
            'L' +
            (300 + b) +
            ' ' +
            (t + 272 / n - 2) +
            'h-' +
            2 * b +
            'Z'
          }
          opacity={1 - (0.6 * i) / n}
        />
      );
    }
    if (kind === 'waterfall') {
      const start = y(starts[i]),
        end = y(starts[i] + v);
      return (
        <g>
          <rect
            x={x}
            y={Math.min(start, end)}
            width={w * 0.82}
            height={Math.max(1, Math.abs(start - end))}
            fill={v < 0 ? accent : line}
          />
          <path d={'M' + x + ' ' + end + 'h' + w} stroke={ink} strokeDasharray="2 3" />
        </g>
      );
    }
    if (kind === 'network') {
      const [cx, cy] = pos(i);
      return (
        <g>
          <circle cx={cx} cy={cy} r={6 + 12 * q} />
          {n < 13 && (
            <text x={cx} y={cy + 28} textAnchor="middle" fill={ink}>
              {d.label.slice(0, 12)}
            </text>
          )}
        </g>
      );
    }
    return (
      <rect
        x={x}
        y={152 - Math.max(0, v / max) * 120}
        width={w * 0.8}
        height={Math.max(1, q * 120)}
      />
    );
  }
  function pick(d: Metric) {
    hint(undefined);
    onSelect?.(d);
  }
  return (
    <figure className="rw-insight">
      <figcaption className="rw-pro-row">
        <strong>{label}</strong>
        <Button variant="outline" size="sm" aria-pressed={table} onClick={() => show(!table)}>
          {en ? 'Data table' : '数据表'}
        </Button>
      </figcaption>
      {!active ? (
        <p>{en ? 'No data' : '暂无数据'}</p>
      ) : table ? (
        <div className="rw-pro-preview">
          <table>
            <thead>
              <tr>
                <th>{label}</th>
                <th>Y1</th>
                <th>Y2</th>
              </tr>
            </thead>
            <tbody>
              {data.map(d => (
                <tr key={d.id}>
                  <th scope="row">
                    <Button variant="quiet" size="sm" onClick={() => pick(d)}>
                      {d.label}
                    </Button>
                  </th>
                  <td>{d.value}</td>
                  <td>{d.secondary ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <svg
            onPointerDown={e => {
              if (kind !== 'axes' || !onBrush || !e.isPrimary || e.button !== 0) return;
              brush.current = e.clientX;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerCancel={() => {
              brush.current = undefined;
            }}
            onPointerUp={e => {
              const start = brush.current;
              brush.current = undefined;
              if (
                !onBrush ||
                start === undefined ||
                Math.abs(start - e.clientX) < 8 ||
                !rows.length
              )
                return;
              const box = e.currentTarget.getBoundingClientRect();
              const point = (x: number) =>
                rows[
                  Math.min(
                    rows.length - 1,
                    Math.max(0, Math.floor((((x - box.left) * 600) / box.width - 32) / w)),
                  )
                ];
              onBrush(point(Math.min(start, e.clientX)), point(Math.max(start, e.clientX)));
            }}
            viewBox="0 0 600 310"
            role="img"
            aria-label={label + ' · ' + active.label + ' ' + active.value}
          >
            {kind === 'network' &&
              points.flatMap((d, i) =>
                d.links?.map((id, k) => {
                  const to = indices.get(id);
                  if (to === undefined) return null;
                  return (
                    <line
                      key={i + '-' + k}
                      x1={pos(i)[0]}
                      y1={pos(i)[1]}
                      x2={pos(to)[0]}
                      y2={pos(to)[1]}
                      stroke="var(--rw-outline)"
                    />
                  );
                }),
              )}
            {kind === 'gauge' ? (
              <g>
                {[false, true].map(filled => (
                  <path
                    key={String(filled)}
                    d="M100 250 A200 200 0 0 1 500 250"
                    fill="none"
                    strokeWidth="36"
                    pathLength={100}
                    strokeDasharray={
                      filled ? Math.max(0, Math.min(100, active.value)) + ' 100' : undefined
                    }
                    stroke={filled ? accent : 'var(--rw-recessed)'}
                  />
                ))}
                <text x="300" y="222" fontSize="52" fill={ink} textAnchor="middle">
                  {active.value}%
                </text>
              </g>
            ) : (
              points.map((d, i) => (
                <g
                  key={d.id}
                  onMouseEnter={() => hint(d.id)}
                  onMouseLeave={() => hint(undefined)}
                  onClick={() => pick(d)}
                  fill={
                    kind === 'axes' && threshold !== undefined && d.value > threshold
                      ? 'var(--rw-danger)'
                      : d.value < 0
                        ? line
                        : accent
                  }
                  stroke={d.id === selected ? ink : 'none'}
                  strokeWidth={3}
                >
                  <title>{d.label + ' ' + d.value}</title>
                  {shape(d, i)}
                </g>
              ))
            )}
            {kind === 'axes' && (
              <g pointerEvents="none">
                <path d="M30 30v244 M570 30v244 M30 152h540" stroke={ink} />
                <text x="6" y="20" fill={ink}>
                  {max}
                </text>
                <text x="594" y="20" textAnchor="end" fill={line}>
                  {other}
                </text>
                {threshold !== undefined &&
                  Number.isFinite(threshold) &&
                  Math.abs(threshold) <= max && (
                    <line
                      x1={30}
                      x2={570}
                      y1={152 - (threshold / max) * 120}
                      y2={152 - (threshold / max) * 120}
                      stroke={ink}
                      strokeDasharray="5 4"
                      strokeWidth="2"
                    />
                  )}
                <polyline
                  fill="none"
                  strokeWidth="3"
                  stroke={line}
                  points={points
                    .map((d, i) =>
                      [32 + (i + 0.4) * w, 152 - ((d.secondary ?? 0) / other) * 120].join(','),
                    )
                    .join(' ')}
                />
              </g>
            )}
          </svg>
          <div className="rw-pro-row">
            <ThemedSelect
              label={label}
              value={active.id}
              options={
                indices.has(active.id)
                  ? choices
                  : [{ value: active.id, label: active.label }, ...choices]
              }
              onValueChange={id => {
                const d = data.find(x => x.id === id);
                if (d) {
                  hint(d.id);
                  onSelect?.(d);
                }
              }}
            />
            <output>
              {tooltip
                ? tooltip(active)
                : active.label +
                  ' · ' +
                  active.value +
                  (active.secondary !== undefined ? ' / ' + active.secondary : '')}
            </output>
          </div>
        </>
      )}
    </figure>
  );
}
const fields: MatrixColumn<Metric>[] = [
  { key: 'label', label: 'ID', read: r => r.label },
  { key: 'value', label: 'Y1', read: r => r.value },
  { key: 'secondary', label: 'Y2', read: r => r.secondary },
];
/** Drill into hierarchical metrics, link the grid, rotate charts and export a reusable dashboard description. */
export function DashboardStudio({
  data,
  label,
  storageKey,
}: {
  data: Metric[];
  label: string;
  storageKey?: string;
}) {
  const en = useLocale() === 'en-US',
    [kind, mode] = useState<InsightKind>('heatmap'),
    [playing, play] = useState(false);
  const [path, go] = useState<string[]>([]),
    [selected, pick] = useState<string>(),
    [map, save] = useState<object>({});
  const board = useRef<HTMLDivElement>(null);
  const rows = path.reduce((list, k) => list.find(d => d.id === k)?.children ?? [], data);
  const current = rows.find(d => d.id === selected) ?? rows[0];
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => mode(k => kinds[(kinds.indexOf(k) + 1) % kinds.length]), 5000);
    return () => clearInterval(id);
  }, [playing]);
  function exportJSON() {
    const a = document.createElement('a');
    a.download = 'dashboard.json';
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ label, kind, path, layout: map }, null, 2)], {
        type: 'application/json',
      }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  return (
    <div className="rw-board rw-pro-stack" ref={board}>
      <div className="rw-pro-row rw-dashboard-toolbar">
        <ThemedSelect
          label={en ? 'Chart type' : '图表类型'}
          value={kind}
          options={kinds.map((k, i) => ({ value: k, label: en ? k : titles[i] }))}
          onValueChange={next => {
            const match = kinds.find(k => k === next);
            if (match) mode(match);
          }}
        />
        <Button
          variant="outline"
          disabled={!current?.children?.length}
          onClick={() => {
            go([...path, current.id]);
            pick(undefined);
          }}
        >
          {en ? 'Drill down' : '下钻'}
        </Button>
        <Button
          variant="outline"
          disabled={!path.length}
          onClick={() => {
            pick(path[path.length - 1]);
            go(path.slice(0, -1));
          }}
        >
          {en ? 'Back' : '上一级'}
        </Button>
        <Button variant="outline" aria-pressed={playing} onClick={() => play(!playing)}>
          {en ? 'Rotate' : '轮播'}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            void (
              document.fullscreenElement
                ? document.exitFullscreen()
                : board.current?.requestFullscreen?.()
            )?.catch(() => {});
          }}
        >
          {en ? 'Fullscreen' : '全屏'}
        </Button>
        <Button onClick={exportJSON}>JSON</Button>
      </div>
      <DockLayout
        storageKey={storageKey}
        onChange={save}
        items={[
          {
            id: 'chart',
            title: label,
            position: { x: 0, y: 0, w: 6, h: 12 },
            content: (
              <InsightChart
                label={label}
                data={rows}
                kind={kind}
                selected={current?.id}
                onSelect={d => pick(d.id)}
              />
            ),
          },
          {
            id: 'data',
            title: 'Y1 / Y2',
            position: { x: 6, y: 0, w: 6, h: 12 },
            content: (
              <MatrixGrid
                label={label}
                rows={rows}
                columns={fields}
                activeId={current?.id}
                onPick={r => pick(r.id)}
                onChange={() => {}}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
