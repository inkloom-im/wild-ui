import { useEffect, useState } from 'react';
import { AppLayout, DashboardPro, DataTablePro, QueryBuilder, matchesQuery, SchemaFormPro,
  RichTextEditor, FileManager, Kanban, TokenAnalytics, AgentWorkflow, GenerativeUI, AIFeedback, AICanvas,
  CitationReader, Collapsible, Textarea, Card, Button, StatCard, type AgentTask, type FilterField, type ManagedFile,
  type KanbanTask, type Query, type ProValues } from '../src';
import { Lab } from './lab-shell';

const models = ['Atlas','Birch','Cedar','Delta','Ember','Fern'].map((name,i) => ({
  name, region: i%2 ? '华南' : '华东', requests: 1080+i*380, status: i === 2 ? '暂停' : '在线',
}));
type Model = typeof models[number];
const fields: FilterField<Model>[] = [
  { id: 'region', label: '区域', type: 'enum', options: ['华东','华南'], read: r => r.region },
  { id: 'status', label: '状态', type: 'enum', options: ['在线','暂停'], read: r => r.status },
  { id: 'requests', label: '请求数', type: 'range', read: r => r.requests },
];

function Inventory() {
  const [rows, set] = useState(models);
  const [query, filter] = useState<Query>({ match:'all', rules:[], children:[] });
  const [notice, report] = useState('');
  return <Card className="rw-pro-stack">
    <h2>分区服务</h2>
    <Collapsible.Root><Collapsible.Trigger>组合查询</Collapsible.Trigger><Collapsible.Panel keepMounted>
      <QueryBuilder fields={fields} value={query} onChange={filter} storageKey="wild:studio:query"/>
    </Collapsible.Panel></Collapsible.Root>
    <DataTablePro caption="按部署区域汇总" groupLabel="区域" groupBy={row => row.region}
      getRowId={row => row.name} rows={rows.filter(row => matchesQuery(row,fields,query))}
      columns={[
        { id:'model',header:'模型',cell:r => r.name,rowHeader:true },
        { id:'count',header:'请求数',cell:r => r.requests.toLocaleString() },
        { id:'status',header:'状态',cell:r => r.status },
      ]} summary={items => items.reduce((sum,r) => sum + r.requests,0).toLocaleString() + ' 次请求'}
      bulkEditor={(selected,clear) => ['暂停','在线'].map(status =>
        <Button key={status} size="sm" disabled={!selected.length} onClick={() => {
          set(rows.map(row => selected.includes(row) ? { ...row, status } : row));
          report('已将 ' + selected.length + ' 个模拟服务设为' + status);
          clear();
        }}>批量设为{status}</Button>)}/>
    <span role="status">{notice}</span>
  </Card>;
}

function FormPage() {
  const [result, save] = useState<ProValues>();
  return <Card className="rw-pro-stack"><h2>模型注册</h2>
    <small>本地保存草稿。输入 Atlas 可体验异步重名校验。</small>
    <SchemaFormPro listLabel="别名" draftKey="wild:studio:registration" fields={[
      { type: 'text', label: '模型标识', name: 'model', required: true },
      { type: 'checkbox', label: '设置预算', name: 'limit' },
      { type: 'number', label: '预算上限', name: 'budget', min: 1, required: true,
        visibleWhen: { name: 'limit', equals: true } },
    ]} validate={async ({ fields }) => {
      await new Promise(resolve => setTimeout(resolve,350));
      return models.some(r => r.name === String(fields.model).trim()) ? { model: '模型名称已存在' } : {};
    }} onSubmit={save}/>
    {result && <output>{JSON.stringify(result,null,2)}</output>}
  </Card>;
}

function Tasks() {
  const [tasks, change] = useState<KanbanTask[]>([
    { id: '1', title: 'Atlas · 灰度发布', status: '待处理' },
    { id: '2', title: 'Cedar · 检查延迟', status: '执行中' },
    { id: '3', title: 'Birch · 更新文档', status: '已完成' },
  ]);
  return <div className="rw-pro-stack">
    <DashboardPro heading={<h2>任务看板</h2>} storageKey="wild:studio:dash" widgets={[
      { id:'online', title:'进展', content:<StatCard value={tasks.filter(t => t.status === '已完成').length + ' / ' + tasks.length}
        label="已完成" trend={[0,1,1,2,3]}/> },
      { id:'pending', title:'队列', content:<StatCard value={tasks.filter(t => t.status === '待处理').length} label="待处理"/> },
    ]}/>
    <Kanban tasks={tasks} columns={['待处理','执行中','已完成']} onChange={change}/>
  </div>;
}

function Files() {
  const [files, change] = useState<ManagedFile[]>([]);
  const [value, edit] = useState('## 交付说明\n\n选择文字可设置 **粗体**，支持插入本地图片。');
  const [images, set] = useState<{name:string;src:string}[]>([]);
  useEffect(() => {
    const assets = files.filter(f => /^image\/(png|jpeg|webp|gif)$/.test(f.file.type))
      .map(f => ({ name: f.name, src: URL.createObjectURL(f.file) }));
    set(assets);
    return () => assets.forEach(image => URL.revokeObjectURL(image.src));
  }, [files]);
  return <Card className="rw-pro-stack"><h2>文档与素材</h2>
    <small>文件只在当前页面使用，不会上传。添加图片后，点击编辑器中的文件名插入。</small>
    <FileManager folders={['待整理','项目资料','项目资料/测试','归档']} files={files} onChange={change}/>
    <RichTextEditor value={value} onChange={edit} images={images} label="交付说明"/>
  </Card>;
}

const blocks = [{ type:'metric',label:'可用区域',value:2 },{ type:'chart',label:'P95 延迟 · ms',
  data:[{label:'华东',value:124},{label:'华南',value:183}]}];
function Execution() {
  const [attempt, retry] = useState(0);
  const [progress, advance] = useState(0);
  const [feedback, save] = useState('');
  const [answer, edit] = useState(['## 建议\n\n先检查华南请求量。','const threshold = 180;']);
  const [source, change] = useState(JSON.stringify(blocks,null,2));
  let data: unknown;
  try { data = JSON.parse(source); } catch { data = null; }
  const running = progress >= 0 && progress < 3;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => advance(progress+1),700);
    return () => clearTimeout(timer);
  }, [progress,running]);
  const tasks: AgentTask[] = ['检索','核对','整理'].map((title,i) => ({
    id: String(i), title, state: progress < 0 ? 'cancelled' : i < progress ? 'success' : i === progress ? 'running' : 'queued',
    input: '第 ' + (attempt+1) + ' 次模拟 · 分析 P95',
    output: i < progress ? ['找到 2 条记录','华南比华东高 59 ms','建议分区检查'][i] : undefined,
  }));
  function regenerate() {
    advance(0); retry(attempt+1); save('');
    edit(['## 建议\n\n' + (attempt%2 ? '先检查华南请求量。' : '比较两地的排队耗时。'), 'const threshold = 180;']);
  }
  return <Card className="rw-pro-stack">
    <h2>分析工作区</h2><a href="#/patterns/ai-workbench/code">打开代码助手与跨标签页会话 ↗</a>
    <small>本地模拟 · 费用按示例单价估算。重新生成会重置下方画布。</small>
    <AgentWorkflow steps={tasks} onStop={running ? () => advance(-1) : undefined}/>
    <TokenAnalytics input={850} output={224} elapsedMs={2100} inputRate={2} outputRate={8}/>
    <CitationReader items={[
      { id:'a', title:'指标周报',source:'本周华东 P95 为 124 ms，华南 P95 为 183 ms。',quote:'华南 P95 为 183 ms' },
      { id:'b', title:'排查手册',source:'高峰期优先核对排队时长和并发上限。',quote:'排队时长' },
    ]}/>
    <AICanvas markdown={answer[0]} code={answer[1]} onChange={(md,code) => edit([md,code])}/>
    <AIFeedback onFeedback={(rating,comment) => save((rating === 'up' ? '有帮助' : '有误') + ' ' + comment)}
      onRegenerate={regenerate}/>
    {feedback && <output>本次反馈 · {feedback}</output>}
    <Collapsible.Root defaultOpen><Collapsible.Trigger>结构化输出</Collapsible.Trigger><Collapsible.Panel keepMounted>
      <div className="rw-pro-pair">
        <Textarea className="lab-editor" rows={11} value={source} aria-label="模型 JSON" onChange={e => change(e.target.value)}/>
        <GenerativeUI value={data}/>
      </div>
    </Collapsible.Panel></Collapsible.Root>
  </Card>;
}

export default function Studio() {
  return <Lab mark="OPERATIONS / PRO" title="服务运营工作台">
    <AppLayout title="运营" pages={[
      { id:'table',label:'模型管理',content:<Inventory/> },{ id:'form',label:'注册服务',content:<FormPage/> },
      { id:'tasks',label:'任务看板',content:<Tasks/> },{ id:'files',label:'文档素材',content:<Files/> },
      { id:'ai',label:'智能分析',content:<Execution/> },
    ]}/>
  </Lab>;
}
