export type Values = Record<string, boolean | string | number>;
export type Scene = 'basic' | 'advanced' | 'business';

function indent(code: string, n: number) {
  return code.split('\n').map(line => line && ' '.repeat(n) + line).join('\n');
}

// Each entry is a checked JSX expression or a component body (for local state).
// The site never evaluates source text; only the compiled examples render.
export function createStandalone(source: string) {
  const bodies = new Map(
    [...source.matchAll(/^  (\w+): props => ([\s\S]+?),\s*(?=^  \w+: props => |^};)/gm)]
      .map(([, key, body]) => [key, body] as const),
  );

  return function standalone(
    name: string, values: Values, locale: string, mode: string, density: string,
    scene: Scene = 'basic', other = 'Badge', wildness = 'wild',
  ) {
    const setup: string[] = [];
    const edited = Object.keys(values).length > 0;
    if (edited) {
      // A typed spread keeps default attributes overridable and handles arbitrary input safely.
      const json = JSON.stringify(values, null, 2).replace(/</g, '\\u003c');
      setup.push('const props: Record<string, string | boolean | number> = ' + json + ';');
    }

    function sample(key: string, localName: string, edited: boolean) {
      const raw = bodies.get(key)!;
      const body = edited ? raw : raw.replace(/\s*\{\.\.\.props\}/, '');
      if (body.startsWith('{')) {
        setup.push('function ' + localName + '() ' + body.replace(/^  /gm, ''));
        return '<' + localName + ' />';
      }
      return body.startsWith('(') ? body.slice(1, -1).replace(/^    /gm, '').trim() : body;
    }

    let jsx = sample(name, 'Preview', edited);
    if (scene !== 'basic') {
      const partner = sample(other, 'Companion', false);
      jsx = scene === 'business' ? [
        '<UI.Card>',
        '  <UI.CardHeader><UI.CardTitle>Atlas / ' + name + '</UI.CardTitle></UI.CardHeader>',
        '  <UI.CardContent>', indent(jsx, 4), '  </UI.CardContent>',
        '  <UI.CardFooter>', indent(partner, 4), '  </UI.CardFooter>',
        '</UI.Card>',
      ].join('\n') : ['<div className="rw-pro-stack">', indent(jsx, 2), indent(partner, 2), '</div>'].join('\n');
    }
    return [
      '"use client";', '',
      ...(setup.some(line => line.startsWith('function ') && line.includes('useState')) ? ['import { useState } from "react";'] : []),
      'import * as UI from "wild-ui";',
      'import "wild-ui/styles.css";', '',
      ...setup.flatMap(line => [line, '']),
      'export default function Example() {',
      '  return (',
      '    <UI.LocaleProvider locale="' + locale + '">',
      '      <UI.Theme recipe="product" scheme="' + mode + '" density="' + density + '" wildness="' + wildness + '" className="rw-suite-panel">',
      indent(jsx, 8),
      '      </UI.Theme>',
      '    </UI.LocaleProvider>',
      '  );',
      '}',
    ].join('\n');
  };
}

export function standaloneSource(source: string, component: string, scheme = 'light', wildness = 'wild', density = 'comfortable') {
  // Use exactly the component rendered below, but point copies at the published package.
  return [
    "'use client';",
    '',
    source.trim().replace(" } from '../src';", ", Theme } from 'wild-ui';\nimport 'wild-ui/styles.css';"),
    '',
    'export default function Example() {',
    '  return (',
    '    <Theme recipe="product" scheme="' + scheme + '" wildness="' + wildness + '" density="' + density + '">',
    '      <' + component + ' />',
    '    </Theme>',
    '  );',
    '}',
  ].join('\n');
}

export { standaloneSource as selectSource };
