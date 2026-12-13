import { createInterface } from 'node:readline';
import { readFileSync } from 'node:fs';

const { version, entries } = JSON.parse(readFileSync(new URL('../dist/api.json',import.meta.url),'utf8'));
const recipes = {
  management: ['QueryBuilder','ServerDataTable','DataGrid','StepForm'],
  agents: ['AgentGraph','ToolInspector','RunHistory','ModelComparison'],
  workspace: ['AppLayout','SplitWorkspace','DashboardPro','AnalyticsChart'],
};
const tools = [
  ['get_recipe','Composition examples: management, agents or workspace','name'],
  ['search_components','Search public Wild UI components and helpers','query'],
  ['get_component','Read the props, types and example for an exact export','name'],
].map(([name, description, key]) => ({ name, description, inputSchema: {
  type:'object', properties:{ [key]: { type:'string' } }, required:[key], additionalProperties:false,
} }));

function call({ name, arguments: args } = {}) {
  if (name === 'get_recipe' && typeof args?.name==='string' && Object.hasOwn(recipes,args.name))
    return recipes[args.name].map(name=>entries.find(e=>e.name===name)).map(({name,usage,example})=>({name,usage,example}));
  if (name === 'search_components' && typeof args?.query === 'string') {
    const q = args.query.toLowerCase();
    return entries.filter(e => (e.name+' '+e.kind+' '+e.description+' '+e.props.map(p=>p.name).join(' ')).toLowerCase().includes(q))
      .map(e => ({ name:e.name,kind:e.kind }));
  }
  if (name === 'get_component' && typeof args?.name === 'string')
    return entries.find(e => e.name === args.name);
}

export function respond(message) {
  if (!message || typeof message.method !== 'string' || message.jsonrpc !== '2.0')
    return { jsonrpc:'2.0',id:null,error:{code:-32600,message:'Invalid request'} };
  const { id, method, params } = message;
  if (id === undefined) return;
  const reply = { jsonrpc: '2.0', id };
  switch (method) {
    case 'initialize': {
      const requested = params?.protocolVersion;
      reply.result = {
        protocolVersion: ['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(requested) ? requested : '2025-06-18',
        capabilities:{tools:{}}, serverInfo:{name:'wild-ui',version},
      };
      break;
    }
    case 'ping': reply.result = {}; break;
    case 'tools/list': reply.result = { tools }; break;
    case 'tools/call': {
      const result = call(params ?? {});
      reply.result = { content:[{type:'text',text:result ? JSON.stringify(result) : 'Unknown component or invalid query'}],
        isError: !result };
      break;
    }
    default: reply.error = { code:-32601, message:'Method not found' };
  }
  return reply;
}

export function startServer() {
  createInterface({ input: process.stdin, crlfDelay: Infinity }).on('line',line => {
    let result;
    try { result = respond(JSON.parse(line)); }
    catch { result = {jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}}; }
    if (result) process.stdout.write(JSON.stringify(result)+'\n');
  });
}
