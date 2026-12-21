import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, normalize, resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const CANONICAL_ORIGIN = 'https://ui.inkloom.im';

const canonicalHeader = [
  ['文档', '/docs'],
  ['设计理念', '/design'],
  ['Agent UI', '/docs/agent'],
  ['基础组件', '/docs/components'],
  ['示例与案例', '/examples'],
] as const;

const contentTypes: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

if (process.env.WILD_P0_ROUTE_FIXTURE === '1') {
  const root = resolve(process.cwd(), 'site-dist');
  test.beforeEach(async ({ page }) => {
    const serve = async (route: import('@playwright/test').Route) => {
      const url = new URL(route.request().url());
      let relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
      if (relative.endsWith('/')) relative += 'index.html';
      let file = resolve(root, normalize(relative));
      if (!file.startsWith(root)) {
        await route.fulfill({ status: 403, body: 'forbidden' });
        return;
      }
      if (statSync(file, { throwIfNoEntry: false })?.isDirectory()) {
        file = join(file, 'index.html');
      }
      if (!existsSync(file) || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
        await route.fulfill({ status: 404, body: 'not found' });
        return;
      }
      const ext = file.slice(file.lastIndexOf('.')).toLowerCase();
      await route.fulfill({
        body: readFileSync(file),
        contentType: contentTypes[ext] ?? 'text/plain; charset=utf-8',
      });
    };
    await page.route('http://wild.test/**/*', serve);
    await page.route('http://wild.test:4177/**/*', serve);
  });
}

async function expectUnifiedHeader(page: Page) {
  const banner = page.getByRole('banner');
  const nav = banner.getByRole('navigation', { name: '站点导航' });
  await expect(nav.getByRole('link')).toHaveCount(canonicalHeader.length);
  for (const [label, href] of canonicalHeader) {
    await expect(nav.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', href);
  }
  await expect(banner.getByRole('searchbox', { name: '搜索组件' })).toBeVisible();
  await expect(banner.getByText('视觉强度', { exact: true })).toBeVisible();
  await expect(banner.getByRole('switch', { name: '暗色' })).toBeVisible();
  await expect(banner.getByRole('link', { name: 'GitHub ↗' })).toBeVisible();
}

test('homepage exposes 5-item shell, dual install copy tracks, 6 scenes, 4 screens, and 3 flagships', async ({ page }) => {
  await page.goto('/');
  const shell = page.locator('.docs-shell');
  await expect(shell).toHaveAttribute('data-rw-wildness', 'standard');

  await expectUnifiedHeader(page);

  await expect(page.getByRole('heading', { name: /为 Agent 应用打造的\s*触觉 React UI。/ })).toBeVisible();
  await expect(page.getByText('npm i wild-ui', { exact: true })).toBeVisible();
  await expect(page.getByText('https://ui.inkloom.im/llms.txt', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: '查看 Agent 接入指南 →' })).toHaveAttribute('href', '/docs/for-agents');
  await expect(page.getByRole('link', { name: '浏览 Agent UI →' })).toHaveAttribute('href', '/docs/agent');
  await expect(page.getByRole('link', { name: '查看示例与案例' })).toHaveAttribute('href', '/examples');

  // Dual-track copy buttons show feedback (falls back to execCommand on non-HTTPS fixture origin)
  const copyNpmBtn = page.getByRole('button', { name: '复制 npm i wild-ui' });
  await copyNpmBtn.click();
  await expect(copyNpmBtn).toHaveText('已复制');

  const copyLlmsBtn = page.getByRole('button', { name: '复制 llms.txt 地址' });
  await copyLlmsBtn.click();
  await expect(copyLlmsBtn).toHaveText('已复制');

  // Exactly 6 Agent scenes and 4 homepage screens
  await expect(page.locator('[data-agent-scene]')).toHaveCount(6);
  await expect(page.locator('[data-home-screen]')).toHaveCount(4);

  // Zero historical 1.0–2.1 workbench matrix links on homepage
  await expect(
    page.locator(
      'a[href*="patterns/v1"], a[href*="patterns/1.0"], a[href*="patterns/1.1"], a[href*="patterns/1.2"], a[href*="patterns/1.3"], a[href*="patterns/2.0"], a[href*="patterns/2.1"]',
    ),
  ).toHaveCount(0);

  // 3 flagship example cards link to canonical routes
  const examplesSection = page.locator('[data-home-screen="examples"]');
  for (const href of ['/examples/coding-agent', '/examples/research-editorial', '/examples/model-operations']) {
    await expect(examplesSection.locator(`a[href="${href}"]`)).toBeVisible();
  }
});

test('MiniAgentDemo pauses for manual approval without auto-skipping and completes on approve', async ({ page }) => {
  await page.goto('/');
  const demo = page.locator('.home-agent-demo');

  await demo.getByRole('button', { name: '修复构建报错' }).click();

  const approveBtn = demo.getByRole('button', { name: '批准执行' });
  const rejectBtn = demo.getByRole('button', { name: '拒绝', exact: true });
  await expect(approveBtn).toBeVisible({ timeout: 3000 });
  await expect(rejectBtn).toBeVisible();

  // Wait ~1200ms and confirm it remains paused at manual approval
  await page.waitForTimeout(1200);
  await expect(approveBtn).toBeVisible();
  await expect(rejectBtn).toBeVisible();
  await expect(demo.getByText('Tool + Confirmation · 等待人工审批')).toBeVisible();

  await approveBtn.click();
  const status = demo.getByRole('status');
  await expect(status).toContainText('已批准执行');
  await expect(status).toContainText('DiffView');
  await expect(status).toContainText('TestResults');
});

test('design philosophy page renders canonical URL, 5 research cards, and live Theme sandbox', async ({ page }) => {
  await page.goto('/design');
  await expectUnifiedHeader(page);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${CANONICAL_ORIGIN}/design`);
  await expect(page.getByRole('heading', { name: '设计理念', exact: true, level: 1 })).toBeVisible();

  const cards = page.locator('[data-research-card]');
  await expect(cards).toHaveCount(5);
  for (const label of [
    'Base UI',
    'shadcn/ui',
    'Classic Neo-Brutalism / Quaily Wild',
    'Material UI & Ant Design',
    'WCAG 2.2 AA',
  ]) {
    await expect(cards.filter({ hasText: label }).first()).toBeVisible();
  }

  // Live sandbox Theme attributes update cleanly on recipe, wildness, and scheme toggle
  const stage = page.locator('.dp-sandbox-stage');
  await expect(stage).toHaveAttribute('data-rw-recipe', 'product');
  await expect(stage).toHaveAttribute('data-rw-wildness', 'standard');
  await expect(stage).toHaveAttribute('data-rw-theme', 'light');

  const controls = page.getByRole('region', { name: '局部主题控制' });
  await controls.getByRole('group', { name: '切换配方' }).getByText('Classic', { exact: true }).click();
  await expect(stage).not.toHaveAttribute('data-rw-recipe', /.+/);

  await controls.getByRole('group', { name: '切换强度' }).getByText('狂野', { exact: true }).click();
  await expect(stage).toHaveAttribute('data-rw-wildness', 'wild');

  await controls.locator('label.rw-switch').click();
  await expect(stage).toHaveAttribute('data-rw-theme', 'dark');
});

test('examples hub displays 3 flagship cards and showcase projects with CiyunArt pending', async ({ page }) => {
  await page.goto('/examples');
  await expectUnifiedHeader(page);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${CANONICAL_ORIGIN}/examples`);
  await expect(page.getByRole('heading', { name: '示例与案例', exact: true, level: 1 })).toBeVisible();

  await expect(page.locator('.examples-flagship-card')).toHaveCount(3);

  const showcase = page.locator('#showcase');
  for (const domain of ['tool.rexai.top', 'aios.rexai.top', 'aios-pro.rexai.top', 'www.rexai.top']) {
    await expect(showcase.locator(`a[href="https://${domain}"]`)).toBeVisible();
  }

  const ciyunCard = showcase.locator('.examples-showcase-card').filter({ hasText: 'CiyunArt / Huabu' });
  await expect(ciyunCard).toBeVisible();
  await expect(ciyunCard.locator('.examples-pending-status')).toBeVisible();
  await expect(ciyunCard.locator('a.examples-external-link')).toHaveCount(0);
});

test('flagship routes preserve header, toggle used components, and execute real state transitions', async ({ page }) => {
  // 1. Coding Agent
  await page.goto('/examples/coding-agent');
  await expectUnifiedHeader(page);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${CANONICAL_ORIGIN}/examples/coding-agent`);
  await page.locator('[data-example-components-toggle]').click();
  await expect(page.locator('.flagship-components-panel a[href^="/docs/components/"]').first()).toBeVisible();
  await page.getByRole('button', { name: '批准并运行测试' }).click();
  await expect(page.locator('.flagship-status-strip')).toContainText('已批准补丁：构建与测试全部通过。');
  await expect(page.getByRole('button', { name: '回到待审批状态' })).toBeVisible();

  // 2. Research & Editorial
  await page.goto('/examples/research-editorial');
  await expectUnifiedHeader(page);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${CANONICAL_ORIGIN}/examples/research-editorial`);
  await page.locator('[data-example-components-toggle]').click();
  await expect(page.locator('.flagship-components-panel a[href^="/docs/components/"]').first()).toBeVisible();
  await page.getByRole('button', { name: '采纳改写' }).click();
  await expect(page.locator('.flagship-paper-notice')).toContainText('已采纳');
  await expect(page.locator('.flagship-paper-meta')).toContainText('修订 1/3');

  // 3. Model Operations
  await page.goto('/examples/model-operations');
  await expectUnifiedHeader(page);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${CANONICAL_ORIGIN}/examples/model-operations`);
  await page.locator('[data-example-components-toggle]').click();
  await expect(page.locator('.flagship-components-panel a[href^="/docs/components/"]').first()).toBeVisible();
  await page.getByRole('group', { name: '预算档位' }).getByText('紧张 60k', { exact: true }).click();
  await expect(page.locator('.flagship-ops-status')).toContainText('紧张 60k');
  await page.getByRole('group', { name: '按状态筛选' }).getByText('降级', { exact: true }).click();
  await expect(page.locator('.flagship-table-panel')).toContainText('stream-fallback-ap');
  await expect(page.locator('.flagship-table-panel')).not.toContainText('coding-approval-primary');
});

test('component detail pages expose gzip badge, Copy for Agent, Markdown link, subcomponents, and clean sidebar', async ({ page }) => {
  await page.goto('/docs/components/button');
  await expect(page.locator('.ds-gzip-badge')).toBeVisible();
  await expect(page.locator('.ds-gzip-badge')).toContainText('gzip');
  await expect(page.getByRole('link', { name: '查看 Markdown ↗' })).toHaveAttribute('href', '/llms/components/button.md');

  const agentBar = page.locator('.ds-agent-bar');
  const copyAgentBtn = agentBar.getByRole('button');
  await expect(copyAgentBtn).toHaveText('Copy for Agent');
  await copyAgentBtn.click();
  await expect(copyAgentBtn).toHaveText('已复制 Markdown');

  await page.goto('/docs/components/card');
  await expect(page.locator('#subcomponents')).toBeVisible();
  await expect(page.locator('#subcomponents').getByRole('heading', { name: /子组件/ })).toBeVisible();

  await page.goto('/docs/components');
  const sidebar = page.locator('.ds-sidebar');
  const groups = sidebar.locator('details.ds-sidebar-group');
  await expect(groups.first()).toBeVisible();
  await expect(sidebar.getByRole('link', { name: 'CardHeader', exact: true })).toHaveCount(0);
  const groupCount = await groups.count();
  expect(groupCount).toBeGreaterThan(0);
  for (let i = 0; i < groupCount; i++) {
    await expect(groups.nth(i)).not.toHaveAttribute('open', '');
  }
});

test('legacy hash routes redirect cleanly to canonical paths', async ({ page }) => {
  const cases = [
    ['/#/examples', /\/examples\/?$/, '示例与案例'],
    ['/#/patterns/ai-workbench', /\/examples\/coding-agent\/?$/, 'Coding Agent 审批工作台'],
    ['/#/patterns/2.1', /\/examples\/research-editorial\/?$/, '深度研究与稿件审阅台'],
    ['/#/patterns/model-admin', /\/examples\/model-operations\/?$/, '模型路由与 Token 运营台'],
    ['/#/patterns/api/Button', /\/docs\/components\/button\/?$/, /Button/],
  ] as const;

  for (const [hash, urlPattern, heading] of cases) {
    await page.goto(hash);
    await expect(page).toHaveURL(urlPattern);
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
  }
});

test('build emits clean LLM artifacts and prerendered routes in site-dist/', async () => {
  const compact = readFileSync('site-dist/llms.txt', 'utf8');
  expect(compact).toContain('# Wild UI');
  expect(compact).toContain('wild-ui');
  expect(compact).toContain('/docs/components/');
  expect(compact).not.toContain('#/patterns/api/');

  const full = readFileSync('site-dist/llms-full.txt', 'utf8');
  expect(full).toContain('# Wild UI');
  expect(full).toContain('## Button');
  expect(full).toContain('Props');
  expect(full).toContain('Example');

  const depSections = [...full.matchAll(/### Dependencies\s*\r?\n([\s\S]*?)(?=\r?\n###? |\r?\n---|$)/g)];
  expect(depSections.length).toBeGreaterThan(0);
  for (const match of depSections) {
    expect(match[1]).not.toMatch(/^- `\.\.\//m);
    expect(match[1]).not.toMatch(/^- `\.\//m);
  }

  const buttonMd = readFileSync('site-dist/llms/components/button.md', 'utf8');
  expect(buttonMd).toContain('# Button');
  expect(buttonMd).toContain(`${CANONICAL_ORIGIN}/docs/components/button`);

  for (const routeFile of [
    'site-dist/design/index.html',
    'site-dist/examples/index.html',
    'site-dist/examples/coding-agent/index.html',
    'site-dist/examples/research-editorial/index.html',
    'site-dist/examples/model-operations/index.html',
  ]) {
    expect(existsSync(routeFile), `missing ${routeFile}`).toBe(true);
  }
});
