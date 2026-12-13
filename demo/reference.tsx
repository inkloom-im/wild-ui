import { useEffect, useState } from 'react';
import { Card, CodeBlock } from '../src';
import { Lab } from './lab-shell';

interface Entry {
  name: string; kind: string; signature: string; description: string; members: string[];
  props: { name: string; type: string; required: boolean; description: string }[];
  usage: string; source: string; example: { code: string; file?: string; line?: number };
}
export default function Reference({ name }: { name?: string }) {
  const [entries, load] = useState<Entry[]>([]);
  const [failed, fail] = useState(false);
  const [q, filter] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fetch('./api.json', { signal: controller.signal }).then(r => r.json()).then(data => {
      if (!Array.isArray(data.entries)) throw Error();
      load(data.entries);
    }).catch(() => { if (!controller.signal.aborted) fail(true); });
    return () => controller.abort();
  }, []);
  const matches = entries.filter(e => (e.name+' '+e.kind+' '+e.description).toLowerCase().includes(q.trim().toLowerCase()));
  const selected = matches.find(e => e.name === (name || 'Button')) ?? matches[0];
  return <Lab mark="API REFERENCE" title="API 索引">
    <div className="lab-reference">
      <aside>
        <input type="search" className="rw-input" value={q} aria-label="检索 API" placeholder={'检索 '+entries.length+' 个导出'}
          onChange={e => filter(e.target.value)}/>
        <nav aria-label="公开 API">{matches.map(e => <a key={e.name} href={'#/patterns/api/'+e.name}
          aria-current={selected?.name === e.name ? 'page' : undefined}>{e.name}</a>)}</nav>
      </aside>
      {selected ? <Card className="rw-pro-stack">
        <small>{selected.kind} / {selected.source}</small><h2>{selected.name}</h2>
        {selected.description && <p>{selected.description}</p>}
        {!!selected.members.length && <p>{selected.members.join(' · ')}</p>}
        <CodeBlock label="调用示例" language="tsx" code={selected.usage+'\n'+selected.example.code}/>
        {selected.example.file && <a href={'https://github.com/inkloom-im/wild-ui/blob/main/'+selected.example.file+'#L'+selected.example.line}>
          查看完整示例 ↗</a>}
        <details><summary className="rw-disclosure">类型签名</summary><code>{selected.signature}</code></details>
        {!!selected.props.length && <div className="rw-pro-scroll" tabIndex={0} role="region" aria-label="参数">
          <table><caption>组件参数与常用原生属性</caption>
            <thead><tr><th>名称</th><th>必填</th><th>类型</th></tr></thead>
            <tbody>{selected.props.map(p => <tr key={p.name}><th scope="row">{p.name}</th><td>{p.required ? '是' : '否'}</td>
              <td><code>{p.type}</code>{p.description && <p>{p.description}</p>}</td></tr>)}</tbody>
          </table>
        </div>}
      </Card> : <p role="status">{failed ? 'API 索引加载失败' : entries.length ? '没有匹配项' : '加载中…'}</p>}
    </div>
  </Lab>;
}
