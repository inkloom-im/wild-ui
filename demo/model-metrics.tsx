import { useMemo, useState } from 'react';
import { Chart, Segmented, Skeleton, Sparkline, StatCard, type SeriesPlotProps } from '../src';

type Reading = { family: string; requests: number; online: boolean };
const series = [
  { id: 'chat', label: '对话' }, { id: 'vision', label: '视觉' }, { id: 'other', label: '其他' },
];
const profiles = [
  [4, 3, 5, 8, 12, 9, 14, 10, 8, 12, 9, 6],
  [3, 5, 4, 6, 7, 12, 9, 14, 11, 8, 12, 9],
  [7, 5, 8, 12, 9, 6, 11, 8, 13, 10, 7, 4],
];
const groups = [
  { id: 'all', label: '全部模型' }, { id: 'online', label: '运行中' }, { id: 'offline', label: '已停用' },
];
const number = new Intl.NumberFormat('zh-CN');
const tick = new Intl.NumberFormat('zh-CN', { notation: 'compact', maximumFractionDigits: 2 });

// Split each row's exact request count into simulated two-hour buckets.
// Rounding cumulative totals keeps the table and chart in sync, even for small counts.
function buckets(row: Reading) {
  const group = row.family === '对话' ? 0 : row.family === '视觉' ? 1 : 2;
  const weights = profiles[group];
  const total = weights.reduce((a, b) => a + b, 0);
  let weight = 0, previous = 0;
  const values = weights.map(part => {
    weight += part;
    const cumulative = Math.round(row.requests * weight / total);
    const amount = cumulative - previous;
    previous = cumulative;
    return amount;
  });
  return { group, values };
}

export function RequestCell({ row }: { row: Reading }) {
  return <span className="model-requests">{number.format(row.requests)}<Sparkline values={buckets(row).values}/></span>;
}

function summarize(rows: readonly Reading[]) {
  const data = profiles[0].map((_, i) => ({
    id: String(i), label: i === 11 ? '现在' : (22 - 2 * i) + 'h前',
    values: { chat: 0, vision: 0, other: 0 } as Record<string, number>,
  }));
  for (const row of rows) {
    const { group, values } = buckets(row);
    values.forEach((value, i) => { data[i].values[series[group].id] += value; });
  }
  return rows.length ? data : [];
}

function histories(rows: readonly Reading[]) {
  const online = rows.filter(row => row.online).length;
  const offline = rows.length - online;
  const running = [.68, .77, .73, .91, .82, .95, 1].map(ratio => Math.round(online * ratio));
  const stopped = [1, 2, 1.5, 1, 2, 1.5, 1].map(ratio => Math.round(offline * ratio));
  return [running.map((n, i) => n + stopped[i]), running, stopped];
}

const types = [
  { value: 'line', label: '折线图' }, { value: 'area', label: '面积图' }, { value: 'stacked-bar', label: '堆叠柱状图' },
] as const;
export function PlotSwitch({ value, onChange }: {
  value: SeriesPlotProps['type']; onChange: (value: SeriesPlotProps['type']) => void;
}) {
  return <Segmented className="model-plot-switch" label="图表类型" options={types} value={value}
    onValueChange={next => onChange(next as SeriesPlotProps['type'])}/>;
}

interface OverviewProps {
  matches: readonly Reading[];
  visible: readonly Reading[];
  status: string;
  onStatus: (value: string) => void;
  view: 'ready' | 'loading' | 'empty' | 'error';
}

export function ModelOverview({ matches, visible, status, onStatus, view }: OverviewProps) {
  const [type, setType] = useState<SeriesPlotProps['type']>('line');
  const data = useMemo(() => summarize(visible), [visible]);
  const trends = useMemo(() => histories(matches), [matches]);
  const loading = view === 'loading';
  return <section aria-label="模型概览" className="model-overview">
    <div className="model-stats">
      {groups.map(({ id, label }, i) => {
        const trend = trends[i];
        const current = trend[6], previous = trend[5];
        return <StatCard key={id} label={label} pressed={id === status} loading={loading}
          onClick={view === 'ready' || loading ? () => onStatus(id) : undefined}
          value={view === 'error' ? '—' : number.format(view === 'empty' ? 0 : current)}
          trend={view === 'ready' ? trend : undefined} comparison="较昨日"
          change={view === 'ready' && previous ? Number(((current / previous - 1) * 100).toFixed(1)) : undefined}/>;
      })}
    </div>
    <Chart type={type} label="近 24 小时请求量" unit="次" series={series} data={view === 'ready' ? data : []}
      formatValue={number.format} formatTick={tick.format} actions={<PlotSwitch value={type} onChange={setType}/>}
      empty={loading ? <Skeleton variant="chart"/> : view === 'error' ? '请求数据加载失败' : '暂无请求数据'}/>
  </section>;
}
