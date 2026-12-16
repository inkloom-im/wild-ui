import { version as currentVersion } from '../package.json';
import { useEffect, useState } from 'react';
import { LiveReference } from './live-reference';
import { Button, Card, CodeBlock, Collapsible, Input } from '../src';
import { DemoSelect } from './demo-select';
import { Lab } from './lab-shell';
import { useLegacyTheme } from './legacy-nav';

const versions = [...new Set([currentVersion, '2.0.0', '1.2.0', '1.1.0', '1.0.0'])]
  .map(version => ({ value: version, label: version }));

interface Entry {
  zh?:string;en?:string;gzip?:number;deps?:string[];delta?:string;
  name: string; kind: string; signature: string; description: string; members: string[];
  props: { name: string; type: string; required: boolean; description: string }[];
  usage: string; source: string; example: { code: string; file?: string; line?: number };
}
export default function Reference({ name }: { name?: string }) {
  const appearance = useLegacyTheme();
  const [entries, load] = useState<Entry[]>([]);
  const [en,english]=useState(false),[only,toggle]=useState(false);
  const [stars,save]=useState<string[]>(()=>{try{const items=JSON.parse(localStorage.getItem('wild:stars')??'[]');return Array.isArray(items)?items:[];}catch{return [];}});
  const [version,switchVersion]=useState(currentVersion);
  const archive=version!==currentVersion;
  const [failed, fail] = useState(false);
  const [q, filter] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fail(false);load([]);
    fetch(archive?'./api-'+version+'.json':'./api.json', { signal: controller.signal }).then(r => r.json()).then(data => {
      if (!Array.isArray(data.entries)) throw Error();
      load(data.entries);
    }).catch(() => { if (!controller.signal.aborted) fail(true); });
    return () => controller.abort();
  }, [version]);
  const matches = entries.filter(e => (!only||stars.includes(e.name))&&(e.name+' '+e.kind+' '+e.zh+' '+e.en+' '+e.description+' '+e.props.map(p=>p.name).join(' ')).toLowerCase().includes(q.trim().toLowerCase()));
  const selected = matches.find(e => e.name === (name || 'Button')) ?? matches[0];
  return <Lab en={en} appearance={appearance} mark="API REFERENCE" title={en?'API reference':'API 索引'}>
    <div className="rw-pro-row site-control-row site-toolbar lab-reference-tools">
      <Button size="sm" variant="outline" onClick={()=>english(!en)}>{en?'中文':'English'}</Button>
      <Button size="sm" variant="outline" aria-pressed={only} onClick={()=>toggle(!only)}>{en?'Favorites':'只看收藏'}</Button>
      <a className="site-toolbar-link" href="https://github.com/inkloom-im/wild-ui/blob/main/CHANGELOG.md">{currentVersion} · {en?'Changes':'更新记录'}</a>
      <DemoSelect label={en ? 'API version' : '文档版本'} className="lab-api-versions site-toolbar-field" options={versions}
        value={version} onValueChange={next => {
          if (next === null) return;
          switchVersion(next); filter(''); toggle(false);
        }} />
    </div>
    <div className="lab-reference">
      <aside>
        <Input type="search" value={q} aria-label={en?'Search API':'检索 API'} placeholder={en?'Search '+entries.length+' exports':'检索 '+entries.length+' 个导出'}
          onChange={e => filter(e.target.value)}/>
        <nav aria-label="公开 API">{matches.map(e => <a key={e.name} href={'#/patterns/api/'+e.name}
          aria-current={selected?.name === e.name ? 'page' : undefined}>{e.name}</a>)}</nav>
      </aside>
      {selected ? <Card className="rw-pro-stack lab-reference-sheet">
        <small className="lab-reference-eyebrow">{selected.kind} / {selected.source}</small><div className="rw-pro-row"><h2>{selected.name}</h2>
        <Button size="sm" variant="outline" aria-pressed={stars.includes(selected.name)} onClick={()=>{
          const next=stars.includes(selected.name)?stars.filter(x=>x!==selected.name):[...stars,selected.name];
          save(next);try{localStorage.setItem('wild:stars',JSON.stringify(next));}catch{/* session only */}
        }}>{en?'Favorite':'收藏'}</Button></div>
        {selected.zh&&<p>{en?selected.en:selected.zh}</p>}
        {selected.gzip&&<Collapsible.Root className="lab-api-info"><Collapsible.Trigger>{en?'Module size & direct imports':'模块体积与直接依赖'} · {selected.gzip} B gzip · 1.2 → 2.0 {selected.delta}</Collapsible.Trigger><Collapsible.Panel>
          <p>{en?'One transpiled module, excluding imported files.':'按单个转译后模块统计，不含依赖。'}</p>
          <code>{selected.deps?.join(' · ')}</code></Collapsible.Panel></Collapsible.Root>}
        {!archive && selected.name === 'Select' && <p>
          {en ? 'The live example uses ThemedSelect with a Wild UI menu. The original Select API remains available for compatibility and is documented below.'
            : '交互示例使用 ThemedSelect，触发框与菜单均由 Wild UI 渲染。原 Select 继续兼容旧项目，下方列出它的接口。'}
        </p>}
        {archive?<p>{en?'Archived API · read-only':'历史版本 · 只读'} · wild-ui@{version}</p>:
          <LiveReference key={selected.name} name={selected.name} props={selected.props} en={en} initialDark={appearance[0]}/>}
        {selected.kind==='Component'&&<small>{en?'Import wild-ui/styles.css once. For localized controls, wrap the page in LocaleProvider and Theme.':'在应用入口加载一次 wild-ui/styles.css。需要本地化时，用 LocaleProvider 和 Theme 包裹页面。'}</small>}
        {selected.description && (archive||en!==/[一-龥]/.test(selected.description)) && <p>{selected.description}</p>}
        {!!selected.members.length && <p>{selected.members.join(' · ')}</p>}
        <CodeBlock label={selected.name === 'Select' && !archive ? en ? 'Compatibility API usage' : '兼容接口调用示例' : en ? 'Usage' : '调用示例'}
          language="tsx" code={selected.usage+'\n'+selected.example.code}/>
        {selected.example.file && <a href={'https://github.com/inkloom-im/wild-ui/blob/v'+version+'/'+selected.example.file+'#L'+selected.example.line}>
          {en?'Source':'查看完整示例'} ↗</a>}
        <Collapsible.Root className="lab-api-info">
          <Collapsible.Trigger>{en?'Signature':'类型签名'}</Collapsible.Trigger>
          <Collapsible.Panel><code>{selected.signature}</code></Collapsible.Panel>
        </Collapsible.Root>
        {!!selected.props.length && <div className="rw-pro-scroll" tabIndex={0} role="region" aria-label={en?'Props':'参数'}>
          <table><caption>{en?"Props and common native attributes":"组件参数与常用原生属性"}</caption>
            <thead><tr><th>{en?'Name':'名称'}</th><th>{en?'Required':'必填'}</th><th>{en?'Type':'类型'}</th></tr></thead>
            <tbody>{selected.props.map(p => <tr key={p.name}><th scope="row">{p.name}</th><td>{p.required ? en?'Yes':'是' : en?'No':'否'}</td>
              <td><code>{p.type}</code>{p.description && <p>{p.description}</p>}</td></tr>)}</tbody>
          </table>
        </div>}
      </Card> : <p role="status">{failed ? en?'Unable to load API':'API 索引加载失败' : entries.length ? en?'No matches':'没有匹配项' : en?'Loading…':'加载中…'}</p>}
    </div>
  </Lab>;
}
