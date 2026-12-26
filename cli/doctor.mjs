import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { audit } from './audit.mjs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const apiEntries = JSON.parse(readFileSync(new URL('../dist/api.json', import.meta.url), 'utf8'))
  .entries;
const componentCount = apiEntries.filter(entry => entry.kind === 'Component').length;

const ignoredDirs = new Set([
  'node_modules',
  'dist',
  'site-dist',
  'build',
  'out',
  '.next',
  'coverage',
  'vendor',
]);

function parseSemver(raw) {
  if (typeof raw !== 'string') return null;
  const match = /(\d+)\.(\d+)\.(\d+)/.exec(raw);
  if (!match) return null;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

function isSupportedReact(version) {
  const parsed = parseSemver(version);
  if (!parsed) return null;
  if (parsed.major === 18) return parsed.minor >= 2;
  if (parsed.major === 19) return true;
  return false;
}

function collectSourceFiles(rootDir) {
  const files = [];
  function walk(dir) {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const item of entries) {
      if (item.isSymbolicLink() || item.name.startsWith('.') || ignoredDirs.has(item.name)) {
        continue;
      }
      const full = join(dir, item.name);
      if (item.isDirectory()) {
        walk(full);
        continue;
      }
      if (!item.isFile() || !/\.(?:jsx?|tsx?|css|mjs)$/.test(item.name)) continue;
      try {
        if (files.length >= 2000 || statSync(full).size > 524288) continue;
      } catch {
        continue;
      }
      files.push(full);
    }
  }
  walk(rootDir);
  return files;
}

function hasValidTailwindLayerOrder(cssText) {
  const decls = [...cssText.matchAll(/@layer\s+([^;{]+)[;{]/g)].flatMap(([, names]) =>
    names.split(',').map(name => name.trim().split('.')[0]),
  );
  const wildIndex = decls.indexOf('wild-ui');
  const utilitiesIndex = decls.indexOf('utilities');
  return wildIndex >= 0 && utilitiesIndex > wildIndex;
}

export function doctor(rootDir = '.') {
  const manifestPath = join(rootDir, 'package.json');
  const app = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
  const deps = { ...app.devDependencies, ...app.dependencies };
  const installed = deps['wild-ui'] ?? null;
  const reactSpec = deps.react ?? null;
  const reactDomSpec = deps['react-dom'] ?? null;

  const checks = [];

  // 1. Wild UI version check
  const installedVer = parseSemver(installed);
  const pkgVer = parseSemver(pkg.version);
  const versionMatches =
    Boolean(installedVer && pkgVer) &&
    installedVer.major === pkgVer.major &&
    installedVer.minor === pkgVer.minor &&
    installedVer.patch === pkgVer.patch;
  if (!installed) {
    checks.push({
      id: 'wild-ui-version',
      status: 'warn',
      message: 'package.json does not declare wild-ui.',
      hint: `Add "wild-ui": "^${pkg.version}" to dependencies.`,
    });
  } else if (!versionMatches) {
    checks.push({
      id: 'wild-ui-version',
      status: 'info',
      message: `Declared wild-ui (${installed}) differs from running CLI (${pkg.version}).`,
      hint: 'Run "wild-ui upgrade --dry-run" to review upgrades.',
    });
  } else {
    checks.push({
      id: 'wild-ui-version',
      status: 'pass',
      message: `wild-ui ${installed} matches installed CLI ${pkg.version}.`,
    });
  }

  // 2. React peer check
  const reactOk = isSupportedReact(reactSpec);
  const reactDomOk = isSupportedReact(reactDomSpec);
  const reactParsed = parseSemver(reactSpec);
  const reactDomParsed = parseSemver(reactDomSpec);
  if (!reactSpec) {
    checks.push({
      id: 'react-peer',
      status: 'warn',
      message: 'react is not declared in package.json.',
      hint: 'Install react and react-dom (^18.2.0 || ^19.0.0).',
    });
  } else if (reactOk === false || reactDomOk === false) {
    checks.push({
      id: 'react-peer',
      status: 'error',
      message: `Unsupported React version (react: ${reactSpec}, react-dom: ${reactDomSpec ?? 'missing'}).`,
      hint: 'Wild UI requires React 18.2+ or 19.x.',
    });
  } else if (reactParsed && reactDomParsed && reactParsed.major !== reactDomParsed.major) {
    checks.push({
      id: 'react-peer',
      status: 'error',
      message: `Mismatched react (${reactSpec}) and react-dom (${reactDomSpec}) major versions.`,
      hint: 'Align react and react-dom to the same major version.',
    });
  } else {
    checks.push({
      id: 'react-peer',
      status: 'pass',
      message: `React peer compatible (react: ${reactSpec}${reactDomSpec ? `, react-dom: ${reactDomSpec}` : ''}).`,
    });
  }

  // Scan project source files once for CSS entry & Tailwind checks
  const files = collectSourceFiles(rootDir);
  const cssEntries = new Set();
  const tailwindCssFiles = [];
  let importsTailwind = Boolean(deps.tailwindcss);
  for (const file of files) {
    let text;
    try {
      text = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    for (const match of text.matchAll(/['"](wild-ui\/(?:styles|styles\.layered|base|advanced|suite|tokens)\.css)['"]/g)) {
      cssEntries.add(match[1]);
    }
    if (file.endsWith('.css') && /@import\s+['"]tailwindcss['"]/.test(text)) {
      importsTailwind = true;
      tailwindCssFiles.push({ file, text });
    } else if (file.endsWith('.css') && text.includes('wild-ui/styles.layered.css')) {
      tailwindCssFiles.push({ file, text });
    }
  }

  // 3. CSS entry check
  const hasLegacy = cssEntries.has('wild-ui/styles.css');
  const hasLayered = cssEntries.has('wild-ui/styles.layered.css');
  if (hasLegacy && hasLayered) {
    checks.push({
      id: 'css-entry',
      status: 'error',
      message: 'Both wild-ui/styles.css and wild-ui/styles.layered.css are imported.',
      hint: 'Import only wild-ui/styles.layered.css when using Tailwind v4 @layer, or only wild-ui/styles.css otherwise.',
    });
  } else if (files.length > 0 && cssEntries.size === 0) {
    checks.push({
      id: 'css-entry',
      status: 'warn',
      message: 'No wild-ui stylesheet import found.',
      hint: 'Import "wild-ui/styles.css" (or "wild-ui/styles.layered.css" for Tailwind v4) once in your app entry.',
    });
  } else {
    checks.push({
      id: 'css-entry',
      status: 'pass',
      message: cssEntries.size
        ? `Stylesheet entry detected: ${[...cssEntries].join(', ')}.`
        : 'No source files scanned for CSS imports.',
    });
  }

  // 4. Tailwind v4 @layer ordering check
  if (importsTailwind) {
    if (hasLegacy && !hasLayered) {
      checks.push({
        id: 'tailwind-layer',
        status: 'warn',
        message: 'Tailwind detected alongside unlayered wild-ui/styles.css.',
        hint: 'Switch to wild-ui/styles.layered.css and declare @layer theme, base, wild-ui, components, utilities; before Tailwind.',
      });
    } else if (hasLayered) {
      const valid = tailwindCssFiles.some(
        ({ text }) =>
          text.includes('wild-ui/styles.layered.css') && hasValidTailwindLayerOrder(text),
      );
      checks.push(
        valid
          ? {
              id: 'tailwind-layer',
              status: 'pass',
              message: 'Tailwind v4 @layer order places wild-ui before utilities.',
            }
          : {
              id: 'tailwind-layer',
              status: 'error',
              message: 'wild-ui/styles.layered.css is missing a valid @layer order declaration.',
              hint: 'Add `@layer theme, base, wild-ui, components, utilities;` before `@import "tailwindcss";`.',
            },
      );
    } else {
      checks.push({
        id: 'tailwind-layer',
        status: 'info',
        message: 'Tailwind detected; use wild-ui/styles.layered.css if you want utility classes to override Wild UI defaults.',
      });
    }
  }

  // 5 & 6. Deprecated APIs and unknown --rw-* tokens
  const report = audit(rootDir);
  const deprecatedIssues = report.issues.filter(item => item.issue.startsWith('Deprecated:'));
  const unknownTokenIssues = report.issues.filter(item =>
    item.issue.startsWith('Unknown design variable'),
  );
  checks.push(
    deprecatedIssues.length
      ? {
          id: 'deprecated-apis',
          status: 'warn',
          message: `Found ${deprecatedIssues.length} deprecated Wild UI usage(s).`,
          hint: 'Review issues list and migrate before 3.0.',
        }
      : {
          id: 'deprecated-apis',
          status: 'pass',
          message: 'No deprecated Wild UI usages detected.',
        },
  );
  checks.push(
    unknownTokenIssues.length
      ? {
          id: 'unknown-tokens',
          status: 'warn',
          message: `Found ${unknownTokenIssues.length} unknown --rw-* token reference(s).`,
          hint: 'Verify variable names against wild-ui/tokens.css.',
        }
      : {
          id: 'unknown-tokens',
          status: 'pass',
          message: 'No unknown --rw-* design variables detected.',
        },
  );

  const errors = checks.filter(c => c.status === 'error').length;
  const warnings = checks.filter(c => c.status === 'warn').length;

  return {
    version: pkg.version,
    declared: installed,
    react: reactSpec,
    reviewUpgrade: !installed || !versionMatches,
    components: componentCount,
    migration: 'wild-ui migrate Button Card --dry-run',
    styles: hasLayered ? 'wild-ui/styles.layered.css' : 'wild-ui/styles.css',
    ok: errors === 0,
    checks,
    summary: {
      filesScanned: report.files,
      errors,
      warnings,
      deprecatedCount: deprecatedIssues.length,
      unknownTokenCount: unknownTokenIssues.length,
    },
    issues: report.issues.slice(0, 50),
  };
}
