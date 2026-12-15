'use client';
import {Button} from '../button.js';
import {DateAwareInput} from '../date-entry.js';
import {ControlSelect} from '../control-select.js';
import {useLocale} from '../locale.js';
import {Segmented} from '../selection.js';
import {WildIcon} from '../suite/design.js';
import {operators,type Group,type Field} from './query.js';

export interface QueryProps {fields:readonly Field[];value:Group;onChange:(value:Group)=>void}
export function FilterGroup({fields,value,onChange,level=0,onRemove}:{level?:number;onRemove?:()=>void}&QueryProps){
  const en=useLocale()==='en-US';
  const items=value.items;
  const update=(next:Group['items'])=>onChange({...value,items:next});
  const words=en?['Equals','Contains','Above','Below','At least','At most']:['等于','包含','大于','小于','不小于','不大于'];
  return <fieldset className="rw-query rw-pro-stack"><legend>{en?'Filters':'条件组'} {level+1}</legend>
    <div className="rw-pro-row rw-query-toolbar">
      <Segmented label={en?'Match conditions':'条件关系'} options={[{value:'and',label:'AND'},{value:'or',label:'OR'}]}
        value={value.join} onValueChange={join=>onChange({...value,join:join==='or'?'or':'and'})}/>
      <div className="rw-pro-row rw-query-actions">
        <Button size="sm" variant="secondary" disabled={!fields.length} onClick={()=>update([...items,{field:fields[0].key,op:'eq',value:''}])}>
          <WildIcon name="add" size={16}/>{en?'Add rule':'添加条件'}</Button>
        {level<4&&<Button size="sm" variant="secondary" onClick={()=>update([...items,{join:'and',items:[]}])}>
          <WildIcon name="add" size={16}/>{en?'Add group':'添加分组'}</Button>}
      </div>
      {onRemove&&<Button size="icon-sm" variant="quiet" className="rw-query-remove" onClick={onRemove}
        aria-label={en?'Remove group':'移除分组'} title={en?'Remove group':'移除分组'}><WildIcon name="trash"/></Button>}
    </div>
    {items.map((item,i)=>{
      const patch=(v:typeof item)=>update(items.map((x,j)=>j===i?v:x));
      const remove=()=>update(items.filter((_,j)=>j!==i));
      if('items' in item)return <FilterGroup key={i} fields={fields} value={item} onChange={patch} level={level+1} onRemove={remove}/>;
      const kind=fields.find(f=>f.key===item.field)?.type??'text';
      const label=en?'Value':'条件值';
      const change=(value:string)=>patch({...item,value});
      return <div key={i} className="rw-pro-row">
          <ControlSelect label={en?'Field':'字段'} value={item.field}
            options={fields.map(f=>({value:f.key,label:f.label}))} onValueChange={field=>patch({...item,field,value:''})}/>
          <ControlSelect label={en?'Operator':'运算符'} value={item.op}
            options={operators.map((value,j)=>({value,label:words[j]}))} onValueChange={value=>{
              const op=operators.find(op=>op===value);
              if(op)patch({...item,op});
            }}/>
          <DateAwareInput label={label} type={kind} maxLength={256} value={item.value} onValueChange={change}/>
        <Button size="icon-sm" variant="quiet" className="rw-query-remove" onClick={remove}
          aria-label={en?'Remove rule':'移除条件'} title={en?'Remove rule':'移除条件'}><WildIcon name="close"/></Button>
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
    <details><summary className="rw-disclosure">{en?'Query preview':'查询预览'}</summary><QueryPreview value={props.value}/></details></div>;
}
