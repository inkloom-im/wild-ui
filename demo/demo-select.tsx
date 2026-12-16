import { lazy, Suspense } from 'react';
import type { ThemedSelectProps } from '../src';
const Select = lazy(() => import('../src/themed-select').then(module => ({ default: module.ThemedSelect })));
export function DemoSelect(props: ThemedSelectProps) {
  return <Suspense fallback={<div className={['rw-field', props.className].filter(Boolean).join(' ')} aria-busy="true"><span className="rw-label">{props.label}</span><span className="rw-input" /></div>}>
    <Select {...props} />
  </Suspense>;
}
