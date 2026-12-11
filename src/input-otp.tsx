'use client';
import {useId,useState,type ComponentPropsWithoutRef} from 'react';
import {classes} from './theme.js';

export interface InputOTPProps extends Omit<ComponentPropsWithoutRef<'input'>,'size'|'type'|'children'|'value'|'defaultValue'|'onChange'|'maxLength'|'minLength'|'pattern'|'inputMode'> {
  label: string;
  value?: string;
  defaultValue?: string;
  length?: number;
  onValueChange?: (value:string)=>void;
}
const digits=(value:string,length:number)=>value.normalize('NFKC').replace(/[^0-9]/g,'').slice(0,length);
export function InputOTP({label,value,defaultValue='',length=6,onValueChange,id,className,autoComplete='one-time-code',onPaste,onSelect,onFocus,...props}:InputOTPProps){
  const fallback=useId();
  const inputId=id??fallback;
  const size=Number.isFinite(length)?Math.max(1,Math.min(12,Math.floor(length))):6;
  const [internal,setInternal]=useState(()=>digits(defaultValue,size));
  const code=digits(value??internal,size);
  const [selection,setSelection]=useState<[number,number]>([0,0]);
  function track(input:HTMLInputElement){setSelection([input.selectionStart??code.length,input.selectionEnd??code.length]);}
  function update(next:string){
    if(value===undefined) setInternal(next);
    if(next!==code) onValueChange?.(next);
  }
  return <div className={classes('rw-otp',className)} data-invalid={props['aria-invalid']==='true'||props['aria-invalid']===true||undefined}>
    <label className="rw-label" htmlFor={inputId}>{label}</label>
    <div className="rw-otp-field" dir="ltr">
      <div className="rw-otp-slots" aria-hidden="true">
        {Array.from({length:size},(_,i)=><span key={i} data-filled={Boolean(code[i])||undefined}
          data-active={selection[0]===selection[1]&&i===Math.min(selection[0],size-1)||undefined}
          data-selected={i>=selection[0]&&i<selection[1]||undefined}>{code[i]??'·'}</span>)}
      </div>
      <input {...props} id={inputId} className="rw-otp-input" type="text" inputMode="numeric" autoComplete={autoComplete}
        pattern={'[0-9]{'+size+'}'} value={code} spellCheck={false}
        onFocus={event=>{onFocus?.(event);track(event.currentTarget);}}
        onSelect={event=>{onSelect?.(event);track(event.currentTarget);}}
        onChange={event=>{update(digits(event.currentTarget.value,size));track(event.currentTarget);}}
        onPaste={event=>{
          onPaste?.(event);
          if(event.defaultPrevented||props.readOnly) return;
          event.preventDefault();
          const input=event.currentTarget;
          const content=digits(event.clipboardData.getData('text'),size);
          if(!content) return;
          if(content.length===size){update(content);setSelection([size,size]);return;}
          const start=input.selectionStart??code.length,end=input.selectionEnd??start;
          const next=digits(code.slice(0,start)+content+code.slice(end),size);
          update(next);
          const caret=Math.min(start+content.length,next.length);
          setSelection([caret,caret]);
          requestAnimationFrame(()=>{if(input.isConnected&&input.ownerDocument.activeElement===input&&input.value===next) input.setSelectionRange(caret,caret);});
        }}/>
    </div>
  </div>;
}
