import { useEffect, useRef, useState } from 'react';
import { ModelSelector, Pagination, type ModelOption } from '../src';
import type { Spec } from './catalog';
import { pageLabels } from './pagination-preview';

const models: readonly ModelOption[] = [
  {id:'draft', label:'Atlas Draft', provider:'Atlas Labs', capabilities:['文字'], keywords:['quick']},
  {id:'vision', label:'Atlas Vision', provider:'Atlas Labs', capabilities:['视觉','文字'], keywords:['vision']},
  {id:'loom', label:'Loom Image', provider:'Loom', capabilities:['图片'], keywords:['image']},
  {id:'raster', label:'Raster Edit', provider:'Loom', capabilities:['图片','编辑'], unavailableReason:'当前工作区未开通'},
  {id:'verse', label:'Verse Long', provider:'Verse', capabilities:['文字','长上下文']},
  {id:'quick', label:'Verse Quick', provider:'Verse', capabilities:['文字'], keywords:['quick']},
];
const pageSize = 2;

function ModelSelectorPreview() {
  const [value,setValue]=useState<ModelOption | null>(models[0]);
  const [search,setSearch]=useState({query:'',page:1,attempt:0});
  const [result,setResult]=useState<{ key: string; items: readonly ModelOption[]; count: number; error?: string }>({
    key: ':1:0', items: models.slice(0,pageSize), count: models.length,
  });
  const request = useRef(0);
  const key = search.query + ':' + search.page + ':' + search.attempt;
  const loading = result.key !== key;
  useEffect(()=>{
    const current=++request.current;
    const timer=window.setTimeout(()=>{
      if(current!==request.current) return;
      if (search.query.trim().toLowerCase() === '超时' && !search.attempt) {
        setResult({key,items:[],count:0,error:'模拟目录请求超时，请重试。'});
        return;
      }
      const terms=search.query.trim().toLowerCase().split(/\s+/u);
      const selection=search.query.trim() === '超时' && search.attempt ? models : models.filter(item =>
        terms.every(term => [item.label,item.provider,...item.capabilities??[],...item.keywords??[]].join(' ').toLowerCase().includes(term)));
      const start=(search.page-1)*pageSize;
      setResult({key,items:selection.slice(start,start+pageSize),count:selection.length});
    },search.query === 'atlas' ? 450 : 110);
    return ()=>window.clearTimeout(timer);
  },[key,search]);

  return <ModelSelector value={value} onValueChange={setValue} items={result.items} loading={loading}
    error={loading ? undefined : result.error} onRetry={()=>setSearch(s=>({...s,attempt:s.attempt+1}))}
    onQueryChange={query=>setSearch(s=>s.query===query&&s.page===1&&s.attempt===0?s:{query,page:1,attempt:0})}
    footer={<Pagination labels={pageLabels} page={search.page} pageCount={Math.ceil(result.count/pageSize)}
      onPageChange={page=>setSearch(s=>({...s,page}))} />} />;
}

export const modelSelectorCatalog: readonly Spec[] = [{
  id:'model-selector',name:'ModelSelector',title:'模型选择器',category:'AI 工作台',
  summary:'按名称、供应方和能力查找模型。试试翻页、搜索“图片”，或者搜索“超时”再重试。这里用测试数据，不连接真实模型。',
  keyboard:'Enter 打开，方向键定位并选中；Tab 可翻页，Esc 返回原按钮。未开通的模型不可选。',
  controls:[],preview:()=> <ModelSelectorPreview />,
  api:[['value / onValueChange','ModelOption / 回调','已选模型独立于当前搜索页；应用可保存它供下次使用。'],['items / onQueryChange','选项 / 回调','不传回调使用本地过滤；传回调时由应用过滤、分页和取消旧查询。'],['loading / error / onRetry / footer','状态 / 回调 / 节点','处理远端加载、错误、重试和自定义分页。']],
  extraImports:['type ModelOption'],
  setup:()=> 'import { useState } from "react";\nconst options = [{id:"fast",label:"快速模型",capabilities:["文字"]}];\nfunction Picker(){\n  const [value,setValue] = useState<ModelOption>(options[0]);\n  return <ModelSelector items={options} value={value} onValueChange={setValue} />;\n}',
  code:()=> '<Picker />',
}];
