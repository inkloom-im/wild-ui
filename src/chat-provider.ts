import type { AIChatRequest } from './ai-chat.js';

export type ChatMedia = { type: 'image'; url: string } | { type: 'audio'; wav: string };

export type ChatEvent =
  | {type:'usage';input?:number;output?:number}
  | {type:'tool';index:number;name?:string;arguments?:string;id?:string}
  | {type:'resume';cursor:string};

/** OpenAI-compatible SSE via a host-owned proxy. Credentials belong on the server. */
export interface ChatProviderOptions {
  model: string;
  /** Only opt in with a host that replays stable, unique SSE ids without re-running the prompt. */
  resume?: {requestId:string; attempts:number};
  onEvent?:(event:ChatEvent)=>void;
  endpoint?: string;
  media?: readonly ChatMedia[];
  request?: typeof fetch;
  protocol?: 'openai' | 'anthropic';
  timeoutMs?: number;
  /** Only HTTP 429/502/503/504 before the first event. Disabled by default. */
  retries?: number;
  maxTokens?: number;
}

function pause(ms: number, signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => { signal.removeEventListener('abort', cancel); resolve(); }, ms);
    function cancel() { clearTimeout(timer); reject(signal.reason); }
    signal.addEventListener('abort', cancel, { once: true });
  });
}

export function createChatStream({ model, resume, onEvent, protocol = 'openai', timeoutMs = 90000, retries = 0, maxTokens = 2048,
  endpoint = protocol === 'openai' ? '/api/chat/completions' : '/api/messages', media = [], request = fetch }: ChatProviderOptions) {
  return async function* ({ messages, signal }: AIChatRequest): AsyncGenerator<string> {
    const body = messages.map(({ role, content, references, attachments }, index) => {
      const text = [content, ...(references ?? []).map(r => r.content), ...(attachments ?? []).map(a => a.content)].join('\n\n');
      if (!media.length || role !== 'user' || index !== messages.length-1) return { role, content: text };
      return { role, content: [{ type: 'text', text }, ...media.map(item => item.type === 'image'
        ? { type: 'image_url', image_url: { url: item.url } }
        : { type: 'input_audio', input_audio: { format: 'wav', data: item.wav } })] };
    });
    if (protocol === 'anthropic' && media.length) throw Error('Messages adapter supports text only');
    const limit = Math.max(0, Math.min(3, Math.floor(retries) || 0));
    const combined = AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]);
    if(resume&&(!/^[a-z0-9._:-]{1,128}$/i.test(resume.requestId)||!Number.isSafeInteger(resume.attempts)||resume.attempts<0||resume.attempts>3))throw Error('Invalid resume policy');
    const seen=new Set<string>();
    let cursor='',resumable=!!resume;
    for(let reconnect=0;;reconnect++){
    if(reconnect){
      onEvent?.({type:'resume',cursor});
      await pause(250*2**(reconnect-1),combined);
    }
    let response: Response;
    for (let i = 0; ; i++) {
      response = await request(endpoint, {
        method: 'POST', signal: combined, redirect: 'error', mode: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream',
          ...(resume?{'Idempotency-Key':resume.requestId}:{}),...(cursor?{'Last-Event-ID':cursor}:{}) },
        body: JSON.stringify({ model, stream: true, messages: body,
          ...(protocol === 'anthropic' ? { max_tokens: maxTokens } : onEvent?{stream_options:{include_usage:true}}:{}) }),
      });
      if (![429,502,503,504].includes(response.status) || i >= limit) break;
      const seconds = Number(response.headers.get('Retry-After'));
      if (seconds > 30) break;
      await response.body?.cancel();
      await pause(seconds > 0 ? seconds * 1000 : 350 * 2**i, combined);
    }
    if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('text/event-stream'))
      throw Error('Chat stream unavailable (' + response.status + ')');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finished = false;
    let interrupted=false;
    try {
      while (true) {
        combined.throwIfAborted();
        let read:ReadableStreamReadResult<Uint8Array>;
        try{read=await reader.read();}
        catch(error){
          combined.throwIfAborted();
          if(!cursor||!resumable||reconnect>=(resume?.attempts??0))throw error;
          interrupted=true;break;
        }
        const { value, done } = read;
        buffer += decoder.decode(value, { stream: !done });
        // In replay mode an unterminated event may contain a truncated UTF-8 or JSON frame.
        if (done && !resumable) buffer += '\n\n';
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop()!;
        if (buffer.length > 2_000_000) throw Error('Stream event too large');
        for (const event of events) {
          combined.throwIfAborted();
          const data = event.split(/\r?\n/).filter(line => line.startsWith('data:'))
            .map(line => line.slice(5).trimStart()).join('\n').trim();
          if (!data) continue;
          if(data==='[DONE]')return;
          if(data.length>2_000_000)throw Error('Stream event too large');
          if(resumable){
            const id=event.match(/^id: *([!-~]{1,256})\r?$/m)?.[1];
            if(!id)resumable=false;
            else{
              if(seen.has(id))continue;
              if(seen.size>=100000)throw Error('Too many events');
              seen.add(id);cursor=id;
            }
          }
          const payload = JSON.parse(data);
          if (payload.error) throw Error('Provider error');
          const usage=payload.usage??payload.message?.usage;
          if(usage)onEvent?.({type:'usage',input:usage.input_tokens??usage.prompt_tokens,output:usage.output_tokens??usage.completion_tokens});
          if (protocol === 'anthropic') {
            if(payload.content_block?.type==='tool_use')onEvent?.({type:'tool',index:payload.index,id:payload.content_block.id,name:payload.content_block.name});
            if(payload.delta?.type==='input_json_delta')onEvent?.({type:'tool',index:payload.index,arguments:payload.delta.partial_json});
            if (payload.type === 'message_stop') return;
            if (payload.type === 'content_block_delta' && payload.delta?.type === 'text_delta'
              && typeof payload.delta.text === 'string') yield payload.delta.text;
            continue;
          }
          const choice = payload.choices?.[0];
          for(const call of choice?.delta?.tool_calls??[])onEvent?.({type:'tool',index:call.index,id:call.id,name:call.function?.name,arguments:call.function?.arguments});
          if (choice?.finish_reason) finished = true;
          const chunk = choice?.delta?.content;
          if (typeof chunk === 'string' && chunk) yield chunk;
        }
        if (done) {
          if(!finished&&cursor&&resumable&&reconnect<(resume?.attempts??0)){interrupted=true;break;}
          if (!finished) throw Error('Incomplete chat stream');
          return;
        }
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    if(!interrupted)return;
    }
  };
}
