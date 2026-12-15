import { useState } from 'react';
import { Chart, Segmented } from '../src';

const readings = [
  [240, 95], [420, 180], [380, 140], [614, 262], [452, 210], [548, 136],
  [720, 312], [594, 220], [680, 375], [510, 290], [746, 420], [884, 360],
];

export function Sample() {
  const [view, setView] = useState('area');
  const total = readings.reduce((sum, [web, app]) => sum + web + app, 0);

  return <div style={{ minWidth: 0 }}>
    <p style={{ display: 'flex', alignItems: 'baseline', gap: '.375rem', margin: '0 0 .5rem' }}>
      <strong style={{ font: '750 clamp(1.65rem, 6vw, 2.125rem)/1.16 var(--rw-mono)' }}>
        {total.toLocaleString('zh-CN')}
      </strong>
      <span style={{ color: 'var(--rw-muted)', fontSize: '.875rem' }}>次阅读</span>
    </p>
    <Chart type={view === 'area' ? 'area' : 'stacked-bar'} label="年度阅读量" unit="次"
      series={[{ id: 'web', label: '网页' }, { id: 'app', label: '应用' }]}
      data={readings.map(([web, app], index) => ({
        id: String(index), label: index + 1 + '月', values: { web, app },
      }))}
      actions={<Segmented label="阅读量图表样式" value={view} onValueChange={setView}
        options={[{ value: 'area', label: '面积' }, { value: 'bars', label: '堆叠' }]} />} />
  </div>;
}
