'use client';
import { useEffect, useState } from 'react';
import { SchemaForm, parseFields, type SchemaField, type SchemaValues } from '../schema-form.js';
import { Button } from '../button.js';
import { useLocale } from '../locale.js';
import type { FormErrors } from '../form.js';

export interface ProValues { fields: SchemaValues; items: string[] }
export interface SchemaFormProProps {
  fields: readonly SchemaField[];
  initial?: ProValues;
  listLabel: string;
  draftKey?: string;
  validate?: (values: ProValues) => Promise<FormErrors>;
  onSubmit: (values: ProValues) => void | Promise<void>;
}

export function SchemaFormPro({ fields, listLabel, draftKey, initial = { fields: {}, items: [] },
  validate, onSubmit }: SchemaFormProProps) {
  const en = useLocale() === 'en-US';
  const [notice, setNotice] = useState('');
  const [revision, reset] = useState(0);
  const [pending, lock] = useState(false);
  const schema = parseFields(fields);
  const [values, set] = useState(initial);
  useEffect(() => {
    let next = initial;
    if (draftKey) try {
      const saved: ProValues = JSON.parse(localStorage.getItem(draftKey) || 'null');
      if (Array.isArray(saved?.items) && saved.items.every(x => typeof x === 'string')
        && saved.fields && typeof saved.fields === 'object' && !Array.isArray(saved.fields)
        && Object.entries(saved.fields).every(([name,v]) => {
          const field = schema.find(f => f.name === name);
          return field && (field.type === 'checkbox' ? typeof v === 'boolean' :
            typeof v === 'string' || (field.type === 'number' && Number.isFinite(v)));
        })) next = saved;
    } catch { /* Draft may not be readable. */ }
    set(next);
    reset(r => r+1);
    setNotice('');
  }, [draftKey]);
  function change(next: ProValues) {
    set(next);
    setNotice('');
    if (draftKey) try {
      localStorage.setItem(draftKey, JSON.stringify(next));
      setNotice(en ? 'Draft saved' : '已保存草稿');
    } catch { setNotice(en ? 'Draft storage unavailable' : '无法保存草稿'); }
  }
  return <div className="rw-pro-stack">
    <fieldset disabled={pending} className="rw-pro-stack">
      <legend>{listLabel}</legend>
      {values.items.map((value,i) => <div key={i} className="rw-pro-row">
        <input className="rw-input" aria-label={listLabel + ' ' + (i+1)} value={value}
          onChange={e => change({ ...values, items: values.items.map((item,j) => j === i ? e.target.value : item) })}/>
        <Button size="sm" variant="quiet" onClick={() => change({ ...values, items: values.items.filter((_,j) => j !== i) })}>
          {en ? 'Remove' : '移除'} {i+1}</Button>
      </div>)}
      <Button size="sm" variant="secondary" onClick={() => change({ ...values, items: [...values.items,''] })}>
        {en ? 'Add ' : '添加'}{listLabel}</Button>
    </fieldset>
    <SchemaForm key={revision} fields={schema} initialValues={values.fields} onSubmittingChange={lock}
      onValuesChange={next => change({ ...values, fields: next })}
      onSubmit={async data => {
        const output = { fields: data, items: values.items.map(item => item.trim()).filter(Boolean) };
        const errors = await validate?.(output);
        if (errors && Object.values(errors).some(Boolean)) return errors;
        await onSubmit(output);
        if (draftKey) try { localStorage.removeItem(draftKey); }
        catch { setNotice(en ? 'Saved, draft not cleared' : '已提交，草稿未清除'); return; }
        set(initial);
        reset(r => r+1);
        setNotice(en ? 'Submitted' : '提交成功');
      }}/>
    <small role="status">{notice}</small>
  </div>;
}
