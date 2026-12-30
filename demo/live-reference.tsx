import { useState } from 'react';
import { Button, Card, CardHeader, CardTitle, CardContent, CardFooter, Checkbox, Collapsible, Theme, LocaleProvider, TextField, type Wildness } from '../src';
import { createStandalone, type Scene, type Values } from './live-reference-source';
import { examples } from './api-examples';
import source from './api-examples.tsx?raw';
import { ExamplePanel } from './docs-code';
import { DemoSelect } from './demo-select';
import { useSiteGraffiti, useSiteSpray } from './site-prefs';
import './live-reference.css';

type Prop = { name: string; type: string };
type LiveReferenceProps = { name: string; props: Prop[]; en: boolean; initialDark?: boolean; primary?: boolean; wildness?: Wildness };
const pairings = ['Badge', 'Button', 'Alert', 'StatCard', 'TagInput', 'DescriptionList', 'TokenBudget', 'Sparkline', 'Progress', 'Skeleton']
  .map(name => ({ value: name, label: name }));
const defaultOption = '__wild_docs_default__';
const standalone = createStandalone(source);

const editable = /^(disabled|loading|invalid|readOnly|checked|required|multiple|showTotal|label|title|placeholder|description|variant|tone|size|type|orientation|align|side|density|scheme|motion|palette)$/;
const comparable = /^(disabled|loading|invalid|readOnly|checked)$/;
const isBoolean = (prop: Prop) => /^boolean( \| undefined)?$/.test(prop.type);

export function LiveReference({ name, props, en, initialDark = false, primary = true, wildness = 'wild' }: LiveReferenceProps) {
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
  const graffiti = useSiteGraffiti();
  const spray = useSiteSpray();
  const locale = en ? 'en-US' : 'zh-CN';
  const mode = dark ? 'dark' : 'light';
  const density = dense ? 'compact' : 'comfortable';
  const scenes = { basic: en ? 'Basic' : '基础示例', advanced: en ? 'Advanced' : '进阶组合', business: en ? 'Business' : '业务场景' };
  const comparison = props.filter(p => comparable.test(p.name) && isBoolean(p));
  const controls = props.filter(p => editable.test(p.name)).map(prop => {
    const { name: key, type } = prop;
    function update(value?: Values[string]) {
      change(current => {
        const next = { ...current };
        if (value === undefined) delete next[key];
        else next[key] = value;
        return next;
      });
    }
    if (isBoolean(prop)) {
      return <Checkbox key={key} label={key} className="docs-live-check" checked={values[key] === true}
        onChange={e => update(e.currentTarget.checked)} />;
    }
    if (/^(label|title|placeholder|description)$/.test(key) && /string|ReactNode/.test(type)) {
      return <TextField key={key} className="site-toolbar-field" label={key} value={String(values[key] ?? '')}
        placeholder={en ? 'Default' : '默认值'} onChange={e => update(e.currentTarget.value)} />;
    }
    const choices = [...type.matchAll(/"([\w-]+)"/g)].map(match => match[1]);
    const numbers = key === 'size' && /^\d+(?: \| \d+)+(?: \| undefined)?$/.test(type);
    if (numbers) choices.push(...type.split(' | ').filter(choice => /^\d+$/.test(choice)));
    if (!choices.length || key === 'type' && !['Button', 'Input'].includes(name)) return null;
    const options = [{ value: defaultOption, label: en ? 'Default' : '默认值' },
      ...choices.map(choice => ({ value: choice, label: choice }))];
    return <DemoSelect key={key} className="site-toolbar-field" label={key} options={options}
      value={values[key] === undefined ? defaultOption : String(values[key])}
      onValueChange={value => {
        if (value === null) return;
        update(value === defaultOption ? undefined : numbers ? Number(value) : value);
      }} />;
  }).filter(Boolean);

  return <div className="rw-pro-stack docs-live-playground">
    <div className="rw-pro-row site-control-row site-toolbar docs-live-options">
      <strong>Playground</strong>
      <Button variant={dark ? 'secondary' : 'outline'} size="sm" aria-pressed={dark}
        onClick={() => setDark(!dark)}>{en ? 'Dark' : '深色'}</Button>
      <Button variant={dense ? 'secondary' : 'outline'} size="sm" aria-pressed={dense}
        onClick={() => compact(!dense)}>{en ? 'Compact' : '紧凑'}</Button>
      <Button variant="quiet" size="sm" onClick={() => {
        change({}); setDark(undefined); compact(false); choose('basic'); pair('Badge');
      }}>{en ? 'Reset' : '重置'}</Button>
    </div>
    <div className="rw-pro-row site-control-row site-toolbar docs-live-scenes" role="group" aria-label={en ? 'Example type' : '示例类型'}>
      {(Object.keys(scenes) as Scene[]).map(key =>
        <Button size="sm" variant="outline" key={key}
          aria-pressed={key === scene} onClick={() => choose(key)}>{scenes[key]}</Button>)}
      {scene !== 'basic' && <DemoSelect className="docs-live-pairing site-toolbar-field" label={en ? 'Pair with' : '组合组件'}
        value={other} options={pairings} onValueChange={value => { if (value !== null) pair(value); }} />}
    </div>
    {controls.length > 0 && <div className="docs-live-props site-field-stack site-toolbar" role="group" aria-label={en ? 'Edit props' : '调节参数'}>
      {controls}
    </div>}

    <ExamplePanel primary={primary} title={name + ' · ' + scenes[scene]} en={en}
      code={standalone(name, values, locale, mode, density, scene, other, wildness)}>
      <LocaleProvider locale={locale}>
        <Theme recipe="product" scheme={mode} density={density} wildness={wildness} graffiti={graffiti} spray={spray} className="rw-suite-panel" data-example={name}>
          {scene === 'business' ? (
            <Card>
              <CardHeader><CardTitle>Atlas / {name}</CardTitle></CardHeader>
              <CardContent><Example {...values} /></CardContent>
              <CardFooter><Companion /></CardFooter>
            </Card>
          ) : scene === 'advanced' ? (
            <div className="rw-pro-stack"><Example {...values} /><Companion /></div>
          ) : <Example {...values} />}
        </Theme>
      </LocaleProvider>
    </ExamplePanel>

    <Collapsible.Root className="docs-live-compare" open={compare} onOpenChange={toggle}>
      <Collapsible.Trigger>{en ? 'Compare states' : '交互状态对照'}</Collapsible.Trigger>
      <Collapsible.Panel>{compare && <div className="rw-pro-pair">
        {['', ...comparison.map(p => p.name)].map(key => {
          const state = key ? { ...values, [key]: true } : values;
          const tone = key ? 'light' : 'dark';
          return <ExamplePanel key={key} title={key || (en ? 'Dark' : '深色')} en={en}
            code={standalone(name, state, locale, tone, density, 'basic', undefined, wildness)}>
            <LocaleProvider locale={locale}>
              <Theme recipe="product" scheme={tone} density={density} wildness={wildness} graffiti={graffiti} spray={spray} className="rw-suite-panel">
                <Example {...state} />
              </Theme>
            </LocaleProvider>
          </ExamplePanel>;
        })}
      </div>}</Collapsible.Panel>
    </Collapsible.Root>
  </div>;
}
