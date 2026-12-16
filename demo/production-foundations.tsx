import { DemoSelect } from './demo-select';
import { ExamplePanel } from './docs-code';
import './production-foundations.css';
import { useRef, useState } from 'react';
import { Alert, AlertDescription, Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Collapsible,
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
  const apiTrigger = useRef<HTMLButtonElement>(null);
  const [apiOpen, setApiOpen] = useState(false);
  const [responsive, setResponsive] = useState<'cards' | 'collapse' | 'scroll'>('cards');
  const initial = useRef<HTMLInputElement>(null);
  return <Toast.GlobalProvider>
    <section aria-labelledby="production-foundations-heading" className="docs-production">
      <header className="docs-intro docs-production-intro">
        <p className="docs-kicker">WORKING PATTERN / INTEGRATION</p>
        <h1 id="production-foundations-heading">Production foundations</h1>
        <p>Configure an image model, review a draft, and try the inventory at different screen sizes.</p>
      </header>
      <Card className="docs-production-card">
        <CardHeader className="docs-production-heading"><CardTitle as="h2">Image model configuration</CardTitle>
        <CardDescription>Set a budget and switch between prompt and model settings.</CardDescription></CardHeader>
        <CardContent className="docs-production-fields site-field-stack">
          <div className="docs-production-overview">
            <Field label="Budget" className="docs-production-budget">
              {control => <NumberInput {...control} name="budget" min={0} max={20} step={1} defaultValue={0} unit="USD" incrementLabel="Increase budget" decrementLabel="Decrease budget" />}
            </Field>
            <Alert announcement="polite" tone="info" className="docs-production-draft"><AlertDescription>Drafts stay in this form when you switch tabs.</AlertDescription></Alert>
          </div>
          <Tabs defaultValue="prompt">
            <TabsList aria-label="Configuration">
              <TabsTrigger value="prompt">Prompt <Badge>1</Badge></TabsTrigger>
              <TabsTrigger value="model">Model</TabsTrigger>
            </TabsList>
            <TabsContent value="prompt" keepMounted>
              <Field label="Prompt">{control => <Textarea {...control} autoSize minRows={2} maxRows={5}
                maxLength={160} value={prompt} onChange={event => setPrompt(event.currentTarget.value)} aria-describedby="prompt-count" />}</Field>
              <TextareaCount id="prompt-count" className="docs-production-count" value={prompt} maxLength={160} />
            </TabsContent>
            <TabsContent value="model">
              <SelectRoot items={models} defaultValue="ink">
                <SelectTrigger aria-label="Image model" className="docs-production-model"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup><SelectLabel>Image generation</SelectLabel>
                    {models.map(model => <SelectItem key={model.value} value={model.value} label={model.label}>
                      <div className="docs-production-model-copy"><SelectItemText>{model.label}</SelectItemText><small>{model.provider}</small></div>
                      <Badge>{model.price}</Badge>
                    </SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </SelectRoot>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter className="docs-production-actions site-toolbar site-toolbar-primary">
          <div className="docs-production-action-group site-control-row site-toolbar site-toolbar-primary">
            <Dialog.Root disablePointerDismissal>
              <Dialog.Trigger render={<Button />}>Review configuration</Dialog.Trigger>
              <Dialog.Content initialFocus={initial} mobileLayout="bottom" scrollBody>
                <Dialog.Header><Dialog.Title>Review configuration</Dialog.Title></Dialog.Header>
                <Dialog.Body className="site-field-stack">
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
          </div>
          <Button variant="link" className="docs-production-api-link"
            onClick={() => {setApiOpen(true); apiTrigger.current?.focus();}}>API &amp; examples</Button>
        </CardFooter>
      </Card>
      <section className="docs-production-inventory">
        <div className="docs-production-inventory-header site-toolbar site-toolbar-primary">
          <h2>Model inventory</h2>
          <DemoSelect label="Inventory layout" className="docs-production-inventory-select site-toolbar-field" value={responsive}
            options={[{value:'cards',label:'Cards'},{value:'collapse',label:'Collapse'},{value:'scroll',label:'Scroll'}]}
            onValueChange={value=>{if(value!==null)setResponsive(value as typeof responsive);}}/>
        </div>
        <DataTable responsive={responsive} caption="Model inventory" rows={sort.direction === 'ascending' ? models : [...models].reverse()}
          columns={columns} getRowId={row => row.value} sort={sort} onSortChange={setSort}
          selection={{ ids, onChange: setIds, rowLabel: row => 'Select ' + row.label }}
          onRowClick={row => toast.info(row.label, { id: row.value })}
          rowActionLabel={row => 'View ' + row.label} />
      </section>
      <Collapsible.Root id="production-foundations-api" className="docs-production-api" open={apiOpen} onOpenChange={setApiOpen}>
        <Collapsible.Trigger ref={apiTrigger}>API and copyable examples</Collapsible.Trigger>
        <Collapsible.Panel>
          <ExamplePanel code={snippets} title="Production foundations" lang="md" en />
        </Collapsible.Panel>
      </Collapsible.Root>
    </section>
    <Toast.Viewport />
  </Toast.GlobalProvider>;
}
