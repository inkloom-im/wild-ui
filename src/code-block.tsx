import { useEffect, useRef, useState } from 'react';
import { Button } from './button.js';

export interface CodeBlockProps {
  code: string;
  label: string;
  language?: string;
  copyLabel?: string;
  copiedLabel?: string;
  copyErrorLabel?: string;
}
export function CodeBlock({code,label,language,copyLabel='复制代码',copiedLabel='已复制',copyErrorLabel='复制失败，可手动选择代码。'}:CodeBlockProps){
  const [status,setStatus]=useState('');
  const request=useRef(0);
  useEffect(()=>{ setStatus(''); return ()=>{request.current++;}; },[code]);
  async function copy(){
    const id=++request.current;
    setStatus('');
    try {
      await navigator.clipboard.writeText(code);
      if(id===request.current) setStatus(copiedLabel);
    } catch {
      if(id===request.current) setStatus(copyErrorLabel);
    }
  }
  return <figure className="rw-code-block">
    <figcaption><strong>{label}</strong>{language&&<span>{language}</span>}
      <Button variant="secondary" size="sm" onClick={copy}>{copyLabel}</Button>
    </figcaption>
    <pre tabIndex={0} aria-label={label}><code>{code}</code></pre>
    <div role="status">{status}</div>
  </figure>;
}
