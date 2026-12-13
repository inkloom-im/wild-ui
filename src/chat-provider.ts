import type { AIChatRequest } from './ai-chat.js';

export type ChatMedia = { type: 'image'; url: string } | { type: 'audio'; wav: string };

/** OpenAI-compatible SSE via a host-owned proxy. Credentials belong on the server. */
export interface ChatProviderOptions {
  model: string;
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

export function createChatStream({ model, protocol = 'openai', timeoutMs = 90000, retries = 0, maxTokens = 2048,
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
    let response: Response;
    for (let i = 0; ; i++) {
      response = await request(endpoint, {
        method: 'POST', signal: combined, redirect: 'error', mode: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ model, stream: true, messages: body,
          ...(protocol === 'anthropic' ? { max_tokens: maxTokens } : {}) }),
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
    try {
      while (true) {
        combined.throwIfAborted();
        const { value, done } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        if (done) buffer += '\n\n';
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop()!;
        if (buffer.length > 2_000_000) throw Error('Stream event too large');
        for (const event of events) {
          combined.throwIfAborted();
          const data = event.split(/\r?\n/).filter(line => line.startsWith('data:'))
            .map(line => line.slice(5).trimStart()).join('\n').trim();
          if (!data) continue;
          if (data === '[DONE]') return;
          const payload = JSON.parse(data);
          if (payload.error) throw Error('Provider error');
          if (protocol === 'anthropic') {
            if (payload.type === 'message_stop') return;
            if (payload.type === 'content_block_delta' && payload.delta?.type === 'text_delta'
              && typeof payload.delta.text === 'string') yield payload.delta.text;
            continue;
          }
          const choice = payload.choices?.[0];
          if (choice?.finish_reason) finished = true;
          const chunk = choice?.delta?.content;
          if (typeof chunk === 'string' && chunk) yield chunk;
        }
        if (done) {
          if (!finished) throw Error('Incomplete chat stream');
          return;
        }
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  };
}
