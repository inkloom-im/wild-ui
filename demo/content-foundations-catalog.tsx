import {useId,useState} from 'react';
import {Button,CodeBlock,Input,Label,Table} from '../src';
import type {Spec} from './catalog';

const payload='{"format":"png","width":1080,"height":1920,"preserveOriginal":true}';
function LabelPreview(){
  const id=useId();
  const [value,setValue]=useState('');
  return <form className="rw-plan-demo" onSubmit={event=>{
    event.preventDefault();
    setValue(String(new FormData(event.currentTarget).get('name')??''));
  }}>
    <Label htmlFor={id} requiredMark>预设名称</Label>
    <Input id={id} required name="name" placeholder="例如：竖版封面"/>
    <Button type="submit" variant="secondary">保存预设</Button>
    <span role="status">{value?'已保存：'+value:''}</span>
  </form>;
}
const usage=[['封面生成',48,12],['参考图校验',16,4]];
function TablePreview(){
  return <Table label="媒体处理用量">
    <Table.Caption>批次资源单</Table.Caption>
    <Table.Head><Table.Row><Table.HeaderCell>处理步骤</Table.HeaderCell>
      <Table.HeaderCell>消耗额度</Table.HeaderCell><Table.HeaderCell>输出文件</Table.HeaderCell></Table.Row></Table.Head>
    <Table.Body>{usage.map(([name,credits,outputs])=><Table.Row key={name}>
      <Table.HeaderCell scope="row">{name}</Table.HeaderCell>
      <Table.Cell>{credits}</Table.Cell><Table.Cell>{outputs}</Table.Cell></Table.Row>)}</Table.Body>
    <Table.Foot><Table.Row><Table.HeaderCell scope="row">总计</Table.HeaderCell><Table.Cell>64</Table.Cell><Table.Cell>16</Table.Cell></Table.Row></Table.Foot>
  </Table>;
}
export const contentFoundationsCatalog:readonly Spec[]=[
  {id:'code-block',name:'CodeBlock',title:'代码块',category:'展示',
    summary:'把导出设置、配置片段或代码原样显示并复制，不执行内容。',keyboard:'Tab 聚焦复制与代码区，长行可以横向滚动。',controls:[],
    api:[['code','string','原样展示和复制，不渲染为 HTML。'],['label / language','string','代码区名称及语言标签。'],['onOpenCode / openLabel','(snippet: CodeSnippet) => void / string','启用打开画布操作，自定义按钮文案。'],['copyLabel / copiedLabel / copyErrorLabel','string','覆盖复制按钮和结果反馈。']],
    preview:()=> <CodeBlock label="素材导出参数" language="JSON" code={payload}/>,
    code:()=> '<CodeBlock label="素材导出参数" language="JSON" code={' + JSON.stringify(payload) + '} />'},
  {id:'label',name:'Label',title:'标签',category:'表单',
    summary:'为独立输入建立可点击的标签，必填标记不替代原生校验。',keyboard:'Tab 进入输入项；点击标签也会聚焦输入。',controls:[],
    api:[['htmlFor','string','目标控件 ID。'],['requiredMark','boolean','显示标记，控件仍需设置 required。']],preview:()=> <LabelPreview/>, extraImports:['Input'],
    code:()=> '<><Label htmlFor="preset" requiredMark>预设名称</Label><Input id="preset" required /></>'},
  {id:'table',name:'Table',title:'基础表格',category:'展示',
    summary:'用原生表格语义渲染数据和合计；排序、选择交给 DataTable。',keyboard:'Tab 可将焦点移入表格区域，窄屏用方向键横向滚动。',controls:[],
    api:[['label','string','滚动区无障碍名称。'],['Caption / Head / Body / Foot / Row / HeaderCell / Cell','components','表格结构，可声明行头和列头。']],
    preview:()=> <TablePreview/>,code:()=> '<Table label="资源单"><Table.Body><Table.Row><Table.HeaderCell scope="row">总计</Table.HeaderCell><Table.Cell>64</Table.Cell></Table.Row></Table.Body></Table>'},
];
