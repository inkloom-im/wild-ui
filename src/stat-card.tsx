'use client';
import { Skeleton } from './skeleton.js';

export interface SparklineProps {
  values: readonly number[];
  /** Omit for decorative trends alongside an accessible reading. */
  label?: string;
}

export function Sparkline({ values, label }: SparklineProps) {
  const valid = values.filter(Number.isFinite);
  if (!valid.length) return null;
  const min = valid.reduce((a, b) => Math.min(a, b));
  const max = valid.reduce((a, b) => Math.max(a, b));
  const points = valid.map((value, i) => {
    const x = i * 100 / Math.max(1, valid.length - 1);
    const y = min === max ? 16 : 29 - (value - min) / (max - min) * 26;
    return x + ',' + y;
  });
  return <svg className="rw-sparkline" viewBox="0 0 100 32" preserveAspectRatio="none"
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
    <polyline className="rw-plot-line" points={valid.length === 1 ? '47,16 53,16' : points.join(' ')}/>
  </svg>;
}

export interface StatCardProps {
  label: string;
  value: string | number;
  trend?: readonly number[];
  /** Signed percentage, e.g. 8.5 means an increase of 8.5%. */
  change?: number;
  comparison?: string;
  loading?: boolean;
  onClick?: () => void;
  pressed?: boolean;
}

export function StatCard({ label, value, trend, change, comparison, loading, onClick, pressed }: StatCardProps) {
  const content = <>
    <span className="rw-stat-label">{label}</span>
    {loading ? <Skeleton variant="card" /> : <>
      <strong>{value}</strong>
      {typeof change === 'number' && Number.isFinite(change) &&
        <span className="rw-stat-delta" data-direction={change > 0 ? 'up' : change < 0 ? 'down' : 'flat'}>
          {comparison} <b>{change > 0 ? '+' : ''}{change}%</b>
        </span>}
      {trend && <Sparkline values={trend}/>}
    </>}
  </>;
  return onClick
    ? <button type="button" className="rw-stat-card rw-pressable" onClick={onClick} aria-pressed={pressed} aria-busy={loading} disabled={loading}>{content}</button>
    : <div className="rw-stat-card" aria-busy={loading}>{content}</div>;
}
