import { useState } from 'react';
import { Button, Card, CardHeader, CardTitle, CardContent, CardFooter, DesignProvider, LocaleProvider } from '../src';
import { createStandalone, type Scene, type Values } from './live-reference-source';
import { examples } from './api-examples';
import source from './api-examples.tsx?raw';
import { ExamplePanel } from './docs-code';
import './live-reference.css';

type Prop = { name: string; type: string };
type LiveReferenceProps = { name: string; props: Prop[]; en: boolean; initialDark?: boolean; primary?: boolean };
const pairings = ['Badge', 'Button', 'Alert', 'StatCard', 'TagInput', 'DescriptionList', 'TokenBudget', 'Sparkline', 'Progress', 'Skeleton'];
const standalone = createStandalone(source);

const editable = /^(disabled|loading|invalid|readOnly|checked|required|multiple|showTotal|label|title|placeholder|description|variant|tone|size|type|orientation|align|side|density|scheme|motion|palette)$/;
const comparable = /^(disabled|loading|invalid|readOnly|checked)$/;
const isBoolean = (prop: Prop) => /^boolean( \| undefined)?$/.test(prop.type);

export function LiveReference({ name, props, en, initialDark = false, primary = true }: LiveReferenceProps) {
  const [darkOverride, setDark] = useState<boolean>();
  const [dense, compact] = useState(false);
  const [values, change] = useState<Values>({});
  const [compare, toggle] = useState(false);
  const [scene, choose] = useState<Scene>('basic');
  const [other, pair] = useState('Badge');
  const Companion = examples[other];
  const Example = examples[name];
  if (!Example) return null;
  const dark = darkOverride ?? initialDark;
  const locale = en ? 'en-US' : 'zh-CN';
  const mode = dark ? 'dark' : 'light';
  const density = dense ? 'compact' : 'comfortable';
  const scenes = { basic: en ? 'Basic' : '基础示例', advanced: en ? 'Advanced' : '进阶组合', business: en ? 'Business' : '业务场景' };
  const comparison = props.filter(p => comparable.test(p.name) && isBoolean(p));
  const controls = props.filter(p => editable.test(p.name)).map(prop => {
    const { name: key, type } = prop;
    function update(value?: string | boolean) {
      const next = { ...values };
      if (value === undefined) delete next[key];
      else next[key] = value;
      change(next);
    }
    if (isBoolean(prop)) {
      return <label key={key} className="docs-live-check">
        <input className="rw-check-box" type="checkbox" checked={values[key] === true}
          onChange={e => update(e.target.checked)} />
        {key}
      </label>;
    }
    if (/^(label|title|placeholder|description)$/.test(key) && /string|ReactNode/.test(type)) {
      return <label key={key}>{key}
        <input className="rw-input" value={String(values[key] ?? '')}
          placeholder={en ? 'Default' : '默认值'} onChange={e => update(e.target.value)} />
      </label>;
    }
    const options = [...type.matchAll(/"([\w-]+)"/g)].map(x => x[1]);
    if (!options.length || key === 'type' && !['Button', 'Input'].includes(name)) return null;
    return <label key={key}>{key}
      <select className="rw-input" value={String(values[key] ?? '')} onChange={e => update(e.target.value || undefined)}>
        <option value="">{en ? 'Default' : '默认值'}</option>
        {options.map(x => <option key={x}>{x}</option>)}
      </select>
    </label>;
  }).filter(Boolean);

  return <div className="rw-pro-stack docs-live-playground">
    <div className="rw-pro-row docs-live-options">
      <strong>Playground</strong>
      <Button variant={dark ? 'secondary' : 'outline'} size="sm" aria-pressed={dark}
        onClick={() => setDark(!dark)}>{en ? 'Dark' : '深色'}</Button>
      <Button variant={dense ? 'secondary' : 'outline'} size="sm" aria-pressed={dense}
        onClick={() => compact(!dense)}>{en ? 'Compact' : '紧凑'}</Button>
      <Button variant="quiet" size="sm" onClick={() => {
        change({}); setDark(undefined); compact(false); choose('basic'); pair('Badge');
      }}>{en ? 'Reset' : '重置'}</Button>
    </div>
    <div className="rw-pro-row" role="group" aria-label={en ? 'Example type' : '示例类型'}>
      {(Object.keys(scenes) as Scene[]).map(key =>
        <Button size="sm" variant={key === scene ? 'primary' : 'outline'} key={key}
          aria-pressed={key === scene} onClick={() => choose(key)}>{scenes[key]}</Button>)}
      {scene !== 'basic' && <select className="rw-input" aria-label={en ? 'Pair with' : '组合组件'}
        value={other} onChange={e => pair(e.target.value)}>
        {pairings.map(key => <option key={key}>{key}</option>)}
      </select>}
    </div>
    {controls.length > 0 && <div className="docs-live-props" role="group" aria-label={en ? 'Edit props' : '调节参数'}>
      {controls}
    </div>}

    <ExamplePanel primary={primary} title={name + ' · ' + scenes[scene]} en={en}
      code={standalone(name, values, locale, mode, density, scene, other)}>
      <LocaleProvider locale={locale}>
        <DesignProvider mode={mode} density={density} className="rw-suite-panel" data-example={name}>
          {scene === 'business' ? (
            <Card>
              <CardHeader><CardTitle>Atlas / {name}</CardTitle></CardHeader>
              <CardContent><Example {...values} /></CardContent>
              <CardFooter><Companion /></CardFooter>
            </Card>
          ) : scene === 'advanced' ? (
            <div className="rw-pro-stack"><Example {...values} /><Companion /></div>
          ) : <Example {...values} />}
        </DesignProvider>
      </LocaleProvider>
    </ExamplePanel>

    <details className="docs-live-compare" onToggle={e => toggle(e.currentTarget.open)}>
      <summary>{en ? 'Compare states' : '交互状态对照'}</summary>
      {compare && <div className="rw-pro-pair">
        {['', ...comparison.map(p => p.name)].map(key => {
          const state = key ? { ...values, [key]: true } : values;
          const tone = key ? 'light' : 'dark';
          return <ExamplePanel key={key} title={key || (en ? 'Dark' : '深色')} en={en}
            code={standalone(name, state, locale, tone, density)}>
            <LocaleProvider locale={locale}>
              <DesignProvider mode={tone} density={density} className="rw-suite-panel">
                <Example {...state} />
              </DesignProvider>
            </LocaleProvider>
          </ExamplePanel>;
        })}
      </div>}
    </details>
  </div>;
}
