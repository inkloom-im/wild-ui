import { maxDocumentBytes, maxInstructionLength, reviewEndpoint } from '../demo/ai-workbench-document';
import { generateDocumentReview, reviewProvider, ReviewError } from './workbench-review';

const maxRequestBytes = maxDocumentBytes * 6 + maxInstructionLength * 6 + 4096;
const loopbackAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const loopbackHost = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;

async function readBody(request) {
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let body = '';
  try {
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      bytes += chunk.byteLength;
      if (bytes > maxRequestBytes) throw new ReviewError(413, '稿件或审阅指令超过大小限制。');
      body += decoder.decode(chunk, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch (error) {
    if (error instanceof ReviewError) throw error;
    throw new ReviewError(400, '审阅请求格式不正确。');
  }
}

function json(response, status, payload) {
  if (response.destroyed || response.writableEnded) return;
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(payload));
}

export function workbenchReviewPlugin(options) {
  const provider = reviewProvider(options);
  const handler = (request, response, next) => {
    if (request.url?.split('?')[0] !== reviewEndpoint) return next();
    const origin = request.headers.origin;
    const host = request.headers.host ?? '';
    if (!loopbackAddresses.has(request.socket.remoteAddress ?? '') ||
        !loopbackHost.test(host) ||
        request.headers['sec-fetch-site'] === 'cross-site' ||
        (origin && !['http://', 'https://'].some(protocol => origin === protocol + host))) {
      return json(response, 403, { error: '本地审阅服务仅接受同源请求。' });
    }
    if (request.method === 'GET') return json(response, 200, { provider });
    if (request.method !== 'POST') return json(response, 405, { error: '请使用 POST 发送审阅请求。' });
    if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] ?? '')) {
      return json(response, 415, { error: '审阅请求需要 JSON 正文。' });
    }
    const controller = new AbortController();
    response.once('close', () => controller.abort());
    const timeout = AbortSignal.timeout(provider === 'qwen4' ? 150_000 : 60_000);
    const signal = AbortSignal.any([controller.signal, timeout]);
    void readBody(request).then(body => generateDocumentReview(body, options, signal)).then(result => {
      json(response, 200, result);
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error instanceof ReviewError) {
        if (error.status === 413) response.setHeader('Connection', 'close');
        return json(response, error.status, { error: error.message });
      }
      json(response, timeout.aborted ? 504 : 502, { error: timeout.aborted ? '模型审阅超时，请重试。' : '暂时无法连接审阅服务，请重试。' });
    });
  };
  return {
    name: 'wild-ui-workbench-review',
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}
