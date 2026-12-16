import type { ColorScheme, Wildness } from '../src';
import type { PreviewState, Spec } from './catalog';

// Display labels such as "Chain of Thought" are not JavaScript identifiers.
export function exportName(spec: Spec) {
  return spec.name.replace(/\s+(\w)/g, (_, letter: string) => letter.toUpperCase());
}

export function snippet(spec: Spec, state: PreviewState, scheme: ColorScheme = 'light', wildness: Wildness = 'wild', compact = false) {
  const symbols = new Set(['Theme', exportName(spec), ...(spec.extraImports ?? [])]);
  return [
    "import { " + [...symbols].join(', ') + " } from 'wild-ui';",
    "import 'wild-ui/styles.css';",
    '',
    ...(spec.setup ? [spec.setup(state), ''] : []),
    'export default function Example() {',
    '  return (',
    '    <Theme recipe="product" scheme="' + scheme + '" wildness="' + wildness + '"' + (compact ? ' density="compact"' : '') + '>',
    ...spec.code(state).split('\n').map(line => '      ' + line),
    '    </Theme>',
    '  );',
    '}',
  ].join('\n');
}
