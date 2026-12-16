import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { Button, Checkbox, Segmented, Skeleton, Switch, TextArea, TextField, Theme } from '../src';

afterEach(cleanup);
describe('portable primitives', () => {
  it.each(['240ms', '.24s'])('keeps the key return time after CSS bundling (%s)', release => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    try {
      render(<Button>Press</Button>);
      const key = screen.getByRole('button');
      key.style.setProperty('--rw-control-travel', '2px');
      key.style.setProperty('--rw-control-press-time', '55ms');
      key.style.setProperty('--rw-control-return-time', release);
      key.getAnimations = () => [];
      const animate = vi.fn(() => ({} as Animation));
      key.animate = animate;
      key.click();
      expect(animate).toHaveBeenCalledWith(expect.any(Array), 295);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('keeps the second quick touch independent and leaves nested themes alone', () => {
    vi.useFakeTimers();
    try {
      const onDown = vi.fn();
      render(<Theme wildness="wild" onPointerDownCapture={onDown}>
        <Button>Wild</Button><Button disabled>Off</Button><Theme><Button>Standard</Button></Theme>
      </Theme>);
      const touch = (target: Element, type: string, pointerId: number) => fireEvent(target,
        Object.assign(new Event(type, { bubbles: true }), { pointerType: 'touch', isPrimary: true, pointerId }));
      const key = screen.getByText('Wild');
      for (const label of ['Off', 'Standard']) {
        const other = screen.getByText(label);
        touch(other, 'pointerdown', 1);
        expect(other.hasAttribute('data-rw-contact')).toBe(false);
      }
      touch(key, 'pointerdown', 2);
      touch(key, 'pointerup', 2);
      vi.advanceTimersByTime(40);
      touch(key, 'pointerdown', 3);
      touch(key, 'pointerup', 3);
      vi.advanceTimersByTime(25);
      expect(onDown).toHaveBeenCalledTimes(4);
      expect(key.hasAttribute('data-rw-contact')).toBe(true);
      vi.advanceTimersByTime(40);
      expect(key.hasAttribute('data-rw-contact')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
  it('does not submit parent forms unless requested', async () => {
    const submit = vi.fn(e => e.preventDefault());
    render(<form onSubmit={submit}><Button>Open</Button><Button type="submit">Save</Button></form>);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(submit).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(submit).toHaveBeenCalledOnce();
  });
  it('exposes loading while preventing duplicate activation', async () => {
    const click = vi.fn();
    render(<Button loading onClick={click}>Save</Button>);
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Save' });
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    await userEvent.click(button);
    expect(click).not.toHaveBeenCalled();
  });
  it('connects visible field labels, help, and error to native inputs', () => {
    render(<><TextField label="Title" description="Keep it short" error="Required" /><TextArea label="Notes" required /></>);
    const input = screen.getByRole('textbox', { name: 'Title' });
    const ids = input.getAttribute('aria-describedby')!.split(' ');
    expect(ids.map(id => document.getElementById(id)?.textContent)).toEqual(['Keep it short', 'Required']);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Notes' }).required).toBe(true);
  });
  it('supports keyboard activation and native form values for switch and checkbox', async () => {
    const user = userEvent.setup();
    const { container } = render(<form><Switch label="Dark mode" name="mode" value="dark" /><Checkbox label="Keep tags" name="tags" value="yes" /></form>);
    await user.tab(); await user.keyboard(' ');
    expect(screen.getByRole<HTMLInputElement>('switch').checked).toBe(true);
    await user.tab(); await user.keyboard(' ');
    expect(Object.fromEntries(new FormData(container.querySelector('form')!))).toEqual({ mode:'dark', tags:'yes' });
  });
  it('renders controlled and uncontrolled segmented choices', async () => {
    const onChange = vi.fn();
    const options = [{label:'First',value:'a'}, {label:'Second',value:'b'}, {label:'Unavailable',value:'c',disabled:true}];
    const { rerender } = render(<Segmented label="Format" options={options} value="a" onValueChange={onChange}/>);
    expect(screen.getByRole('group', {name:'Format'})).toBeTruthy();
    await userEvent.click(screen.getByRole('radio', {name:'Second'}));
    expect(onChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole<HTMLInputElement>('radio', {name:'First'}).checked).toBe(true);
    rerender(<Segmented key="uncontrolled" label="Format" options={options} defaultValue="b" />);
    expect(screen.getByRole<HTMLInputElement>('radio', {name:'Second'}).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>('radio', {name:'Unavailable'}).disabled).toBe(true);
  });
  it('uses isolated theme attributes and hides decorative skeletons from assistive technology', () => {
    const html = renderToString(<Theme scheme="dark" wildness="wild"><Theme><Skeleton /></Theme></Theme>);
    expect(html).toContain('data-rw-theme="dark" data-rw-wildness="wild"');
    expect(html).toContain('data-rw-theme="light" data-rw-wildness="standard"');
    expect(html).toContain('aria-hidden="true"');
  });
});
