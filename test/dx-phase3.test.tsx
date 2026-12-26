import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ArtifactPreview, RichMarkdown } from '../src/workspace/format.js';

const styleParts = [
  'foundation.css',
  'overlays-and-controls.css',
  'data.css',
  'navigation.css',
  'ai-and-editor.css',
  'widgets-and-pro.css',
  'product-recipe.css',
];

describe('Phase 3 split CSS architecture', () => {
  it('stores balanced domain stylesheets under src/styles/', () => {
    const entry = readFileSync('src/styles.css', 'utf8');
    for (const file of styleParts) {
      expect(entry).toContain(`@import "./styles/${file}";`);
      const css = readFileSync(`src/styles/${file}`, 'utf8');
      let depth = 0;
      for (const ch of css) {
        if (ch === '{') depth++;
        else if (ch === '}') depth--;
      }
      expect(depth, `${file} brace balance`).toBe(0);
      expect(css.trim().length).toBeGreaterThan(0);
    }
  });

  it('expands partials into self-contained dist/styles.css and dist/styles.layered.css', () => {
    const distStyles = readFileSync('dist/styles.css', 'utf8');
    expect(distStyles).toMatch(/^@import "\.\/tokens\.css";/);
    expect(distStyles).not.toMatch(/@import\s+["']\.\/styles\//);
    expect(distStyles).toContain('.rw-button');
    expect(distStyles).toContain('[data-rw-recipe=product]');

    const layered = readFileSync('dist/styles.layered.css', 'utf8');
    expect(layered).not.toMatch(/@import\b/);
    expect(layered).toContain('.rw-button');
  });
});

describe('Phase 3 docs routing hygiene', () => {
  it('removes dead branches shadowed by legacyPath() in demo/main.tsx', () => {
    const main = readFileSync('demo/main.tsx', 'utf8');
    for (const symbol of ['Examples', 'Reference', 'Editing', 'AIWorkbench', 'TaskQueueDemo']) {
      expect(main).not.toContain(`import('./${symbol.toLowerCase()}`);
      expect(main).not.toContain(`<${symbol}`);
    }
    expect(main).toContain('#/patterns/model-admin/virtual');
    expect(main).toContain('#/patterns/model-admin/pagination');
  });

  it('replaces the self-looping API link in demo/docs-app.tsx detail view', () => {
    const docsApp = readFileSync('demo/docs-app.tsx', 'utf8');
    expect(docsApp).not.toContain("href={'/#/patterns/api/' + item.name}");
    expect(docsApp).toContain("href={'/llms/components/' + item.id + '.md'}");
  });
});

describe('Phase 3 component scaffold CLI', () => {
  it('previews client component files and 6 registration snippets in --dry-run mode', () => {
    const raw = execFileSync(
      process.execPath,
      [
        'scripts/new-component.mjs',
        'DemoWidget',
        '--group=基础与操作',
        '--zh=演示组件',
        '--en=Demo widget',
        '--domain=forms',
        '--dry-run',
      ],
      { encoding: 'utf8' },
    );
    const plan = JSON.parse(raw) as {
      dryRun: boolean;
      files: Array<{ path: string; content: string }>;
      checklist: Array<{ file: string; snippet: string }>;
    };
    expect(plan.dryRun).toBe(true);
    const comp = plan.files.find(f => f.path === 'src/demo-widget.tsx');
    expect(comp?.content).toContain("'use client';");
    expect(comp?.content).toContain("import { classes } from './classes.js';");
    expect(plan.files.some(f => f.path === 'test/demo-widget.test.tsx')).toBe(true);
    expect(plan.checklist.map(c => c.file)).toEqual([
      'src/index.ts',
      'src/entries/forms.ts',
      'scripts/glossary.mjs',
      'scripts/api-descriptions.mjs',
      'server/docs-pages.ts',
      'demo/api-examples.tsx',
    ]);
  });

  it('omits "use client" when --server is passed', () => {
    const raw = execFileSync(
      process.execPath,
      [
        'scripts/new-component.mjs',
        'ServerBanner',
        '--group=基础与操作',
        '--zh=服务端横幅',
        '--en=Server banner',
        '--server',
        '--dry-run',
      ],
      { encoding: 'utf8' },
    );
    const plan = JSON.parse(raw) as { files: Array<{ path: string; content: string }> };
    const comp = plan.files.find(f => f.path === 'src/server-banner.tsx');
    expect(comp?.content).not.toContain("'use client'");
    expect(comp?.content).toContain("import { classes } from './classes.js';");
  });
});

describe('Phase 3 RichMarkdown and ArtifactPreview theme adaptation', () => {
  it('uses theme CSS variable background in ArtifactPreview HTML sandbox', () => {
    render(<ArtifactPreview title="Demo" format="html" source="<p>Hello</p>" />);
    const frame = document.querySelector('iframe[title="Demo"]') as HTMLIFrameElement | null;
    expect(frame).not.toBeNull();
    expect(frame?.style.background).toBe('var(--rw-paper, #ffffff)');
  });

  it('renders multi-block markdown cleanly via memoized RichMarkdown', () => {
    const { container } = render(<RichMarkdown source={'# Heading\n\nParagraph text'} />);
    expect(container.querySelector('.rw-rich-md')).not.toBeNull();
    expect(container.textContent).toContain('Heading');
    expect(container.textContent).toContain('Paragraph text');
  });
});
