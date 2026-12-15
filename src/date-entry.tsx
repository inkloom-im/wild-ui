'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from './button.js';
import { Calendar } from './calendar.js';
import { validDay } from './date-range.js';
import { Input, type InputProps } from './input.js';
import { useLocale } from './locale.js';
import { Popover } from './popover.js';

type DateEntryProps = Omit<InputProps, 'type' | 'value' | 'onChange' | 'defaultValue'> & {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
};

/** Editable ISO date with a Wild calendar. The visible input still owns form validation. */
function DateEntry({ label, value, onValueChange, disabled, readOnly, ...props }: DateEntryProps) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const en = useLocale() === 'en-US';
  const invalid = en ? 'Enter a valid date (YYYY-MM-DD).' : '请输入有效日期（YYYY-MM-DD）。';
  const day = validDay(value) ? value : null;
  useEffect(() => { input.current?.setCustomValidity(value && !day ? invalid : ''); }, [value, day, invalid]);
  function pick(next: string) {
    const field = input.current;
    if (field && field.value !== next) {
      // Route calendar picks through the same native input event as typed dates.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, next);
      field.setCustomValidity('');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    setOpen(false);
  }
  const title = en ? 'Calendar: ' + label : '日历：' + label;
  return <div className="rw-date-entry" onKeyDown={event => {
    if ((event.key === 'Enter' && event.target !== input.current) || (event.key === 'Escape' && open)) event.stopPropagation();
  }}>
    <Input aria-label={props.id ? undefined : label} {...props} ref={input} value={value} disabled={disabled} readOnly={readOnly} maxLength={10}
      autoComplete="off" placeholder="YYYY-MM-DD" onChange={event => {
        const next = event.currentTarget.value;
        event.currentTarget.setCustomValidity(next && !validDay(next) ? invalid : '');
        onValueChange(next);
      }} />
    <Popover.Root open={open && !disabled && !readOnly} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={title} disabled={disabled || readOnly} render={<Button size="icon-sm" variant="outline" />}>
        <span aria-hidden="true">▦</span>
      </Popover.Trigger>
      <Popover.Content className="rw-date-picker-panel" finalFocus={input}>
        <Popover.Title>{title}</Popover.Title>
        <Calendar value={day} onValueChange={pick} />
        {value && <Button variant="quiet" size="sm" onClick={() => pick('')}>{en ? 'Clear date' : '清除日期'}</Button>}
      </Popover.Content>
    </Popover.Root>
  </div>;
}


// Schema-driven fields use the same string contract for dates, text and number inputs.
export function DateAwareInput({ type, label, value, onValueChange, ...props }: DateEntryProps & Pick<InputProps, 'type'>) {
  if (type === 'date') return <DateEntry label={label} value={value} onValueChange={onValueChange} {...props}/>;
  return <Input aria-label={props.id ? undefined : label} {...props} type={type} value={value}
    onChange={event => onValueChange(event.currentTarget.value)} />;
}
