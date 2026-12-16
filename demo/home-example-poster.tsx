import { useState } from 'react';
import { Slider, Switch } from '../src';

export function Sample() {
  const [rays, setRays] = useState(12);
  const [reverse, setReverse] = useState(false);
  const ink = 'var(--rw-ink)';
  const paper = 'var(--rw-paper)';

  return <div style={{ display: 'grid', gap: 'var(--site-space-4, 1rem)', minWidth: 0 }}>
    <svg viewBox="0 0 320 150" width="100%" role="img"
      aria-label={'Wild 海报，' + rays + ' 道星芒，' + (reverse ? '反色' : '标准配色')}
      style={{ borderRadius: 'var(--rw-radius)', background: reverse ? ink : paper, boxShadow: 'inset 0 0 0 1px var(--rw-outline)' }}
      fill={reverse ? paper : ink}>
      <text x="10" y="124" textLength="194" lengthAdjust="spacingAndGlyphs"
        fontFamily="var(--rw-serif)" fontSize="122" fontStyle="italic" fontWeight="900">Wild</text>
      <g transform="translate(262 58)" fill="var(--rw-action-face)">
        {Array.from({ length: rays }, (_, i) =>
          <rect key={i} x="-4" y="-43" width="8" height="44" transform={'rotate(' + 360 * i / rays + ')'} />
        )}
      </g>
    </svg>
    <div style={{
      display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'end',
      gap: 'var(--site-space-4, 1rem)',
    }}>
      <Slider label={'星芒数量 · ' + rays} min={4} max={24} value={rays}
        style={{ minHeight: 'var(--site-hit, 2.75rem)' }} onChange={event => setRays(event.currentTarget.valueAsNumber)} />
      <Switch label="反色" checked={reverse} style={{ minHeight: 'var(--site-hit, 2.75rem)' }}
        onChange={event => setReverse(event.currentTarget.checked)} />
    </div>
  </div>;
}
