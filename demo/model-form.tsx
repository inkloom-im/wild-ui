import { useState } from 'react';
import { Button, Checkbox, Drawer, Form, Input, NumberInput, SelectRoot, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectItemText, Upload, useFormList, type UploadState, type FormErrors, type FieldControlProps, type ThemedSelectOption } from '../src';

export const regions = ['华东 · 上海', '华北 · 北京', '华南 · 广州', '西南 · 成都'];
export type ModelSettings = {
  name: string;
  family: string;
  region: string;
  version: string;
  concurrency: number;
  online: boolean;
  retries?: number;
  parameters?: { key: string; value: string }[];
  config?: File;
};
type Existing = ModelSettings & { id: string };

function ModelFieldSelect({ control, options, value, defaultValue, onValueChange }: {
  control: FieldControlProps & { name: string };
  options: readonly ThemedSelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (next: string) => void;
}) {
  const { name, required, disabled, id } = control;
  return <SelectRoot name={name} required={required} disabled={disabled} modal={false}
    value={value} defaultValue={defaultValue} items={options} onValueChange={next=>{if(next!==null)onValueChange?.(next);}}>
    <SelectTrigger id={id} aria-invalid={control['aria-invalid']} aria-describedby={control['aria-describedby']}>
      <SelectValue className="rw-themed-select-value"/>
    </SelectTrigger>
    <SelectContent>{options.map(option => <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
      <SelectItemText>{option.label}</SelectItemText>
    </SelectItem>)}</SelectContent>
  </SelectRoot>;
}

export function modelFieldError(key: string, value: string, models: readonly Existing[], id?: string) {
  if (key === 'name' && value && models.some(model =>
    model.id !== id && model.name.toLowerCase() === value.toLowerCase())) return '模型名称已存在，请换一个名称。';
  if (key === 'concurrency' && value && (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)))) {
    return '并发上限必须是正整数';
  }
}

function read(data: FormData, name: string) {
  return String(data.get(name) ?? '').trim();
}

export function ModelForm({ model, models, onSave, onSubmittingChange }: {
  model?: Existing;
  models: readonly Existing[];
  onSave: (settings: ModelSettings) => void;
  onSubmittingChange: (pending: boolean) => void;
}) {
  const [failOnce, setFailOnce] = useState(false);
  const [online, setOnline] = useState(model?.online ?? true);
  const params = useFormList(model?.parameters);
  const [config, setConfig] = useState(model?.config);
  const [uploadState, setUploadState] = useState<UploadState>('empty');
  const [failUpload, setFailUpload] = useState(false);
  const title = model ? '编辑模型' : '新增模型';
  function validate(data: FormData) {
    const errors: FormErrors = {};
    for (const key of ['name', 'concurrency']) {
      const message = modelFieldError(key, read(data, key), models, model?.id);
      if (message) errors[key] = message;
    }
    const names = new Set<string>();
    for (const { id } of params.items) {
      const name = read(data, 'key-' + id);
      if (name && names.has(name)) errors['key-' + id] = '参数名不能重复';
      names.add(name);
    }
    return errors;
  }
  async function submit(data: FormData) {
    await new Promise(resolve => setTimeout(resolve, 900));
    if (failOnce) {
      setFailOnce(false);
      throw new Error('模拟提交失败，已保留输入。请重试。');
    }
    onSave({
      retries: online ? Number(data.get('retries')) : undefined,
      parameters: params.items.map(({ id }) => ({ key: read(data, 'key-' + id), value: read(data, 'value-' + id) })),
      config,
      name: read(data, 'name'), family: read(data, 'family'), version: read(data, 'version'),
      region: read(data, 'region'), concurrency: Number(read(data, 'concurrency')), online: data.get('online') === 'online',
    });
  }
  return <>
    <div className="model-editor-title">
      <Drawer.Title>{title}</Drawer.Title>
      <Drawer.Description>{model ? '修改当前服务的配置。' : '创建本地演示服务，系统会自动分配服务标识。'}刷新后恢复示例数据。</Drawer.Description>
    </div>
    <Form aria-label={title} validate={validate} onSubmit={submit} requiredMessage="此项不能为空"
      onSubmittingChange={onSubmittingChange} actions={({ submitting }) => <>
        <Drawer.Close render={<Button variant="quiet" />}>取消</Drawer.Close>
        <Button type="submit" loading={submitting} disabled={uploadState === 'uploading' || uploadState === 'error'}>{submitting ? '正在提交…' : model ? '保存修改' : '创建模型'}</Button>
      </>}>
      <Form.Section title="基础配置">
        <Form.Field name="name" label="模型名称" required>
          {control => <Input {...control} placeholder="例如 Atlas Pro" defaultValue={model?.name} />}
        </Form.Field>
        {model && <Form.Field name="id" label="服务标识" readOnly density="compact">
          {control => <Input {...control} value={model.id} />}
        </Form.Field>}
        <div className="model-editor-pair">
          <Form.Field name="family" label="用途" required>
            {control => <Input {...control} defaultValue={model?.family ?? '对话'} />}
          </Form.Field>
          <Form.Field name="version" label="版本" required>
            {control => <Input {...control} defaultValue={model?.version ?? 'v1.0.0'} />}
          </Form.Field>
        </div>
      </Form.Section>
      <Form.Section title="部署设置">
        <div className="model-editor-pair">
          <Form.Field name="region" label="部署区域" required>
            {control => <ModelFieldSelect control={control} defaultValue={model?.region ?? regions[0]}
              options={(model && !regions.includes(model.region) ? [model.region, ...regions] : regions).map(value=>({value,label:value}))}/>}
          </Form.Field>
          <Form.Field name="online" label="运行状态">
            {control => <ModelFieldSelect control={control} value={online ? 'online' : 'offline'}
              options={[{value:'online',label:'运行中'},{value:'offline',label:'已停用'}]}
              onValueChange={value=>setOnline(value==='online')}/>}
          </Form.Field>
        </div>
      </Form.Section>
      <Form.Section title="限流策略">
        <Form.Field name="concurrency" label="并发上限" required hint="同时处理的最大请求数，请输入正整数。">
          {control => <Input {...control} inputMode="numeric" defaultValue={model?.concurrency ?? 64} />}
        </Form.Field>
        {online && <Form.Field name="retries" label="失败重试次数" required hint="仅运行中的服务启用重试，可设置 0 到 5 次。">
          {({id,name,required,disabled,...control}) => <NumberInput id={id} name={name} required={required} disabled={disabled}
            aria-describedby={control['aria-describedby']} aria-invalid={control['aria-invalid']}
            min={0} max={5} defaultValue={model?.retries ?? 0}
            incrementLabel="增加失败重试次数" decrementLabel="减少失败重试次数"/>}
        </Form.Field>}
      </Form.Section>
      <Form.Section title="自定义参数">
        {params.items.map(({ id, value }, i) => <div key={id}>
          <div className="model-editor-pair">
            <Form.Field name={'key-' + id} label={'参数名 ' + (i+1)} required>
              {control => <Input {...control} defaultValue={value.key}/>}
            </Form.Field>
            <Form.Field name={'value-' + id} label={'参数值 ' + (i+1)} required>
              {control => <Input {...control} defaultValue={value.value}/>}
            </Form.Field>
          </div>
          <Button size="sm" variant="quiet" onClick={() => params.remove(id)}>移除参数 {i+1}</Button>
        </div>)}
        <Button size="sm" variant="secondary" onClick={() => params.add({ key: '', value: '' })}>添加参数</Button>
      </Form.Section>
      <Form.Section title="服务附件">
        <small>本地模拟上传 · JSON、TXT 或 PNG，最大 2 MB。失败后请重试或移除文件。</small>
        <Checkbox label="模拟下次上传失败" checked={failUpload} onChange={e => setFailUpload(e.target.checked)}/>
        <Upload defaultFile={model?.config} accept=".json,.txt,.png"
          validate={file => !/\.(json|txt|png)$/i.test(file.name) || file.size > 2097152 ? '请选择 2 MB 以内的 JSON、TXT 或 PNG 文件。' : undefined}
          onChange={(file, state) => { setUploadState(state); setConfig(state === 'success' ? file : undefined); }}
          upload={async (_, { signal, report }) => {
            setFailUpload(false);
            for (let step = 1; step <= 10; step++) {
              await new Promise(resolve => setTimeout(resolve, 100));
              if (signal.aborted) return;
              if (step === 6 && failUpload) throw new Error('模拟网络中断。');
              report(step * 10);
            }
          }}/>
      </Form.Section>
      <Checkbox label="模拟本次提交失败" checked={failOnce} onChange={event => setFailOnce(event.currentTarget.checked)} />
    </Form>
  </>;
}
