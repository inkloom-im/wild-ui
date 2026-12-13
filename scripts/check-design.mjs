import ts from 'typescript';
import {readFileSync,readdirSync} from 'node:fs';
const paths=readdirSync('src',{recursive:true});
const styles=paths.filter(s=>s.endsWith('.css')).map(s=>readFileSync('src/'+s,'utf8')).join('\n');
const tokens=new Set([...styles.matchAll(/(--rw-[\w-]+)\s*:/g)].map(m=>m[1]));
const missing=[...new Set([...styles.matchAll(/var\((--rw-[\w-]+)\)/g)].map(m=>m[1]).filter(s=>!tokens.has(s)))];
// These four lengths are set per node by React, never by a theme.
const supplied=['--rw-split','--rw-reading-start','--rw-reading-width','--rw-trace-indent'];
const dynamic=paths.filter(s=>s.endsWith('.tsx')).map(s=>readFileSync('src/'+s,'utf8')).join('\n');
const unbound=missing.filter(key=>!supplied.includes(key)||!dynamic.includes("'"+key+"':"));
if(unbound.length)throw Error('Unbound design variables: '+unbound.join(', '));
// Scoped selectors and shared prop bags cover the few elements without inline classes.
const scopes={
  'composer.tsx':/\.rw-composer-reference button/,
  'test-results.tsx':/\.rw-test-results-line > button/,
  'supplementary-overlays.tsx':/\.rw-button/,
  'schema-form.tsx':/\.rw-input/,
  'suite/window-grid.tsx':/\.rw-input/,
};
let total=0;
const suspects=[];
for(const f of paths.filter(s=>s.endsWith('.tsx'))){
  const file=ts.createSourceFile(f,readFileSync('src/'+f,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  function visit(node){
    if((ts.isJsxOpeningElement(node)||ts.isJsxSelfClosingElement(node))&&/^(input|select|textarea|button)$/.test(node.tagName.getText())){
      total++;
      const attrs=node.attributes.getText();
      if(!/\bclassName=|\bhidden\b|type="hidden"/.test(attrs)){
        const path=f.replaceAll('\\','/'),rule=scopes[path];
        if(!rule||!rule.test(styles))suspects.push([f,node.tagName.getText(),attrs.slice(0,37)]);
      }
    }
    ts.forEachChild(node,visit);
  }
  visit(file);
}
if(suspects.length)throw Error('Check native control styling: '+JSON.stringify(suspects));
const pkg=JSON.parse(readFileSync('package.json','utf8'));
const deps=Object.keys(pkg.dependencies);
if(deps.length>16||Object.values(pkg.dependencies).some(v=>!/^\d+\.\d+\.\d+$/.test(v)))throw Error('Review dependency count and pins');
console.log('Design review:',total,'native controls,',tokens.size,'CSS variables,',deps.length,'runtime dependencies');
