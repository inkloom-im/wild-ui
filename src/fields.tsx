'use client';
import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react';
import { classes } from './theme.js';

type FieldHelp = { label: string; description?: string; error?: string };
export type TextFieldProps = FieldHelp & Omit<ComponentPropsWithoutRef<'input'>, 'size' | 'children'>;
export type TextAreaProps = FieldHelp & ComponentPropsWithoutRef<'textarea'>;

function describedBy(id: string, description?: string, error?: string, extra?: string) {
  return [extra, description && id + '-help', error && id + '-error'].filter(Boolean).join(' ') || undefined;
}

function Field({ id, label, description, error, children }: FieldHelp & { id: string; children: ReactNode }) {
  return <div className="rw-field">
    <label className="rw-label" htmlFor={id}>{label}</label>
    {children}
    {description && <span className="rw-help" id={id + '-help'}>{description}</span>}
    {error && <span className="rw-error" id={id + '-error'}>{error}</span>}
  </div>;
}

/** @deprecated Use Field + Input instead. Scheduled for removal in 3.0. */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField({
  label, description, error, id: providedId, className, 'aria-describedby': extra, 'aria-invalid': invalid, ...props
}, ref) {
  const fallbackId = useId();
  const id = providedId ?? fallbackId;
  return <Field {...{ id, label, description, error }}>
    <input {...props} ref={ref} id={id} className={classes('rw-input', className)}
      aria-invalid={error ? true : invalid} aria-describedby={describedBy(id, description, error, extra)} />
  </Field>;
});

/** @deprecated Use Field + Textarea instead (avoids TextArea vs Textarea casing collision). Scheduled for removal in 3.0. */
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea({
  label, description, error, id: providedId, className, 'aria-describedby': extra, 'aria-invalid': invalid, rows = 4, ...props
}, ref) {
  const fallbackId = useId();
  const id = providedId ?? fallbackId;
  return <Field {...{ id, label, description, error }}>
    <textarea {...props} ref={ref} id={id} rows={rows} className={classes('rw-input rw-textarea', className)}
      aria-invalid={error ? true : invalid} aria-describedby={describedBy(id, description, error, extra)} />
  </Field>;
});

export type SelectProps = FieldHelp & Omit<ComponentPropsWithoutRef<'select'>, 'size' | 'multiple'>;

/** @deprecated Use ThemedSelect (or NativeSelect for native select options). Scheduled for removal in 3.0. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({
  label, description, error, id: providedId, className, children,
  'aria-describedby': extra, 'aria-invalid': invalid, ...props
}, ref) {
  const fallbackId = useId();
  const id = providedId ?? fallbackId;
  return <Field {...{ id, label, description, error }}>
    <div className="rw-select-shell">
      <select {...props} ref={ref} id={id} className={classes('rw-input rw-select', className)}
        aria-invalid={error ? true : invalid} aria-describedby={describedBy(id, description, error, extra)}>
        {children}
      </select>
      <span className="rw-select-arrow" aria-hidden="true"><span className="rw-combobox-chevron"/></span>
    </div>
  </Field>;
});

export type SliderProps = Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'children' | 'size'> & {
  label: string;
  description?: string;
};

function toNumber(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export const Slider = forwardRef<HTMLInputElement, SliderProps>(function Slider(
  {
    label,
    description,
    id: providedId,
    className,
    'aria-describedby': extra,
    onChange,
    onPointerDown,
    onPointerUp,
    onPointerCancel,
    onBlur,
    onKeyDown,
    ...props
  },
  ref,
) {
  const fallbackId = useId();
  const id = providedId ?? fallbackId;
  const min = props.min === undefined ? 0 : toNumber(props.min, 0);
  const max = props.max === undefined ? 100 : toNumber(props.max, 100);
  const mid = max < min ? min : (min + max) / 2;
  const [innerValue, setInnerValue] = useState(() =>
    props.defaultValue !== undefined ? toNumber(props.defaultValue, mid) : mid,
  );
  const current = props.value !== undefined ? toNumber(props.value, innerValue) : innerValue;
  const pct = max > min ? Math.min(100, Math.max(0, ((current - min) / (max - min)) * 100)) : 0;

  const [dragging, setDragging] = useState(false);
  const [tilt, setTilt] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const draggingRef = useRef(false);
  const prevRef = useRef(current);
  const keyStepRef = useRef(false);
  const tiltTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTilt = () => {
    if (tiltTimerRef.current !== null) {
      clearTimeout(tiltTimerRef.current);
      tiltTimerRef.current = null;
    }
    setTilt(0);
  };
  const endDrag = (burst: boolean) => {
    const wasDragging = draggingRef.current;
    draggingRef.current = false;
    setDragging(false);
    clearTilt();
    if (burst && wasDragging) setBurstKey(k => k + 1);
  };

  useEffect(() => {
    prevRef.current = current;
  }, [current]);
  useEffect(
    () => () => {
      if (tiltTimerRef.current !== null) clearTimeout(tiltTimerRef.current);
    },
    [],
  );

  return (
    <Field {...{ id, label, description }}>
      <div
        className="rw-slider-wrap"
        data-dragging={dragging || undefined}
        data-disabled={props.disabled || undefined}
        style={
          {
            '--rw-slider-pct': `${pct}%`,
            '--rw-slider-r': `${(pct / 100).toFixed(4)}`,
            '--rw-slider-tilt': `${tilt}deg`,
          } as CSSProperties
        }
      >
        <span className="rw-slider-fill" aria-hidden="true" />
        <input
          {...props}
          ref={ref}
          id={id}
          type="range"
          className={classes('rw-slider', className)}
          aria-describedby={describedBy(id, description, undefined, extra)}
          onChange={e => {
            const next = toNumber(e.currentTarget.value, current);
            const delta = next - prevRef.current;
            prevRef.current = next;
            if (props.value === undefined) setInnerValue(next);
            if (delta !== 0) {
              setTilt(delta > 0 ? 7 : -7);
              if (tiltTimerRef.current !== null) clearTimeout(tiltTimerRef.current);
              tiltTimerRef.current = setTimeout(() => {
                tiltTimerRef.current = null;
                setTilt(0);
              }, 140);
            }
            if (keyStepRef.current) {
              keyStepRef.current = false;
              setBurstKey(k => k + 1);
            }
            onChange?.(e);
          }}
          onPointerDown={e => {
            if (!props.disabled) {
              draggingRef.current = true;
              setDragging(true);
            }
            onPointerDown?.(e);
          }}
          onPointerUp={e => {
            endDrag(true);
            onPointerUp?.(e);
          }}
          onPointerCancel={e => {
            endDrag(false);
            onPointerCancel?.(e);
          }}
          onBlur={e => {
            keyStepRef.current = false;
            endDrag(false);
            onBlur?.(e);
          }}
          onKeyDown={e => {
            if (!props.disabled && /^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(e.key)) {
              keyStepRef.current = true;
            }
            onKeyDown?.(e);
          }}
        />
        <span className="rw-slider-bubble" aria-hidden="true">
          {current}
          {burstKey > 0 && <span key={burstKey} className="rw-slider-burst" />}
        </span>
      </div>
    </Field>
  );
});
