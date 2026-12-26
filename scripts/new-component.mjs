import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const validGroups = new Set([
  '基础与操作',
  '表单与输入',
  '选择与日期',
  '导航与布局',
  '内容与数据',
  '浮层与反馈',
  '编辑与文件',
  '移动端',
  'AI · 对话与输入',
  'AI · 上下文与模型',
  'AI · 代理与工具',
]);

const validDomains = new Set(['ai', 'data', 'forms', 'editor', 'mobile']);

function toSlug(name) {
  return name
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase();
}

function parseArgs(argv) {
  const name = argv[0];
  const flags = { dryRun: false, server: false };
  for (const arg of argv.slice(1)) {
    if (arg === '--dry-run') flags.dryRun = true;
    else if (arg === '--server') flags.server = true;
    else if (arg.startsWith('--group=')) flags.group = arg.slice('--group='.length);
    else if (arg.startsWith('--zh=')) flags.zh = arg.slice('--zh='.length);
    else if (arg.startsWith('--en=')) flags.en = arg.slice('--en='.length);
    else if (arg.startsWith('--domain=')) flags.domain = arg.slice('--domain='.length);
    else throw new Error(`Unknown flag: ${arg}`);
  }
  return { name, ...flags };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const { name, group, zh, en, domain, server, dryRun } = opts;
  if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name)) {
    throw new Error(
      'Usage: node scripts/new-component.mjs ComponentName --group="基础与操作" --zh="中文简介" --en="English summary" [--domain=ai|data|forms|editor|mobile] [--server] [--dry-run]',
    );
  }
  if (!group || !validGroups.has(group)) {
    throw new Error(`Invalid or missing --group. Choose one of: ${[...validGroups].join(', ')}`);
  }
  if (!zh?.trim() || !en?.trim()) {
    throw new Error('Both --zh and --en summaries are required.');
  }
  if (domain && !validDomains.has(domain)) {
    throw new Error(`Invalid --domain "${domain}". Choose one of: ${[...validDomains].join(', ')}`);
  }

  const slug = toSlug(name);
  const componentPath = join('src', `${slug}.tsx`).replaceAll('\\', '/');
  const testPath = join('test', `${slug}.test.tsx`).replaceAll('\\', '/');

  if (existsSync(componentPath)) {
    throw new Error(`Component file already exists: ${componentPath}`);
  }
  if (existsSync(testPath)) {
    throw new Error(`Test file already exists: ${testPath}`);
  }

  const directive = server ? '' : "'use client';\n";
  const componentSource = `${directive}import type { ComponentPropsWithoutRef } from 'react';
import { classes } from './classes.js';

export interface ${name}Props extends ComponentPropsWithoutRef<'div'> {
  label?: string;
}

export function ${name}({ label, className, children, ...props }: ${name}Props) {
  return (
    <div {...props} className={classes('rw-${slug}', className)} aria-label={label}>
      {children}
    </div>
  );
}
`;

  const testSource = `import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ${name} } from '../src/${slug}.js';

describe('${name}', () => {
  it('renders children and optional label', () => {
    render(<${name} label="${name}">Ready</${name}>);
    expect(screen.getByLabelText('${name}').textContent).toBe('Ready');
  });
});
`;

  const checklist = [
    {
      file: 'src/index.ts',
      snippet: `export { ${name}, type ${name}Props } from './${slug}.js';`,
    },
    ...(domain
      ? [
          {
            file: `src/entries/${domain}.ts`,
            snippet: `export { ${name}, type ${name}Props } from '../${slug}.js';`,
          },
        ]
      : []),
    {
      file: 'scripts/glossary.mjs',
      snippet: `${name}: ['${zh.trim()}', '${en.trim()}'],`,
    },
    {
      file: 'scripts/api-descriptions.mjs',
      snippet: `${name}: '${zh.trim()}',`,
    },
    {
      file: 'server/docs-pages.ts',
      snippet: `// Add "${name}" to group "${group}"`,
    },
    {
      file: 'demo/api-examples.tsx',
      snippet: `${name}: () => <${name} label="${name}">Demo</${name}>,`,
    },
  ];

  if (!dryRun) {
    mkdirSync('src', { recursive: true });
    mkdirSync('test', { recursive: true });
    writeFileSync(componentPath, componentSource);
    writeFileSync(testPath, testSource);
  }

  console.log(
    JSON.stringify(
      {
        dryRun,
        name,
        slug,
        group,
        domain: domain ?? null,
        server,
        files: [
          { path: componentPath, content: componentSource },
          { path: testPath, content: testSource },
        ],
        checklist,
      },
      null,
      2,
    ),
  );
}

main();
