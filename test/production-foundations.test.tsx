// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Alert, AlertDescription, Button, Card, CardContent, CardTitle, DataTable, Dialog, Input, SelectRoot,
  Tabs, TabsContent, TabsList, TabsTrigger, Textarea, TextareaCount, Theme, Toast } from '../src/index.js';

afterEach(cleanup);
describe('production foundations', () => {
  it('keeps aria-disabled keys focusable and suppresses activation until re-enabled', () => {
    const action = vi.fn();
    const view = (blocked: boolean) => <>
      <Button aria-pressed aria-disabled={blocked} variant="quiet" onClick={action}>Filter</Button>
      <Button asChild aria-disabled={blocked ? 'true' : 'false'}><a href="#details" onClick={action}>Details</a></Button>
    </>;
    const {rerender} = render(view(true));
    const key = screen.getByRole('button');
    key.focus();
    expect(document.activeElement).toBe(key);
    expect(fireEvent.click(key)).toBe(false);
    expect(fireEvent.click(screen.getByRole('link'))).toBe(false);
    expect(action).not.toHaveBeenCalled();
    rerender(view(false));
    fireEvent.click(key);
    expect(action).toHaveBeenCalledTimes(1);
  });
  it('forwards refs to unwrapped controls and preserves native form values and limits', () => {
    const input = createRef<HTMLInputElement>();
    const textarea = createRef<HTMLTextAreaElement>();
    const { container } = render(<form><Input ref={input} type="number" name="budget" defaultValue="2" invalid />
      <Textarea ref={textarea} name="prompt" defaultValue="你好" maxLength={20} rows={2} />
      <TextareaCount value="你好" maxLength={20} format={(count, max) => count + ' of ' + max} /></form>);
    const form = container.querySelector('form')!;
    expect(input.current?.parentElement).toBe(form);
    expect(textarea.current?.parentElement).toBe(form);
    expect(input.current?.getAttribute('aria-invalid')).toBe('true');
    expect(Object.fromEntries(new FormData(form))).toEqual({ budget: '2', prompt: '你好' });
    expect(screen.getByText('2 of 20')).toBeTruthy();
  });

  it('keeps a link as one node and guards click when loading', () => {
    const action = vi.fn();
    render(<Button asChild loading><a href="/tools" onClick={action}>Tools</a></Button>);
    const link = screen.getByRole('link', { name: 'Tools' });
    expect(link.closest('button')).toBeNull();
    expect(link.getAttribute('aria-busy')).toBe('true');
    expect(fireEvent.click(link)).toBe(false);
    expect(action).not.toHaveBeenCalled();
  });

  it('uses caller-provided alert copy without requiring a title', () => {
    const dismiss = vi.fn();
    render(<Alert announcement="polite" closeLabel="关闭" onDismiss={dismiss}><AlertDescription>保存草稿</AlertDescription></Alert>);
    expect(screen.getByRole('status').textContent).toBe('保存草稿');
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    expect(dismiss).toHaveBeenCalledOnce();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('provides stable SSR markup for composable page primitives', () => {
    const html = renderToString(<Theme><Toast.GlobalProvider>
      <Card><CardTitle as="h2">Inventory</CardTitle><CardContent>
        <Tabs defaultValue="main"><TabsList aria-label="Tabs"><TabsTrigger value="main">Main</TabsTrigger></TabsList>
          <TabsContent value="main" keepMounted><Input aria-label="Native" /></TabsContent></Tabs>
        <SelectRoot /><Dialog.Root><Dialog.Trigger>Open</Dialog.Trigger></Dialog.Root>
        <DataTable caption="SSR list" responsive="cards" rows={[{ id: 'one' }]} getRowId={row => row.id}
          columns={[{ id: 'id', header: 'ID', cell: row => row.id }]} />
      </CardContent></Card><Toast.Viewport />
    </Toast.GlobalProvider></Theme>);
    expect(html).toContain('<h2 class="rw-card-title">Inventory</h2>');
    expect(html).toContain('data-responsive="scroll"');
    expect(html).toContain('SSR list');
  });
});
