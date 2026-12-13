'use client';
import { useRef, useMemo, useState, type ReactNode } from 'react';
import { MatrixGrid,type MatrixProps } from '../workspace/matrix.js';
import { WindowGrid, type WindowOptions } from '../suite/window-grid.js';
import { Button } from '../button.js';
import { Input } from '../input.js';
import { useLocale } from '../locale.js';

type Row = { id: string; parentId?: string };
type Point = [number, number];
type Column<T> = {
  key: keyof T & string; label: string;
  edit?: (row: T, text: string) => T;
  kind?: 'number'|'date'|'boolean'|'text'|'enum';
  options?: readonly string[];
  width?: number;
  merge?: boolean;
  span?: (row: T) => number;
};
type Sort = { key: string; desc: boolean };
export type GridView = { sorts: Sort[]; groups: string[]; hidden: string[]; search: string };
export interface DataGridProps<T extends Row> extends WindowOptions<T> {
  matrix?:false;
  label: string; rows: T[]; columns: readonly Column<T>[];
  onChange: (rows: T[]) => void;
  summary?: (rows: T[]) => ReactNode;
  storageKey?: string;
}
const empty: GridView = { sorts: [], groups: [], hidden: [], search: '' };
function bounds([a,b]: Point, [x,y]: Point) {
  return [Math.min(a,x), Math.min(b,y), Math.max(a,x), Math.max(b,y)];
}
function hierarchy<T extends Row>(rows: T[], groups: string[], collapsed: Set<string>) {
  const ids = new Set(rows.map(r => r.id));
  const children = new Map<string | undefined,T[]>();
  const visible: { row:T; depth:number; branch:boolean; headers: {key:string; title:string}[] }[] = [];
  const visited = new Set<string>();
  const headers: {key:string; title:string}[] = [];
  for (const row of rows) {
    const parent = row.parentId && ids.has(row.parentId) ? row.parentId : undefined;
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent)!.push(row);
  }
  function walk(items:T[], path:string[], depth:number, level:number) {
    if (level < groups.length) {
      const group = groups[level];
      const sections = new Map<string,T[]>();
      for (const r of items) {
        const value = String(r[group as keyof T] ?? '');
        if (!sections.has(value)) sections.set(value,[]);
        sections.get(value)!.push(r);
      }
      for (const [value,part] of sections) {
        const next = [...path,group,value], key = JSON.stringify(next);
        headers.push({ key,title: value+' · '+part.length });
        if (!collapsed.has(key)) walk(part,next,depth,level+1);
      }
      return;
    }
    for (const row of items) {
      if (visited.has(row.id)) continue;
      visited.add(row.id);
      const sub = children.get(row.id);
      visible.push({row,depth,branch:!!sub,headers:headers.splice(0)});
      if (sub && !collapsed.has('row:'+row.id)) walk(sub,path,depth+1,groups.length);
    }
  }
  walk(children.get(undefined) ?? [],[],0,0);
  return {visible,headers};
}

/** Editable tree grid for local data. Select ranges with Shift, paste TSV and undo atomic edits. */
export function DataGrid<T extends Row>(props:DataGridProps<T>|(MatrixProps<T>&{matrix:true})){
  if(props.matrix)return <MatrixGrid {...props}/>;
  return props.virtualized ? <WindowGrid key={props.storageKey} {...props}/> : <LocalGrid {...props}/>;
}
function LocalGrid<T extends Row>({label, rows, columns, onChange, storageKey, summary}: DataGridProps<T>) {
  const en = useLocale() === 'en-US';
  const [view, setView] = useState(empty);
  const [closed, close] = useState(new Set<string>());
  const [anchor, start] = useState<Point>([0,0]), [focus, end] = useState<Point>([0,0]);
  const [past, back] = useState<T[][]>([]), [future, forward] = useState<T[][]>([]);
  const source=useRef(rows);
  if(source.current!==rows){
    source.current=rows;
    if(past.length||future.length){back([]);forward([]);}
  }
  function publish(next:T[]){source.current=next;onChange(next);}
  const [text, type] = useState(''), [notice, notify] = useState('');
  const cols = columns.filter(c => !view.hidden.includes(c.key));
  const filtered = useMemo(() => {
    const items = rows.filter(r => columns.some(c => String(r[c.key]).toLowerCase().includes(view.search.toLowerCase())));
    return items.sort((a,b) => {
      for (const {key,desc} of view.sorts) {
        const cmp = String(a[key as keyof T]).localeCompare(String(b[key as keyof T]),undefined,{numeric:true});
        if (cmp) return desc ? -cmp : cmp;
      }
      return 0;
    });
  },[view,rows,columns]);
  const {visible,headers} = useMemo(() => hierarchy(filtered,view.groups,closed),[filtered,view,closed]);
  const [top,left,bottom,right] = bounds(anchor,focus);
  function select(p: Point, extend=false) { if (!extend) start(p); end(p); notify(''); }
  function update(next: Partial<GridView>) { setView({...view,...next}); close(new Set()); select([0,0]); }
  function toggle(key:string) { const next = new Set(closed); if (!next.delete(key)) next.add(key); close(next); select([0,0]); }
  function persist(save:boolean) {
    if (!storageKey) return;
    try {
      if (save) localStorage.setItem(storageKey, JSON.stringify(view));
      else {
        const v:GridView = JSON.parse(localStorage.getItem(storageKey) || 'null');
        const valid = (key:string) => columns.some(c => c.key === key);
        if (typeof v.search !== 'string' || !Array.isArray(v.groups) || !v.groups.every(valid) ||
            new Set(v.groups).size !== v.groups.length || !Array.isArray(v.hidden) || !v.hidden.every(valid) ||
            !columns.some(c => !v.hidden.includes(c.key)) || !Array.isArray(v.sorts) ||
            !v.sorts.every(s => valid(s.key) && typeof s.desc === 'boolean')) throw Error();
        update({sorts:v.sorts, groups:v.groups, hidden:v.hidden, search:v.search});
      }
      notify(en ? 'OK' : save ? '视图已保存' : '已恢复视图');
    } catch { notify(en ? 'View unavailable' : '视图不可用'); }
  }
  function apply(matrix?:string[][]) {
    const changes = new Map<string,T>();
    try {
      const cells = matrix ?? Array.from({length:bottom-top+1},()=>Array(right-left+1).fill(text) as string[]);
      cells.forEach((line,i) => {
        const entry = visible[top+i];
        if (!entry || line.length !== cells[0].length) throw Error();
        let row = entry.row;
        line.forEach((v,j) => {
          const col = cols[left+j];
          if (!col?.edit) throw Error();
          row = col.edit(row,v);
          if (row.id !== entry.row.id) throw Error();
        });
        changes.set(row.id,row);
      });
    } catch { notify(en ? 'Read-only, invalid or out of bounds' : '含只读列、无效值或超出范围，未修改'); return; }
    back([...past.slice(-29),rows]); forward([]); publish(rows.map(r=>changes.get(r.id) ?? r));
    select([0,0]); notify((en ? 'Updated ' : '已更新行数 · ')+changes.size);
  }
  function group({key,title}:{key:string;title:string}) {
    return <tr key={'g'+key}><th colSpan={cols.length}><Button size="sm" variant="quiet" aria-expanded={!closed.has(key)}
      onClick={()=>toggle(key)}>{closed.has(key)?'+':'−'} {title}</Button></th></tr>;
  }
  const occupied = new Set<string>();
  return <div className="rw-pro-stack">
    <div className="rw-pro-row">
      <Input aria-label={en?'Filter':'筛选数据'} placeholder={en?'Filter':'筛选数据'} value={view.search} onChange={e=>update({search:e.target.value})}/>
      {storageKey && <><Button size="sm" onClick={()=>persist(true)}>{en?'Save view':'保存视图'}</Button>
        <Button size="sm" variant="outline" onClick={()=>persist(false)}>{en?'Restore':'恢复视图'}</Button></>}
    </div>
    <div className="rw-pro-row">{columns.map(c=><label key={c.key}><input className="rw-check-box" type="checkbox"
      disabled={cols.length===1 && cols.includes(c)} checked={cols.includes(c)} onChange={()=>update({hidden:cols.includes(c)?
        [...view.hidden,c.key]:view.hidden.filter(k=>k!==c.key)})}/> {c.label}</label>)}</div>
    <div className="rw-pro-row">{en?'Group by':'分组'}{columns.map(c=><Button size="sm" variant="secondary" key={c.key}
      aria-pressed={view.groups.includes(c.key)} onClick={()=>update({groups:view.groups.includes(c.key)?
        view.groups.filter(k=>k!==c.key):[...view.groups,c.key]})}>{c.label} {view.groups.indexOf(c.key)+1||''}</Button>)}</div>
    <div className="rw-edit-grid"><table><caption>{label}</caption><thead><tr>{cols.map(c=>{
      const s=view.sorts.find(x=>x.key===c.key);
      return <th key={c.key}><Button size="sm" variant="quiet" onClick={()=>update({sorts:!s?[...view.sorts,{key:c.key,desc:false}]:
        s.desc?view.sorts.filter(x=>x!==s):view.sorts.map(x=>x===s?{...s,desc:true}:x)})}>{c.label} {s && (view.sorts.indexOf(s)+1)+(s.desc?'↓':'↑')}</Button></th>;
    })}</tr></thead><tbody>
      {visible.flatMap(({row,headers,depth,branch},i)=>[...headers.map(group),<tr key={'r'+row.id}>{cols.map((c,j)=>{
        if (occupied.has(i+':'+j)) return null;
        let height=1, width=1;
        if (c.merge && !c.edit && j>0) while (i+height<visible.length && !visible[i+height].headers.length &&
          visible[i+height].row.parentId===row.parentId && visible[i+height].row[c.key]===row[c.key] &&
          !cols.slice(0,j).some(col=>col.span)) { occupied.add((i+height)+':'+j); height++; }
        if (c.span && !c.edit) while (j+width<cols.length && width<c.span(row) && !cols[j+width].edit && !occupied.has(i+':'+(j+width))) {
          occupied.add(i+':'+(j+width)); width++;
        }
        return <td key={c.key} tabIndex={0} data-selected={i>=top && i<=bottom && j>=left && j<=right}
          rowSpan={height} colSpan={width} style={j===0?{paddingInlineStart:12+depth*20}:undefined}
          onClick={e=>select([i,j],e.shiftKey)} onKeyDown={e=>{
            if(e.target!==e.currentTarget) return;
            const p:Point = [i+Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'), j+Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')];
            if(!['Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return;
            e.preventDefault();
            const dest=e.currentTarget.closest('table')?.querySelector<HTMLElement>('[data-cell="'+p.join('-')+'"]');
            if(dest){dest.focus();select(p,e.shiftKey);}
          }} data-cell={i+'-'+j}
          onCopy={e=>{e.preventDefault();e.clipboardData.setData('text/plain',visible.slice(top,bottom+1)
            .map(r=>cols.slice(left,right+1).map(col=>String(r.row[col.key]??'')).join('\t')).join('\n'));}}
          onPaste={e=>{e.preventDefault(); apply(e.clipboardData.getData('text/plain').replace(/\r/g,'').replace(/\n$/,'').split('\n').map(line=>line.split('\t')));}}>
          {!j && branch && <Button size="sm" variant="quiet" aria-expanded={!closed.has('row:'+row.id)}
            onClick={e=>{e.stopPropagation();toggle('row:'+row.id);}}>{closed.has('row:'+row.id)?'+':'−'}</Button>}
          {String(row[c.key]??'')}</td>;
      })}</tr>])}
      {headers.map(group)}
      {!filtered.length && <tr><td colSpan={cols.length}>{en?'No matches':'没有匹配数据'}</td></tr>}
    </tbody>{summary && <tfoot><tr><th colSpan={cols.length}>{summary(filtered)}</th></tr></tfoot>}</table></div>
    <div className="rw-pro-row">
      <Input aria-label={en?'New value':'批量新值'} value={text} onChange={e=>type(e.target.value)}/>
      <Button disabled={!visible.length} onClick={()=>apply()}>{en?'Fill':'填充所选'}</Button>
      <Button variant="outline" disabled={!past.length} onClick={()=>{forward([rows,...future]);publish(past[past.length-1]);back(past.slice(0,-1));}}>{en?'Undo':'撤销'}</Button>
      <Button variant="outline" disabled={!future.length} onClick={()=>{back([...past,rows]);publish(future[0]);forward(future.slice(1));}}>{en?'Redo':'重做'}</Button>
      <span role="status">{notice}</span>
    </div>
  </div>;
}
