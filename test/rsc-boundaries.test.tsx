import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcDir = resolve('src');

function listTsxFiles(dir: string): string[] {
  const result: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) result.push(...listTsxFiles(full));
    else if (entry.name.endsWith('.tsx')) result.push(full);
  }
  return result.sort();
}

function isClientModule(content: string): boolean {
  return /^\s*(?:'use client'|"use client")\s*;?/.test(content);
}

function stripCommentsAndStrings(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '')
    .replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, '""');
}

function resolveLocalModule(fromFile: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) return null;
  const base = resolve(dirname(fromFile), specifier).replace(/\.(js|mjs)$/, '');
  for (const candidate of [base + '.tsx', base + '.ts', join(base, 'index.tsx'), join(base, 'index.ts')]) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

describe('RSC client boundaries', () => {
  const files = listTsxFiles(srcDir);
  const clientHookOrGlobal =
    /\b(?:useState|useEffect|useLayoutEffect|useRef|useContext|useSyncExternalStore|useReducer|useTransition|useCallback|useMemo|useId|window|document|localStorage|sessionStorage|navigator|requestAnimationFrame)\b/;
  const eventHandlerProp = /\b(?:onClick|onChange|onKeyDown|onPointerDown)\s*=/;

  it('marks every interactive TSX module with "use client"', () => {
    const missing: string[] = [];
    for (const file of files) {
      const raw = readFileSync(file, 'utf8');
      if (isClientModule(raw)) continue;
      const code = stripCommentsAndStrings(raw);
      if (clientHookOrGlobal.test(code) || eventHandlerProp.test(code)) {
        missing.push(file.slice(srcDir.length + 1).replaceAll('\\', '/'));
      }
    }
    expect(missing).toEqual([]);
  });

  it('prevents server-safe TSX modules from value-importing "use client" modules', () => {
    const violations: string[] = [];
    const importRegex = /\bimport\s+(?!type\s)([^;]+?)\s+from\s+['"](\.[^'"]+)['"]/g;
    for (const file of files) {
      const raw = readFileSync(file, 'utf8');
      if (isClientModule(raw)) continue;
      for (const match of raw.matchAll(importRegex)) {
        const clause = match[1].trim();
        const specifier = match[2];
        // Skip named-only type imports like `import { type Foo, type Bar } from './x.js'`
        const namedMatch = /^\{([\s\S]*)\}$/.exec(clause);
        if (namedMatch) {
          const items = namedMatch[1]
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);
          if (items.length > 0 && items.every(item => /^type\s+/.test(item))) continue;
        }
        const target = resolveLocalModule(file, specifier);
        if (!target) continue;
        if (isClientModule(readFileSync(target, 'utf8'))) {
          violations.push(
            `${file.slice(srcDir.length + 1).replaceAll('\\', '/')} -> ${specifier}`,
          );
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
