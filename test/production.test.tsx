import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { createChatStream, matchesQuery, validQuery, GenerativeUI, CitationReader, type Query,
  type FilterField, type ChatProviderOptions } from '../src';

afterEach(cleanup);

test('query composition uses group operators, handles empty subgroups and rejects deep input', () => {
  const fields: FilterField<number>[] = [{ type:'range',label:'n',id:'n',read:n => n }];
  const rule = (value:string,upper:string) => ({field:'n',value,upper});
  const empty: Query = {match:'all',rules:[],children:[]};
  const query: Query = {match:'all',rules:[rule('1','')],children:[
    {match:'any',rules:[rule('','3'),rule('8','')],children:[{...empty,children:[empty]}]}]};
  expect(validQuery(fields,query)).toBe(true);
  expect([0,1,4,8].filter(n => matchesQuery(n,fields,query))).toEqual([1,8]);
  expect(validQuery(fields,{...query,children:[{}]})).toBe(false);
  const cyclic = {...empty,children:[] as Query[]};
  cyclic.children.push(cyclic);
  expect(validQuery(fields,cyclic)).toBe(false);
});

test('model output only renders recognized scalar data', () => {
  const {container,rerender} = render(<GenerativeUI value={[{type:'metric',label:'Queue',value:4}]}/>);
  expect(screen.getByText('Queue')).toBeTruthy();
  rerender(<GenerativeUI value={[{type:'text',label:'<img src="bad">'}]}/>);
  expect(container.querySelector('img')).toBeNull();
  rerender(<GenerativeUI value={[{type:'chart',label:'Invalid',data:[{label:'x',value:{}}]}]}/>);
  expect(screen.getByRole('alert')).toBeTruthy();
  rerender(<CitationReader items={[{id:'x',title:'Source',quote:'apple',source:'an apple',url:'javascript:bad'}]}/>);
  expect(container.querySelector('mark')?.textContent).toBe('apple');
  expect(container.querySelector('a')).toBeNull();
});

async function collect(options: ChatProviderOptions, signal = new AbortController().signal) {
  const parts = [];
  for await (const delta of createChatStream(options)({ signal, attempt:1, messages:[{role:'user',content:'Ping'}] })) parts.push(delta);
  return parts.join('');
}
const stream = (body:string) => new Response(body,{headers:{'content-type':'text/event-stream'}});
test('messages protocol retries temporary HTTP errors before output and reads text deltas',async () => {
  let calls = 0;
  const value = await collect({model:'model',protocol:'anthropic',retries:1,request:async (url,init) => {
    expect(url).toBe('/api/messages');
    expect(JSON.parse(String(init?.body)).max_tokens).toBe(2048);
    if (!calls++) return new Response(null,{status:503});
    return stream('data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"hello"}}\n\ndata: {"type":"message_stop"}\n\n');
  }});
  expect(calls).toBe(2);
  expect(value).toBe('hello');
});

test('stream timeout propagates to transport and no retry duplicates partial output',async () => {
  const request = vi.fn(async () => stream('data: {"choices":[{"delta":{"content":"a"}}]}\n\n'));
  await expect(collect({model:'a',retries:2,request})).rejects.toThrow('Incomplete');
  expect(request).toHaveBeenCalledTimes(1);
  const hanging: typeof fetch = (_,init) => new Promise((_,reject) => {
    init?.signal?.addEventListener('abort',() => reject(init.signal?.reason));
  });
  await expect(collect({model:'a',timeoutMs:10,request:hanging})).rejects.toMatchObject({name:'TimeoutError'});
});
