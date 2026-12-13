import { readFileSync } from 'node:fs';

export function changes(baseline,current){
  const removed=[],added=[],review=[],breaking=[];
  const byName=new Map(current.entries.map(item=>[item.name,item]));
  for(const item of baseline.entries){
    const next=byName.get(item.name);
    if(!next){removed.push(item.name);continue;}
    byName.delete(item.name);
    if(next.kind!==item.kind)breaking.push(item.name);
    for(const member of item.members)if(!next.members.includes(member))breaking.push(item.name+'.'+member);
    const props=new Map(next.props.map(p=>[p.name,p]));
    for(const old of item.props){
      const prop=props.get(old.name),path=item.name+'.'+old.name;
      props.delete(old.name);
      if(!prop||prop.required&&!old.required)breaking.push(path);
      else if(prop.type!==old.type)review.push(path);
    }
    for(const prop of props.values())(prop.required?breaking:added).push(item.name+'.'+prop.name);
    if(next.signature!==item.signature)review.push(item.name);
  }
  added.push(...byName.keys());
  return {from:baseline.version,to:current.version,removed,breaking,added,review};
}
export function releaseChanges(){
  return JSON.parse(readFileSync(new URL('../dist/changes.json',import.meta.url),'utf8'));
}
