import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MobilePicker } from '../src';

const items = [{ id:'a', label:'Alpha' }, { id:'b', label:'Bravo' }, { id:'c', label:'Charlie' }];
afterEach(cleanup);

it('selects with keys and clicks, and submits the current controlled option only when named', async () => {
  const user = userEvent.setup();
  function Sample(){
    const [value,onChange] = useState('b');
    return <form id="task">
      <MobilePicker columns={[
        {label:'Mode',name:'mode',items,value,onChange},
        {label:'Preview',items,value:'a',onChange:()=>{}},
      ]}/>
    </form>;
  }
  const { container } = render(<Sample/>);
  const form = container.querySelector('form')!;
  const picker = screen.getByRole('listbox', {name:'Mode'});
  const selected = () => document.getElementById(picker.getAttribute('aria-activedescendant')!)?.textContent;
  expect(fromForm()).toEqual([['mode','b']]);
  expect(selected()).toBe('Bravo');
  expect(container.querySelector('select')).toBeNull();
  picker.focus();
  await user.keyboard('{ArrowDown}');
  expect(selected()).toBe('Charlie');
  expect(document.activeElement).toBe(picker);
  await user.keyboard('{Home}');
  expect(fromForm()).toEqual([['mode','a']]);
  await user.click(within(picker).getByRole('option',{name:'Bravo'}));
  expect(fromForm()).toEqual([['mode','b']]);
  function fromForm(){return [...new FormData(form).entries()];}
});

it('keeps the prop authoritative, bounds navigation, and handles empty columns', async () => {
  const user = userEvent.setup(), onChange = vi.fn();
  const { rerender } = render(<MobilePicker columns={[{label:'Mode',items,value:'c',onChange}]}/>);
  const picker=screen.getByRole('listbox',{name:'Mode'});
  picker.focus();
  await user.keyboard('{ArrowDown}');
  expect(onChange).not.toHaveBeenCalled();
  await user.keyboard('{Home}');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('a');
  expect(screen.getByRole('option',{name:'Charlie',selected:true})).toBeTruthy();
  rerender(<MobilePicker columns={[{label:'Mode',items:[],value:'a',onChange}]}/>);
  expect(picker.getAttribute('aria-disabled')).toBe('true');
  expect(picker.getAttribute('aria-activedescendant')).toBeNull();
});
