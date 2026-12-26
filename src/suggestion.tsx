'use client';
import { Button } from './button.js';
import { classes } from './theme.js';

export interface SuggestionItem {
  id: string;
  label: string;
  prompt: string;
  description?: string;
  disabled?: boolean;
}

export interface SuggestionProps {
  label: string;
  items: readonly SuggestionItem[];
  onSelect: (item: SuggestionItem) => void;
  disabled?: boolean;
  className?: string;
}

export function Suggestion({label, items, onSelect, disabled, className}: SuggestionProps) {
  if (!items.length) return null;
  return <ul aria-label={label} className={classes('rw-suggestions', className)}>
    {items.map(item => <li key={item.id}>
      <Button variant="secondary" disabled={disabled || item.disabled} onClick={()=>onSelect(item)}>
        <span><strong>{item.label}</strong>{item.description && <small>{item.description}</small>}</span>
        <span aria-hidden="true" className="rw-suggestion-mark">↗</span>
      </Button>
    </li>)}
  </ul>;
}
