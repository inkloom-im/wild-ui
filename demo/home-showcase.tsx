import type { ColorScheme, Wildness } from '../src';
import { ExamplePanel } from './docs-code';
import { standaloneSource } from './live-reference-source';
import { Sample as Keys } from './home-example-keys';
import keys from './home-example-keys.tsx?raw';
import { Sample as Poster } from './home-example-poster';
import poster from './home-example-poster.tsx?raw';
import { Sample as Plot } from './home-example-plot';
import plot from './home-example-plot.tsx?raw';
import './home-showcase.css';

const samples = [
  { title: '手感试按', Preview: Keys, source: keys },
  { title: '活字海报', Preview: Poster, source: poster },
  { title: '阅读趋势', Preview: Plot, source: plot },
];

// The demos inherit the docs theme. A pasted example needs its own boundary.
export function standalone(source: string, scheme: ColorScheme = 'light', wildness: Wildness = 'wild') {
  return standaloneSource(source, 'Sample', scheme, wildness);
}

export function HomeShowcase({ scheme = 'light', wildness = 'wild' }: {
  scheme?: ColorScheme; wildness?: Wildness;
} = {}) {
  return <section className="home-showcase" aria-label="交互示例">
    <div className="home-showcase-grid">
      {samples.map(({ title, Preview, source }) =>
        <ExamplePanel key={title} title={title} code={standalone(source, scheme, wildness)}>
          <Preview />
        </ExamplePanel>
      )}
    </div>
  </section>;
}
