// Optional read-only check against the real consumer. No checkout or application files are edited.
import { build } from 'vite';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const root=resolve(process.argv[2] || '../rex-ai-tools/frontend');
const entry=resolve(root,'app/components/admin/primitives/AdminDataTable.tsx');
if(!existsSync(entry))throw Error('Pass the Rex AI Tools frontend directory.');
const result=await build({
  configFile:false, logLevel:'error',
  resolve:{alias:[
    {find:'~/components/ui/table', replacement:'virtual:table'},
    {find:'~/lib/cn',replacement:resolve(root,'app/lib/cn.ts')},
    {find:'consumer-table', replacement:entry},
    {find:'wild-ui',replacement:resolve('dist/index.js')},
    ...['react-hook-form','zod'].map(find=>({find,replacement:resolve(root,'node_modules',find)})),
  ]},
  plugins:[{name:'consumer-smoke',
    resolveId(id){if(id.startsWith('virtual:'))return id;},
    load(id){
      if(id==='virtual:table')return `
        import { Table as Base } from 'wild-ui';
        import {createElement as h} from 'react';
        export const Table=props=>h(Base,{...props,label:'Models'}), TableHeader=Base.Head,
          TableRow=Base.Row, TableHead=Base.HeaderCell, TableBody=Base.Body, TableCell=Base.Cell;`;
      if(id==='virtual:entry')return `
        import {AdminDataTable} from 'consumer-table';
        import {createElement as h} from 'react';
        import {renderToStaticMarkup} from 'react-dom/server';
        import {Theme,Input,Button} from 'wild-ui';
        import {useForm} from 'react-hook-form';
        import {z} from 'zod';
        function Form(){
          const schema=z.object({model:z.string().min(1)});
          const f=useForm();
          return h('form',{onSubmit:f.handleSubmit(data=>schema.parse(data))},
            h(Input,{...f.register('model')}),h(Button,{type:'submit'},'Save'));
        }
        export default renderToStaticMarkup(h(Theme,{},h(Form),h(AdminDataTable,{
          rows:[{name:'Cedar'}],columns:[{id:'name',header:'Name',cell:r=>r.name}],
          rowKey:r=>r.name,onRowClick:()=>{},getRowLabel:r=>r.name
        })));`;
    },
  }],
  esbuild:{jsx:'automatic'},
  ssr:{noExternal:true},
  build:{ssr:true,write:false,minify:false,rollupOptions:{input:'virtual:entry',external:[/^react(\/|$)/,/^react-dom(\/|$)/],output:{inlineDynamicImports:true}}},
});
const code=result.output.find(x=>x.isEntry).code;
const {writeFile,unlink}=await import('node:fs/promises');
const {pathToFileURL}=await import('node:url');
const file=resolve('node_modules','.wild-consumer-'+process.pid+'.mjs');
await writeFile(file,code,{flag:'wx'});
try{
  const html=(await import(pathToFileURL(file).href)).default;
  assert.match(html,/rw-static-table/);
  assert.match(html,/aria-label="Cedar"/);
  assert.match(html,/>Cedar<\/td>/);
  assert.match(html,/name="model"/);
  console.log('PASS consumer AdminDataTable, native Wild UI controls, React Hook Form and Zod SSR');
} finally {await unlink(file);}
