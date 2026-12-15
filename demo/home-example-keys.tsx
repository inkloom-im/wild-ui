import { useState } from 'react';
import { Button, TextField } from '../src';

export function Sample() {
  const [text, setText] = useState('');
  const [presses, setPresses] = useState(0);

  return <div style={{ display: 'grid', gap: 'var(--site-space-4, 1rem)', minWidth: 0 }}>
    <TextField label="编辑输入槽" placeholder="点按下方字母或直接输入"
      style={{ minHeight: 'var(--site-hit, 2.75rem)' }}
      value={text} onChange={event => setText(event.currentTarget.value)} />
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      gap: 'var(--site-space-4, 1rem) var(--site-space-2, .5rem)',
    }}>
      {['W', 'I', 'L', 'D'].map(key =>
        <Button key={key} variant="secondary" style={{
          paddingInline: 0, minHeight: 'var(--site-hit, 2.75rem)',
          font: '750 1.125rem/1.25 var(--rw-mono)',
        }} onClick={() => setText(value => value + key)}>{key}</Button>
      )}
      <Button variant="secondary" style={{ paddingInline: 0, minHeight: 'var(--site-hit, 2.75rem)' }}
        onClick={() => { setText(''); setPresses(0); }}>清空</Button>
      <Button style={{ gridColumn: 'span 3', minHeight: 'var(--site-hit, 2.75rem)' }}
        onClick={() => setPresses(value => value + 1)}>
        试按键帽 <span aria-hidden="true">↵</span>
      </Button>
    </div>
    <output style={{ color: 'var(--rw-muted)', fontSize: 'var(--site-text-sm, .875rem)' }}>
      {presses ? '已试按 ' + presses + ' 次' : '按下，再松手，感受回弹。'}
    </output>
  </div>;
}
