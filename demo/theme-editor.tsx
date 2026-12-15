import { ControlSelect } from '../src/control-select';
import { useState } from 'react';
import { Button, Collapsible, ColorPicker, Field, FilePicker, Slider, exportTokens, importTokens, type ThemeConfig } from '../src';

const defaults: ThemeConfig = { brand: '#af3422', radius: 4, shadow: 3, font: 'system' };

export function ThemeEditor({ en, config = defaults, change }: {
  en: boolean; config?: ThemeConfig; change: (next?: ThemeConfig) => void;
}) {
  const [error, setError] = useState(false);
  const json = JSON.stringify(exportTokens(config), null, 2);
  return <Collapsible.Root className="system-theme">
    <Collapsible.Trigger>{en ? 'Customize theme' : '定制主题'}</Collapsible.Trigger>
    <Collapsible.Panel keepMounted>
    <div className="system-theme-fields">
      <div className="system-brand-picker">
        <ColorPicker label={en ? 'Brand' : '品牌色'} value={config.brand}
          onChange={brand=>change({...config,brand})} presets={['#af3422','#31584b','#4e2c63']}/>
      </div>
      {(['radius','shadow'] as const).map(key => <Slider key={key}
        label={(key === 'radius' ? (en ? 'Radius' : '圆角') : (en ? 'Shadow' : '阴影')) + ' · ' + config[key] + ' px'}
        min={0} max={key === 'radius' ? 24 : 10} value={config[key]} aria-valuetext={config[key]+' px'}
        onChange={e => change({ ...config, [key]: e.target.valueAsNumber })}/>)}
      <Field label={en ? 'Font' : '字体'}>{control => <ControlSelect id={control.id} value={config.font}
        options={['system','serif','mono']}
        onValueChange={value=>{if(value)change({...config,font:value as ThemeConfig['font']});}}/>}</Field>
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
    </Collapsible.Panel>
  </Collapsible.Root>;
}
