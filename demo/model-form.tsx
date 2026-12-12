import { useState } from 'react';
import { Button, Checkbox, Drawer, Form, type FormErrors } from '../src';

export const regions = ['华东 · 上海', '华北 · 北京', '华南 · 广州', '西南 · 成都'];
export type ModelSettings = {
  name: string;
  family: string;
  region: string;
  version: string;
  concurrency: number;
  online: boolean;
};
type Existing = ModelSettings & { id: string };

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
  const title = model ? '编辑模型' : '新增模型';
  function validate(data: FormData) {
    const errors: FormErrors = {};
    for (const key of ['name', 'concurrency']) {
      const message = modelFieldError(key, read(data, key), models, model?.id);
      if (message) errors[key] = message;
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
        <Button type="submit" loading={submitting}>{submitting ? '正在提交…' : model ? '保存修改' : '创建模型'}</Button>
      </>}>
      <Form.Section title="基础配置">
        <Form.Field name="name" label="模型名称" required>
          {control => <input {...control} className="rw-input" placeholder="例如 Atlas Pro" defaultValue={model?.name} />}
        </Form.Field>
        {model && <Form.Field name="id" label="服务标识" readOnly density="compact">
          {control => <input {...control} className="rw-input" value={model.id} />}
        </Form.Field>}
        <div className="model-editor-pair">
          <Form.Field name="family" label="用途" required>
            {control => <input {...control} className="rw-input" defaultValue={model?.family ?? '对话'} />}
          </Form.Field>
          <Form.Field name="version" label="版本" required>
            {control => <input {...control} className="rw-input" defaultValue={model?.version ?? 'v1.0.0'} />}
          </Form.Field>
        </div>
      </Form.Section>
      <Form.Section title="部署设置">
        <div className="model-editor-pair">
          <Form.Field name="region" label="部署区域" required>
            {control => <select {...control} className="rw-input" defaultValue={model?.region ?? regions[0]}>
              {model && !regions.includes(model.region) && <option>{model.region}</option>}
              {regions.map(region => <option key={region}>{region}</option>)}
            </select>}
          </Form.Field>
          <Form.Field name="online" label="运行状态">
            {control => <select {...control} className="rw-input" defaultValue={model?.online === false ? 'offline' : 'online'}>
              <option value="online">运行中</option><option value="offline">已停用</option>
            </select>}
          </Form.Field>
        </div>
      </Form.Section>
      <Form.Section title="限流策略">
        <Form.Field name="concurrency" label="并发上限" required hint="同时处理的最大请求数，请输入正整数。">
          {control => <input {...control} className="rw-input" inputMode="numeric" defaultValue={model?.concurrency ?? 64} />}
        </Form.Field>
      </Form.Section>
      <Checkbox label="模拟本次提交失败" checked={failOnce} onChange={event => setFailOnce(event.currentTarget.checked)} />
    </Form>
  </>;
}
