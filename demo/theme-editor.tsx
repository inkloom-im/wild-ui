import { useState } from 'react';
import { Button, FilePicker, Select, Slider, exportTokens, importTokens, type ThemeConfig } from '../src';

const defaults: ThemeConfig = { brand: '#af3422', radius: 4, shadow: 3, font: 'system' };

export function ThemeEditor({ en, config = defaults, change }: {
  en: boolean; config?: ThemeConfig; change: (next?: ThemeConfig) => void;
}) {
  const [error, setError] = useState(false);
  const json = JSON.stringify(exportTokens(config), null, 2);
  return <details className="system-theme">
    <summary className="rw-disclosure">{en ? 'Customize theme' : '定制主题'}</summary>
    <div className="system-theme-fields">
      <label className="rw-field"><span className="rw-label">{en ? 'Brand' : '品牌色'}</span>
        <span className="system-swatch rw-input" style={{ color: config.brand }}>
          <input type="color" value={config.brand} aria-label={en ? 'Brand' : '品牌色'}
            onChange={e => change({ ...config, brand: e.target.value })}/>
          <span aria-hidden="true">{config.brand}</span>
        </span>
      </label>
      {(['radius','shadow'] as const).map(key => <Slider key={key}
        label={(key === 'radius' ? (en ? 'Radius' : '圆角') : (en ? 'Shadow' : '阴影')) + ' · ' + config[key] + ' px'}
        min={0} max={key === 'radius' ? 24 : 10} value={config[key]} aria-valuetext={config[key]+' px'}
        onChange={e => change({ ...config, [key]: e.target.valueAsNumber })}/>)}
      <Select label={en ? 'Font' : '字体'} value={config.font}
        onChange={e => change({ ...config, font: e.target.value as ThemeConfig['font'] })}>
        <option value="system">System</option><option value="serif">Serif</option><option value="mono">Mono</option>
      </Select>
    </div>
    <div className="system-settings">
      <Button variant="quiet" onClick={() => { setError(false); change(); }}>{en ? 'Restore defaults' : '恢复默认'}</Button>
      <Button asChild variant="secondary"><a download="wild.tokens.json" href={'data:application/json;charset=utf-8,' + encodeURIComponent(json)}>
        {en ? 'Export tokens' : '导出设计变量'}</a>
      </Button>
      <FilePicker label={en ? 'Import tokens' : '导入设计变量'} accept=".json" onSelect={async ([file]) => {
        try {
          if (file.size > 65536) throw Error();
          change(importTokens(JSON.parse(await file.text())));
          setError(false);
        } catch { setError(true); }
      }}/>
    </div>
    {error && <p role="alert">{en ? 'Invalid tokens file' : '变量文件格式或范围不正确'}</p>}
  </details>;
}
