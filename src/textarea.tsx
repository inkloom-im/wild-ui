'use client';
import { forwardRef, useCallback, useEffect, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { classes } from './theme.js';

export type TextareaProps = ComponentPropsWithoutRef<'textarea'> & {
  invalid?: boolean;
  autoSize?: boolean;
  minRows?: number;
  maxRows?: number;
  resize?: 'none' | 'vertical' | 'horizontal' | 'both';
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({
  invalid, autoSize = false, minRows, maxRows, rows, resize, style, className,
  'aria-invalid': ariaInvalid, value, defaultValue, onChange, ...props
}, ref) {
  const [node, setNode] = useState<HTMLTextAreaElement | null>(null);
  const setRef = useCallback((element: HTMLTextAreaElement | null) => {
    setNode(element);
    if (typeof ref === 'function') ref(element);
    else if (ref) ref.current = element;
  }, [ref]);
  const minimum = Math.max(1, minRows ?? rows ?? 3);
  const measure = useCallback(() => {
    if (!node || !autoSize) return;
    const css = getComputedStyle(node);
    const number = (property: string) => parseFloat(css.getPropertyValue(property)) || 0;
    const line = number('line-height') || number('font-size') * 1.5;
    const padding = number('padding-top') + number('padding-bottom');
    const border = number('border-top-width') + number('border-bottom-width');
    const extra = css.boxSizing === 'border-box' ? padding + border : 0;
    node.style.height = 'auto';
    const natural = node.scrollHeight - padding + extra;
    const ceiling = maxRows == null ? Infinity : Math.max(minimum, maxRows) * line + extra;
    const height = Math.min(ceiling, Math.max(natural, minimum * line + extra));
    node.style.height = Math.ceil(height) + 'px';
    node.style.overflowY = natural > ceiling + 1 ? 'auto' : 'hidden';
  }, [node, autoSize, minimum, maxRows]);
  useEffect(measure, [measure, value, defaultValue]);
  useEffect(() => {
    if (!node || !autoSize) return;
    let width = -1;
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(entries => {
      const next = entries[0]?.contentRect.width ?? 0;
      if (next !== width) { width = next; measure(); }
    }) : undefined;
    observer?.observe(node);
    const form = node.form;
    const reset = () => requestAnimationFrame(measure);
    form?.addEventListener('reset', reset);
    return () => { observer?.disconnect(); form?.removeEventListener('reset', reset); };
  }, [node, autoSize, measure]);
  return <textarea {...props} ref={setRef} value={value} defaultValue={defaultValue} rows={autoSize ? minimum : rows ?? minRows}
    aria-invalid={invalid ?? ariaInvalid} className={classes('rw-input rw-textarea', className)} data-autosize={autoSize || undefined}
    style={{ ...style, resize: resize ?? (autoSize ? 'none' : style?.resize) }}
    onChange={event => { onChange?.(event); if (!(event.nativeEvent as InputEvent).isComposing) measure(); }}
    onCompositionEnd={event => { props.onCompositionEnd?.(event); measure(); }} />;
});

export function TextareaCount({ value, maxLength, format, ...props }: ComponentPropsWithoutRef<'span'> & {
  value: string; maxLength?: number; format?: (count: number, maximum?: number) => ReactNode;
}) {
  return <span {...props}>{format?.(value.length, maxLength) ?? (maxLength == null ? value.length : value.length + '/' + maxLength)}</span>;
}
