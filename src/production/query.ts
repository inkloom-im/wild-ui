export type Rule = {field:string; op:'eq'|'contains'|'gt'|'lt'|'gte'|'lte'; value:string};
export type Group = {join:'and'|'or'; items:(Rule|Group)[]};
export type Field = {key:string; label:string; type?:'number'|'date'|'text'};
export const operators = ['eq','contains','gt','lt','gte','lte'] as const;

function comparable(value:unknown,type:Field['type']){
  if(value==null||String(value).trim()==='')return;
  if(type==='number'){
    const n=Number(value);
    return Number.isFinite(n)?n:undefined;
  }
  if(type==='date'){
    const date=String(value);
    if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date)))return;
    return new Date(date).toISOString().startsWith(date)?date:undefined;
  }
  return String(value).toLowerCase();
}

/** Validate untrusted saved views and URL data before rendering or forwarding. */
export function validGroup(value:unknown,fields:readonly Field[]):value is Group {
  let count=0;
  function visit(node:unknown,depth:number):boolean{
    if(!node||typeof node!=='object'||++count>64||depth>5)return false;
    if('items' in node){
      return depth<5&&'join' in node&&(node.join==='and'||node.join==='or')&&Array.isArray(node.items)
        &&node.items.every(child=>visit(child,depth+1));
    }
    const rule=node as Rule,field=fields.find(f=>f.key===rule.field);
    return depth>0&&!!field&&operators.includes(rule.op)&&typeof rule.value==='string'&&rule.value.length<=256
      &&(rule.value===''||comparable(rule.value,field.type)!==undefined);
  }
  return visit(value,0);
}

export function compileQuery(query:Group,fields:readonly Field[]){
  if(!validGroup(query,fields))throw Error('Invalid filters');
  type Predicate=(record:object)=>boolean;
  function compile(node:Group|Rule):Predicate|undefined{
    if('items' in node){
      const tests=node.items.map(compile).filter((t):t is Predicate=>!!t);
      if(!tests.length)return;
      return node.join==='and'?row=>tests.every(test=>test(row)):row=>tests.some(test=>test(row));
    }
    if(!node.value)return;
    const {field,op,value}=node,type=fields.find(f=>f.key===field)!.type,right=comparable(value,type)!;
    return row=>{
      const left=Object.hasOwn(row,field)?comparable((row as Record<string,unknown>)[field],type):undefined;
      if(left===undefined)return false;
      switch(op){
        case 'eq':return left===right;
        case 'contains':return String(left).includes(String(right));
        case 'gt':return left>right;
        case 'lt':return left<right;
        case 'gte':return left>=right;
        case 'lte':return left<=right;
      }
    };
  }
  return compile(query)??(()=>true);
}

/** Pick extrema in time order, retaining the first and last observation. */
export function peaks<T>(points:readonly T[],limit:number,read:(point:T)=>number){
  if(!Number.isSafeInteger(limit)||limit<4)throw RangeError('Need four samples');
  if(points.length<=limit)return [...points];
  const out=[points[0]],buckets=Math.floor((limit-2)/2),width=(points.length-2)/buckets;
  for(let b=0;b<buckets;b++){
    let lo=1+Math.floor(b*width),hi=lo;
    const end=1+Math.floor((b+1)*width);
    for(let i=lo+1;i<end;i++){
      if(read(points[i])<read(points[lo]))lo=i;
      if(read(points[i])>=read(points[hi]))hi=i;
    }
    out.push(points[Math.min(lo,hi)]);
    if(lo!==hi)out.push(points[Math.max(lo,hi)]);
  }
  return [...out,points.at(-1)!];
}
