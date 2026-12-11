import { afterEach, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NativeSelect } from '../src';

afterEach(cleanup);
it('restores an empty validatable field when the saved default is now disabled', async () => {
  render(<form aria-label="Export"><NativeSelect name="format" label="Format" defaultValue="pdf" required
    options={[{value:'pdf',label:'PDF',disabled:true},{value:'webp',label:'WebP'}]} /></form>);
  const form=screen.getByRole<HTMLFormElement>('form',{name:'Export'});
  const field=form.elements.namedItem('format') as HTMLSelectElement;
  expect(field.value).toBe('');
  await act(async()=>{form.reset();});
  expect(field.value).toBe('');
  act(()=>{expect(form.checkValidity()).toBe(false);});
  expect(screen.getByRole('combobox').getAttribute('aria-invalid')).toBe('true');
  fireEvent.change(field,{target:{value:'webp'}});
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).get('format')).toBe('webp');
  await act(async()=>{form.reset();});
  expect(field.value).toBe('');
  act(()=>{expect(form.checkValidity()).toBe(false);});
});
