import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Questionnaire } from '../src';

afterEach(cleanup);
it('returns to a newly visible required question before recording answers', async () => {
  const save=vi.fn();
  const user=userEvent.setup();
  render(<Questionnaire label="Export requirements" onSubmit={save} questions={[
    {id:'caption-language',label:'Caption language',required:true,when:a=>a.captions==='yes',options:[{value:'zh',label:'Chinese'}]},
    {id:'captions',label:'Captions',required:true,options:[{value:'yes',label:'Include captions'}]},
    {id:'deadline',label:'Deadline',required:true,options:[{value:'today',label:'Today'}]},
  ]}/>);
  await user.click(screen.getByRole('radio',{name:'Include captions'}));
  expect(screen.getByRole('radio',{name:'Include captions'})).toBeTruthy();
  await user.click(screen.getByRole('button',{name:'下一题'}));
  await user.click(screen.getByRole('radio',{name:'Today'}));
  await user.click(screen.getByRole('button',{name:'提交问卷'}));
  expect(save).not.toHaveBeenCalled();
  expect(screen.getByRole('radio',{name:'Chinese'})).toBeTruthy();
  expect(screen.getByRole('alert').textContent).toBe('请先回答这一题。');
  await user.click(screen.getByRole('radio',{name:'Chinese'}));
  await user.click(screen.getByRole('button',{name:'下一题'}));
  await user.click(screen.getByRole('button',{name:'下一题'}));
  await user.click(screen.getByRole('button',{name:'提交问卷'}));
  expect(save).toHaveBeenCalledExactlyOnceWith({'caption-language':'zh',captions:'yes',deadline:'today'});
});
