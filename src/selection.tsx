'use client';
import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import { classes } from './theme.js';

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type ChoiceProps = Omit<ComponentPropsWithoutRef<'input'>, 'type' | 'children' | 'role'> & { label: string };
export type CheckboxProps = ChoiceProps;
export type SwitchProps = ChoiceProps;
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ label, className, ...props }, ref) {
  return <label className={classes('rw-choice', className)}>
    <input {...props} ref={ref} type="checkbox" className="rw-sr-only rw-check" />
    <span className="rw-check-box" aria-hidden="true"><span>✓</span></span><span>{label}</span>
  </label>;
});
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch({ label, className, onChange, ...props }, ref) {
  const [interacted, setInteracted] = useState(false);
  return <label className={classes('rw-choice rw-switch', className)} data-interacted={interacted || undefined}>
    <input {...props} ref={ref} type="checkbox" role="switch" className="rw-sr-only rw-switch-input"
      onChange={event => { if (!interacted) setInteracted(true); onChange?.(event); }} />
    <span className="rw-switch-track" aria-hidden="true" /><span>{label}</span>
  </label>;
});

export interface SegmentedOption { value: string; label: string; disabled?: boolean }
export interface SegmentedProps extends Omit<ComponentPropsWithoutRef<'fieldset'>, 'onChange' | 'children'> {
  label: string;
  options: readonly SegmentedOption[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export function Segmented({ label, options, name, value, defaultValue, onValueChange, className, ...props }: SegmentedProps) {
  const groupName = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const [interacted, setInteracted] = useState(false);
  const [internal, setInternal] = useState(defaultValue);
  const [burstKey, setBurstKey] = useState(0);
  const [sliderStyle, setSliderStyle] = useState<CSSProperties>();
  const active = value === undefined ? internal : value;

  useIsoLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const checked = track.querySelector<HTMLInputElement>('.rw-segment-input:checked')?.closest('.rw-segment');
      if (!checked) { setSliderStyle(undefined); return; }
      const tr = track.getBoundingClientRect();
      const sr = checked.getBoundingClientRect();
      if (!sr.width || !sr.height) { setSliderStyle(undefined); return; }
      const next: CSSProperties = {
        transform: `translate3d(${Math.round((sr.left - tr.left - track.clientLeft) * 100) / 100}px,${Math.round((sr.top - tr.top - track.clientTop) * 100) / 100}px,0)`,
        width: `${Math.round(sr.width * 100) / 100}px`,
        height: `${Math.round(sr.height * 100) / 100}px`,
      };
      setSliderStyle(prev => prev && prev.transform === next.transform && prev.width === next.width && prev.height === next.height ? prev : next);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => ro.disconnect();
  }, [active, options]);

  return <fieldset {...props} className={classes('rw-segmented', className)} data-interacted={interacted || undefined}>
    <legend className="rw-sr-only">{label}</legend>
    <div ref={trackRef} className="rw-segmented-track">
      <span className="rw-segmented-slider" aria-hidden="true" style={sliderStyle}>
        <svg className="rw-segmented-drips" viewBox="0 0 36 12" aria-hidden="true">
          <path d="M5 0h4v6a2 2 0 0 1-4 0zM16 0h5v9a2.5 2.5 0 0 1-5 0zM27 0h4v4.5a2 2 0 0 1-4 0z" />
        </svg>
        {burstKey > 0 && <svg key={burstKey} className="rw-segmented-sparks" viewBox="0 0 48 24" aria-hidden="true">
          <path d="M8 12 2 8m38 4 6-4M15 6l-4-5m22 5 4-5M24 5V0" />
        </svg>}
      </span>
      {options.map(option => <label key={option.value} className="rw-segment">
        <input type="radio" name={name ?? groupName} value={option.value}
          disabled={option.disabled} className="rw-sr-only rw-segment-input"
          checked={value === undefined ? undefined : option.value === value}
          defaultChecked={value === undefined ? option.value === defaultValue : undefined}
          onChange={event => {
            if (!event.currentTarget.checked) return;
            if (!interacted) setInteracted(true);
            if (value === undefined) setInternal(option.value);
            setBurstKey(k => k + 1);
            onValueChange?.(option.value);
          }} />
        <span>{option.label}</span>
      </label>)}
    </div>
  </fieldset>;
}
