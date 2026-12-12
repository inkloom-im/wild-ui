import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Form, FormField, FormSection, type FormProps } from '../src';

afterEach(cleanup);

function Example(props: FormProps) {
  return <Form aria-label="Service" {...props} actions={({ submitting }) =>
    <button type="submit">{submitting ? 'Saving' : 'Save'}</button>}>
    <FormSection title="Settings">
      <FormField name="service" label="Service name" required hint="Public name">
        {control => <input {...control} />}
      </FormField>
      <Form.Field name="id" label="ID" readOnly>
        {control => <input {...control} defaultValue="atlas" />}
      </Form.Field>
    </FormSection>
  </Form>;
}

it('associates field errors, validates on blur and focuses the first invalid control', async () => {
  const save = vi.fn();
  const user = userEvent.setup();
  render(<Example onSubmit={save} validate={data => data.get('service') === 'test' ? { service: 'Taken' } : {}} />);
  const field = screen.getByRole('textbox', { name: 'Service name' });
  await user.type(field, '   ');
  await user.tab();
  expect(screen.getByRole('alert').textContent).toBe('Required');
  expect(field.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').parentElement!.id);
  await user.clear(field);
  await user.type(field, 'test');
  await user.click(screen.getByRole('button'));
  expect(screen.getByRole('alert').textContent).toBe('Taken');
  expect(document.activeElement).toBe(field);
  expect(save).not.toHaveBeenCalled();
  await user.type(field, '2');
  expect(field.hasAttribute('aria-invalid')).toBe(false);
  await user.click(screen.getByRole('button'));
  expect(save).toHaveBeenCalledOnce();
  expect(Object.fromEntries(save.mock.calls[0][0])).toEqual({ service: 'test2', id: 'atlas' });
});

it('protects composition and in-flight submission, then retains the draft on failure', async () => {
  let reject!: (error: Error) => void;
  const save = vi.fn(() => new Promise<void>((_, fail) => { reject = fail; }));
  const change = vi.fn();
  render(<Example onSubmit={save} onSubmittingChange={change} />);
  const form = screen.getByRole('form');
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Service name' });
  fireEvent.compositionStart(input);
  fireEvent.change(input, { target: { value: '中文' } });
  fireEvent.submit(form);
  expect(save).not.toHaveBeenCalled();
  fireEvent.compositionEnd(input);
  fireEvent.submit(form);
  fireEvent.submit(form);
  expect(save).toHaveBeenCalledOnce();
  expect(input.matches(':disabled')).toBe(true);
  expect(form.getAttribute('aria-busy')).toBe('true');
  await act(async () => reject(new Error('Offline')));
  expect(screen.getByRole('alert').textContent).toBe('Offline');
  expect(input.value).toBe('中文');
  expect(input.matches(':disabled')).toBe(false);
  expect(change.mock.calls).toEqual([[true], [false]]);
});

it('accepts field errors returned by asynchronous submission', async () => {
  render(<Example onSubmit={async () => ({ service: 'Already exists' })} />);
  const input = screen.getByRole('textbox', { name: 'Service name' });
  await userEvent.type(input, 'Test');
  await userEvent.click(screen.getByRole('button'));
  expect((await screen.findByRole('alert')).textContent).toBe('Already exists');
  expect(document.activeElement).toBe(input);
});
