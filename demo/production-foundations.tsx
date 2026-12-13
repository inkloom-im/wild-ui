import { useRef, useState } from 'react';
import { Alert, AlertDescription, Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
  DataTable, Dialog, Field, IconButton, Input, NumberInput, SelectContent, SelectGroup, SelectItem,
  SelectItemText, SelectLabel, SelectRoot, SelectTrigger, SelectValue, Tabs, TabsContent, TabsList, TabsTrigger,
  Textarea, TextareaCount, toast, Toast, type DataTableColumn, type DataTableSort } from '../src';
import snippets from '../docs/production-foundations.md?raw';

const models = [{ value: 'ink', label: 'Ink XL', provider: 'Inkloom', price: '$0.04' },
  { value: 'line', label: 'Line Fast', provider: 'Field Lab', price: '$0.01' }];
const columns: DataTableColumn<(typeof models)[number]>[] = [
  { id: 'label', header: 'Model', rowHeader: true, mobile: 'primary', sortable: true, cell: row => row.label },
  { id: 'provider', header: 'Provider', mobile: 'secondary', cell: row => row.provider },
  { id: 'price', header: 'Price', cell: row => row.price },
];

export function ProductionFoundations() {
  const [prompt, setPrompt] = useState('');
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
  const [sort, setSort] = useState<DataTableSort>({ column: 'label', direction: 'ascending' });
  const [responsive, setResponsive] = useState<'cards' | 'collapse' | 'scroll'>('cards');
  const initial = useRef<HTMLInputElement>(null);
  return <Toast.GlobalProvider>
    <section aria-labelledby="production-foundations-heading" className="docs-intro" style={{ display: 'grid', gap: '1rem', minWidth: 0 }}>
      <h1 id="production-foundations-heading">Production foundations</h1>
      <Card density="compact" className="docs-production-card">
        <CardHeader className="docs-production-heading"><CardTitle as="h2">Image model configuration</CardTitle>
        <CardDescription>Native fields, composed overlays, and responsive inventory.</CardDescription></CardHeader>
        <CardContent className="docs-production-fields">
          <Field label="Budget">
            {control => <NumberInput {...control} name="budget" min={0} max={20} step={1} defaultValue={0} unit="USD" incrementLabel="Increase budget" decrementLabel="Decrease budget" />}
          </Field>
          <Alert announcement="polite" tone="info"><AlertDescription>Drafts stay in this form when you switch tabs.</AlertDescription></Alert>
          <Tabs defaultValue="prompt">
            <TabsList aria-label="Configuration">
              <TabsTrigger value="prompt">Prompt <Badge>1</Badge></TabsTrigger>
              <TabsTrigger value="model">Model</TabsTrigger>
            </TabsList>
            <TabsContent value="prompt" keepMounted>
              <Field label="Prompt">{control => <Textarea {...control} autoSize minRows={2} maxRows={5}
                maxLength={160} value={prompt} onChange={event => setPrompt(event.currentTarget.value)} aria-describedby="prompt-count" />}</Field>
              <TextareaCount id="prompt-count" value={prompt} maxLength={160} />
            </TabsContent>
            <TabsContent value="model">
              <SelectRoot items={models} defaultValue="ink">
                <SelectTrigger aria-label="Image model"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup><SelectLabel>Image generation</SelectLabel>
                    {models.map(model => <SelectItem key={model.value} value={model.value} label={model.label}>
                      <div><SelectItemText>{model.label}</SelectItemText><small>{model.provider}</small></div>
                      <Badge>{model.price}</Badge>
                    </SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </SelectRoot>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter>
          <Dialog.Root disablePointerDismissal>
            <Dialog.Trigger>Review configuration</Dialog.Trigger>
            <Dialog.Content initialFocus={initial} mobileLayout="bottom" scrollBody>
              <Dialog.Header><Dialog.Title>Review configuration</Dialog.Title></Dialog.Header>
              <Dialog.Body>
                <Dialog.Description>Review the local demo only. Nothing is submitted.</Dialog.Description>
                <Field label="Configuration name">{control => <Input {...control} ref={initial} />}</Field>
                <Dialog.Root><Dialog.Trigger>Open second confirmation</Dialog.Trigger><Dialog.Content>
                  <Dialog.Header><Dialog.Title>Second confirmation</Dialog.Title></Dialog.Header>
                  <Dialog.Body>
                    <Dialog.Root><Dialog.Trigger>Open final confirmation</Dialog.Trigger><Dialog.Content mobileLayout="bottom">
                      <Dialog.Header><Dialog.Title>Final confirmation</Dialog.Title></Dialog.Header>
                      <Dialog.Body><Dialog.Description>This action only affects the demo.</Dialog.Description></Dialog.Body>
                      <Dialog.Footer><Dialog.Close>Back to second confirmation</Dialog.Close></Dialog.Footer>
                    </Dialog.Content></Dialog.Root>
                  </Dialog.Body>
                  <Dialog.Footer><Dialog.Close>Back</Dialog.Close></Dialog.Footer>
                </Dialog.Content></Dialog.Root>
              </Dialog.Body>
              <Dialog.Footer><Dialog.Close>Cancel</Dialog.Close>
                <Dialog.Close render={<Button />} onClick={() => toast.success('Configuration saved', { id: 'saved', timeout: 0 })}>Save configuration</Dialog.Close>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
          <IconButton aria-label="Notify" variant="outline" onClick={() => toast.info('Demo notification', { id: 'demo', timeout: 0 })}>!</IconButton>
          <Button variant="link" onClick={() => { const section = document.getElementById("production-foundations-api") as HTMLDetailsElement | null; if (section) { section.open = true; section.querySelector("summary")?.focus(); } }}>API &amp; examples</Button>
        </CardFooter>
      </Card>
      <label>Inventory layout <select className="rw-input" value={responsive} onChange={event => setResponsive(event.currentTarget.value as typeof responsive)}>
        <option value="cards">Cards</option><option value="collapse">Collapse</option><option value="scroll">Scroll</option>
      </select></label>
      <DataTable responsive={responsive} caption="Model inventory" rows={sort.direction === 'ascending' ? models : [...models].reverse()}
        columns={columns} getRowId={row => row.value} sort={sort} onSortChange={setSort}
        selection={{ ids, onChange: setIds, rowLabel: row => 'Select ' + row.label }}
        onRowClick={row => toast.info(row.label, { id: row.value })}
        rowActionLabel={row => 'View ' + row.label} />
      <details id="production-foundations-api"><summary className="rw-disclosure">API and copyable examples</summary><pre style={{ overflow: 'auto' }}>{snippets}</pre></details>
    </section>
    <Toast.Viewport />
  </Toast.GlobalProvider>;
}
