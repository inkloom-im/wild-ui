'use client';
import {Button} from '../button.js';
import {Input} from '../input.js';
import {useLocale} from '../locale.js';
import {operators,type Group,type Field} from './query.js';

export interface QueryProps {fields:readonly Field[];value:Group;onChange:(value:Group)=>void}
export function FilterGroup({fields,value,onChange,level=0}:{level?:number}&QueryProps){
  const en=useLocale()==='en-US';
  const items=value.items;
  const update=(next:Group['items'])=>onChange({...value,items:next});
  const words=en?['Equals','Contains','Above','Below','At least','At most']:['等于','包含','大于','小于','不小于','不大于'];
  return <fieldset className="rw-query rw-pro-stack"><legend>{en?'Filters':'条件组'} {level+1}</legend>
    <div className="rw-pro-row">
      <Button size="sm" variant="outline" aria-pressed={value.join==='and'} onClick={()=>onChange({...value,join:value.join==='and'?'or':'and'})}>{value.join==='and'?'AND':'OR'}</Button>
      <Button size="sm" disabled={!fields.length} onClick={()=>update([...items,{field:fields[0].key,op:'eq',value:''}])}>{en?'Add rule':'添加条件'}</Button>
      {level<4&&<Button size="sm" variant="outline" onClick={()=>update([...items,{join:'and',items:[]}])}>{en?'Add group':'添加分组'}</Button>}
    </div>
    {items.map((item,i)=>{
      const patch=(v:typeof item)=>update(items.map((x,j)=>j===i?v:x));
      return <div key={i} className="rw-pro-row">
        {'items' in item?<FilterGroup fields={fields} value={item} onChange={patch} level={level+1}/>:<>
          <select className="rw-input" aria-label={en?'Field':'字段'} value={item.field} onChange={e=>patch({...item,field:e.target.value,value:''})}>
            {fields.map(f=><option key={f.key} value={f.key}>{f.label}</option>)}</select>
          <select className="rw-input" aria-label={en?'Operator':'运算符'} value={item.op} onChange={e=>patch({...item,op:operators[e.target.selectedIndex]})}>
            {operators.map((op,j)=><option key={op} value={op}>{words[j]}</option>)}</select>
          <Input aria-label={en?'Value':'条件值'} type={fields.find(f=>f.key===item.field)?.type??'text'} maxLength={256}
            value={item.value} onChange={e=>patch({...item,value:e.target.value})}/>
        </>}
        <Button size="sm" variant="quiet" onClick={()=>update(items.filter((_,j)=>j!==i))}>{en?'Remove':'移除'}</Button>
      </div>;
    })}
  </fieldset>;
}
export function FilterSummary({value,fields}:Pick<QueryProps,'fields'|'value'>){
  function describe(group:Group):string{
    return group.items.map(item=>'items' in item?'('+describe(item)+')':
      [fields.find(f=>f.key===item.field)?.label,['=','∋','>','<','≥','≤'][operators.indexOf(item.op)],item.value||'…'].join(' ')).join(' '+group.join.toUpperCase()+' ');
  }
  return <output>{describe(value)}</output>;
}
export function QueryPreview({value}:{value:Group}){
  return <pre className="rw-query-preview">{JSON.stringify(value,null,2)}</pre>;
}
export function StructuredQueryBuilder(props:QueryProps){
  const en=useLocale()==='en-US';
  return <div className="rw-pro-stack"><FilterGroup {...props}/><FilterSummary {...props}/>
    <details><summary>{en?'Query preview':'查询预览'}</summary><QueryPreview value={props.value}/></details></div>;
}
