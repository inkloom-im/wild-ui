/// <reference types="vite/client" />
import {useState} from 'react';
import {Button,Card,CardHeader,CardTitle,CardContent,CardFooter,CodeBlock,DesignProvider,LocaleProvider} from '../src';
import {examples} from './api-examples';
import source from './api-examples.tsx?raw';

export function LiveReference({name,props,en}:{name:string;props:{name:string;type:string}[];en:boolean}){
  const [dark,set]=useState(false),[dense,compact]=useState(false);
  const [values,change]=useState<Record<string,boolean|string|number>>({});
  const [compare,toggle]=useState(false);
  const [scene,choose]=useState('basic'),[other,pair]=useState('Badge');
  const Companion=examples[other];
  const Example=examples[name];
  if(!Example)return null;
  const line=source.split(/\r?\n/).find(l=>l.startsWith('  '+name+': props => '))!;
  const jsx=line.slice(line.indexOf('=> ')+3,-1).replace('{...props}',()=>'{...'+JSON.stringify(values).replace(/</g,'\\u003c')+'}');
  const locale=en?'en-US':'zh-CN',mode=dark?'dark':'light',density=dense?'compact':'comfortable';
  const side=source.split(/\r?\n/).find(l=>l.startsWith('  '+other+': props => '))!;
  const extra=side.slice(side.indexOf('=> ')+3,-1).replace('{...props}','');
  const preview=scene==='business'?'<UI.Card><UI.CardHeader><UI.CardTitle>Atlas / '+name+'</UI.CardTitle></UI.CardHeader><UI.CardContent>'+jsx+'</UI.CardContent><UI.CardFooter>'+extra+'</UI.CardFooter></UI.Card>':scene==='advanced'?'<div className="rw-pro-stack">'+jsx+extra+'</div>':jsx;
  const code='import * as UI from "wild-ui";\nimport "wild-ui/styles.css";\n\nexport default function Example(){\n  return <UI.LocaleProvider locale="'+locale+'">\n    <UI.DesignProvider mode="'+mode+'" density="'+density+'">\n      '+preview+'\n    </UI.DesignProvider>\n  </UI.LocaleProvider>;\n}';
  return <div className="rw-pro-stack">
    <div className="rw-pro-row"><strong>Playground</strong>
      <Button variant="outline" size="sm" aria-pressed={dark} onClick={()=>set(!dark)}>{en?'Dark':'深色'}</Button>
      <Button variant="outline" size="sm" aria-pressed={dense} onClick={()=>compact(!dense)}>{en?'Compact':'紧凑'}</Button>
      <Button variant="quiet" size="sm" onClick={()=>{change({});set(false);compact(false);choose('basic');pair('Badge');}}>{en?'Reset':'重置'}</Button>
    </div>
    <div className="rw-pro-row">
      {['basic','advanced','business'].map((s,i)=><Button size="sm" variant={s===scene?'primary':'outline'} key={s} aria-pressed={s===scene} onClick={()=>choose(s)}>{en?['Basic','Advanced','Business'][i]:['基础示例','进阶组合','业务场景'][i]}</Button>)}
      {scene!=='basic'&&<select className="rw-input" aria-label={en?'Pair with':'组合组件'} value={other} onChange={e=>pair(e.target.value)}>
        {['Badge','Button','Alert','StatCard','TagInput','DescriptionList','TokenBudget','Sparkline','Progress','Skeleton'].map(k=><option key={k}>{k}</option>)}</select>}
    </div>
    <div className="rw-pro-row">{props.filter(p=>/^(disabled|loading|invalid|readOnly|checked|required|multiple|showTotal|label|title|placeholder|description|variant|tone|size|type|orientation|align|side|density|scheme|motion|palette)$/.test(p.name)).map(p=>{
      const k=p.name,update=(value:string|boolean)=>change({...values,[k]:value});
      if(/^boolean( \| undefined)?$/.test(p.type))return <label key={k}>
        <input className="rw-check-box" type="checkbox" checked={values[k]===true} onChange={e=>update(e.target.checked)}/> {k}</label>;
      if(/^(label|title|placeholder|description)$/.test(k)&&/string|ReactNode/.test(p.type))return <label key={k}>{k}
        <input className="rw-input" value={String(values[k]??'')} onChange={e=>update(e.target.value)}/></label>;
      const options=[...p.type.matchAll(/"([\w-]+)"/g)].map(x=>x[1]);
      if(!options.length||k==='type'&&!['Button','Input'].includes(name))return null;
      return <label key={k}>{k}<select className="rw-input" value={String(values[k]??'')} onChange={e=>{
        if(e.target.value)update(e.target.value);
        else {const next={...values};delete next[k];change(next);}
      }}><option value="">—</option>{options.map(x=><option key={x}>{x}</option>)}</select></label>;
    })}</div>
    <LocaleProvider locale={locale}><DesignProvider mode={mode} density={density} className="rw-suite-panel" data-example={name}>
      {scene==='business'?<Card><CardHeader><CardTitle>Atlas / {name}</CardTitle></CardHeader><CardContent><Example {...values}/></CardContent><CardFooter><Companion/></CardFooter></Card>:scene==='advanced'?<div className="rw-pro-stack"><Example {...values}/><Companion/></div>:<Example {...values}/>}
    </DesignProvider></LocaleProvider>
    <details onToggle={e=>toggle(e.currentTarget.open)}><summary>{en?'Compare states':'交互状态对照'}</summary>
      {compare&&<div className="rw-pro-pair">{[{},...props.filter(p=>['disabled','loading','invalid','readOnly','checked'].includes(p.name)&&p.type.includes('boolean')).map(p=>({[p.name]:true}))].map((state,i)=>
        <DesignProvider className="rw-suite-panel" key={i} mode={i?'light':'dark'} density={density}>
          <p>{Object.keys(state)[0]??'Dark'}</p><Example {...values} {...state}/>
        </DesignProvider>)}</div>}
    </details>
    <CodeBlock label={en?'Standalone JSX':'完整示例'} language="tsx" code={code}/>
  </div>;
}
