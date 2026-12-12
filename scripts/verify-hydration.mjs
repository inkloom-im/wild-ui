// Executed from the temporary consumer, resolving React and Wild UI from its own node_modules.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createElement as h, useEffect } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { Theme, Button, DataTable, DescriptionList, Skeleton, Empty, StreamingMarkdown } from 'wild-ui';

const { JSDOM } = createRequire(process.argv[2])('jsdom');
let clicked = false;
let mounted;
const ready = new Promise(resolve => { mounted = resolve; });
const records = [{ id: 'Atlas' }];
function Sample() {
  useEffect(() => { mounted(); }, []);
  return h(Theme, null,
    h(Button, { asChild: true, onClick: () => { clicked = true; } }, h('a', { href: '#details' }, 'Details')),
    h(DescriptionList, { items: [{ label: 'Key', sensitive: true, value: 'demo-private-value' }] }),
    h(Skeleton, { variant: 'chart' }),
    h(Empty, { title: 'No matches', variant: 'no-match' }),
    h(StreamingMarkdown, { markdown: '**Ready**' }),
    h(DataTable, { caption: 'Inventory', rows: records, responsive: 'cards', getRowId: row => row.id,
      columns: [{ id: 'name', header: 'Name', rowHeader: true, cell: row => row.id }] }));
}

const html = renderToString(h(Sample));
assert.ok(!html.includes('demo-private-value'));
assert.match(html, /<table/);
const dom = new JSDOM('<main>' + html + '</main>', { url: 'http://localhost/' });
const { window } = dom;
for (const name of ['window', 'document', 'HTMLElement', 'Element', 'Node', 'MutationObserver']) {
  globalThis[name] = window[name];
}
const container = document.querySelector('main');
const region = container.querySelector('[role="region"]');
region.getBoundingClientRect = () => ({ width: 375 });
const errors = [];
const root = hydrateRoot(container, h(Sample), { onRecoverableError: e => errors.push(e.message) });
try {
  await ready;
  for (let i = 0; i < 100 && !region.querySelector('li'); i++) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.equal(region.querySelector('li')?.textContent, 'Atlas');
  assert.equal(container.querySelector('button a'), null);
  container.querySelector('a').dispatchEvent(new window.MouseEvent('click', { detail: 1, bubbles: true }));
  assert.ok(clicked);
  assert.deepEqual(errors, []);
} finally {
  root.unmount();
  window.close();
}
