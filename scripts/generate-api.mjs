import ts from 'typescript';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { relative } from 'node:path';
import { descriptions } from './api-descriptions.mjs';

const { version } = JSON.parse(readFileSync('package.json','utf8'));
const config = ts.readConfigFile('tsconfig.json',ts.sys.readFile);
const {options} = ts.parseJsonConfigFileContent(config.config,ts.sys,'.');
const program = ts.createProgram(['src/index.ts'],options);
const checker = program.getTypeChecker();
const file = program.getSourceFile('src/index.ts');
const exported = checker.getExportsOfModule(checker.getSymbolAtLocation(file));
const snippets = {
  flowLayers:"flowLayers([{id:'a',title:'Start',kind:'step',x:0,y:0,after:[],input:''}])",
  InteractivePlot:'<InteractivePlot label="Usage" spec={spec}/>',
  formSchema:"formSchema([{key:'name',title:'Model',format:'text'}])",
  ConversationSidebar:'<ConversationSidebar items={rows} current={id} select={select} onChange={setRows}/>',
  MessageEditor:'<MessageEditor value={prompt} onSave={fork} onCancel={close}/>',
  ContextWindow:'<ContextWindow used={300} capacity={4096} policy={policy} onChange={setPolicy}/>',
  UsagePanel:'<UsagePanel tokens={300} elapsedMs={690} firstMs={83}/>',
  BranchNavigator:'<BranchNavigator entries={entries} current={current} onSelect={select}/>',
  ComparisonReader:'<ComparisonReader results={answers}/>',
  contrastRatio:"contrastRatio('#af3422','#ffffff')",
  Button: '<Button variant="outline" onClick={() => console.log("save")}>保存</Button>',
  Input: '<Input aria-label="模型名称" placeholder="Atlas" />',
  Select: '<Select label="区域"><option value="east">华东</option><option value="south">华南</option></Select>',
  AlertAction: '<AlertAction><Button>Retry</Button></AlertAction>',
  AlertIcon: '<AlertIcon>!</AlertIcon>', AlertTitle: '<AlertTitle>Network error</AlertTitle>',
  Artifact: '<Artifact part={{ id:"doc", type:"artifact", kind:"markdown", title:"Readme", version:1, content:"# Hello" }}/>',
  AssistantTurn: '<AssistantTurn markdown="**Done**"/>', AttachmentItem: '<AttachmentItem name="report.csv"/>',
  CardAction: '<CardAction><Button>Save</Button></CardAction>',
  FormField: '<FormField name="title" label="Title">{control => <Input {...control}/>}</FormField>',
  FormSection: '<FormSection title="Settings">…</FormSection>',
  SelectSeparator: '<SelectSeparator/>', createChatStream: 'const stream = createChatStream({ model: "model-id" });',
  downloadCsv: 'downloadCsv(csv, "report.csv");', estimateTokens: 'estimateTokens("hello")',
  exportTokens: 'exportTokens({brand:"#ab2211",radius:4,shadow:3,font:"system"})',
  importTokens: 'importTokens(JSON.parse(source))', matchesFilter: 'rows.filter(row => matchesFilter(row, fields, group))',
  matchesQuery: 'rows.filter(row => matchesQuery(row, fields, query))', validQuery: 'validQuery(fields, query)',
  validFilter: 'validFilter(fields, group)', parseFields: 'parseFields([{name:"id",label:"ID",type:"text"}])',
  tableCsv: 'tableCsv([1], [{id:"n",header:"Count",value:n=>n}])', themeStyle: 'themeStyle(importTokens(tokens))',
  toast: 'toast.success("Saved")', useToast: 'const toast = useToast();', useDensity: 'const density = useDensity();',
  useLocale: 'const locale = useLocale();', useFormList: 'const list = useFormList(["Atlas"]);',
  useDataTableColumns: 'const settings = useDataTableColumns(columns, "models");',
};
const examples = new Map();
const summaries = new Map();
const rank = (code) => {
  const [,member] = code.match(/^<\w+\.(\w+)/) ?? [];
  const part = member && !['Root','Provider'].includes(member);
  // Prefer the enclosing component over a trigger or a context-dependent leaf.
  return (part ? 10000 : 0) + (code.includes('{...props}') ? 5000 : 0) + code.length;
};
for (const name of readdirSync('demo').filter(f => f!=='api-examples.tsx'&&f.endsWith('.tsx')).sort()) {
  const path = 'demo/'+name;
  const source = ts.createSourceFile(path,readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true);
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const fields = Object.fromEntries(node.properties.flatMap(p =>
        ts.isPropertyAssignment(p) && ts.isStringLiteralLike(p.initializer)
          ? [[p.name.getText(),p.initializer.text]] : []));
      if (fields.name && fields.summary && fields.id) {
        summaries.set(fields.name,[fields.summary,fields.keyboard].filter(Boolean).join(' '));
      }
    }
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = (node.openingElement ?? node).tagName.getText().split('.')[0];
      const example = node.getText();
      if (example.length < 4800 &&
          (!examples.has(tag) || rank(examples.get(tag).code) > rank(example))) {
        examples.set(tag,{ file: path, line: source.getLineAndCharacterOfPosition(node.getStart()).line+1, code: example });
      }
    }
    ts.forEachChild(node,visit);
  }
  visit(source);
}
const clean = text => text.replace(/import\("[^"]+"\)\./g,'');
const entries = [];
for (const symbol of exported) {
  if (symbol.declarations?.some(d => d.isTypeOnly)) continue;
  const resolved = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  if (!(resolved.flags & ts.SymbolFlags.Value)) continue;
  const name = symbol.name;
  const origin = resolved.valueDeclaration ?? resolved.declarations?.[0] ?? file;
  const type = checker.getTypeOfSymbolAtLocation(resolved,origin);
  const signature = type.getCallSignatures()[0];
  const props = [];
  const members = [];
  const doc = s => ts.displayPartsToString(s.getDocumentationComment(checker));
  const describe = (sig,prefix) => {
    const param = sig?.getParameters()[0];
    if (!param || !/^[A-Z]/.test(name)) return;
    const input=checker.getTypeOfSymbolAtLocation(param,origin);
    const variants=input.isUnion()?input.types:[input];
    const seen=new Set();
    for (const prop of variants.flatMap(t=>t.getProperties())) {
      if(seen.has(prop.name))continue;
      seen.add(prop.name);
      const required = variants.every(t=>t.getProperty(prop.name)&&!(t.getProperty(prop.name).flags & ts.SymbolFlags.Optional));
      if (!required && !prop.declarations?.some(d => !d.getSourceFile().fileName.includes('node_modules')) &&
          !['children','disabled','value','placeholder','type','defaultValue','onChange','onClick','render','className','open','onOpenChange'].includes(prop.name)) continue;
      const value = checker.getTypeOfSymbolAtLocation(prop,origin);
      props.push({ name: prefix+prop.name, type: clean(checker.typeToString(value,origin,ts.TypeFormatFlags.NoTruncation)), required, description: doc(prop), deprecated:prop.getJsDocTags().some(t=>t.name==="deprecated")||undefined });
    }
  };
  describe(signature,'');
  for (const member of type.getProperties().filter(s => /^[A-Z]/.test(s.name))) {
    members.push(member.name);
    describe(checker.getTypeOfSymbolAtLocation(member,origin).getCallSignatures()[0],member.name+'.');
  }
  const kind = /^[A-Z]/.test(name) ? 'Component' : name.startsWith('use') ? 'Hook' : 'Utility';
  const example = snippets[name] ? { code: snippets[name] } : examples.get(name);
  if (!example) throw Error('Provide an example for ' + name);
  const description = descriptions[name] || summaries.get(name) || doc(resolved);
  if (!description) throw Error('Provide a description for ' + name);
  entries.push({ name, kind, description, members, props,
    signature: signature ? clean(checker.signatureToString(signature)) : members.join(', '),
    source: relative('.',origin.getSourceFile().fileName).replaceAll('\\','/'),
    usage: 'import { '+name+' } from "wild-ui";', example });
}
entries.sort((a,b) => a.name < b.name ? -1 : 1);
if (!entries.length || entries.some(e => e.source.startsWith('..'))) throw Error('Invalid public surface');
const llms = ['# Wild UI '+version, '', '> React 18/19 · ESM. Import wild-ui/styles.css once. Place Theme inside LocaleProvider.',
  '', '## Public API', ...entries.map(e => '- ['+e.name+'](https://ui.inkloom.im/#/patterns/api/'+e.name+') · '+
    (e.props.filter(p => p.required).map(p => p.name).join(', ') || e.kind))].join('\n')+'\n';
for (const dir of ['dist','public']) {
  mkdirSync(dir,{recursive:true});
  writeFileSync(dir+'/api.json',JSON.stringify({ version, entries }));
  writeFileSync(dir+'/llms.txt',llms);
}
console.log('API entries',entries.length,'demo snippets',entries.filter(e => e.example).length);
