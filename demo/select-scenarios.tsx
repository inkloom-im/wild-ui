import { useId, useState } from 'react';
import { Button, Combobox } from '../src';

const projects = ['青砚 · 小说工作台', 'Rex Tools · 工具站', 'AIOS Pro · 桌面工作台', '画布 · 素材管理', 'Wild UI · 组件文档'];
const formats = [
  { value: 'md', label: 'Markdown' },
  { value: 'txt', label: '纯文本 TXT' },
  { value: 'json', label: 'JSON' },
  { value: 'pdf', label: 'PDF', unavailable: true },
];

export default function SelectScenarios() {
  const projectId = useId();
  const formatsId = useId();
  const [chosen, setChosen] = useState<typeof formats>([]);
  const [submitted, setSubmitted] = useState<string[] | null>(null);
  return <section className="docs-panel" aria-label="Select 业务场景">
    <div className="panel-cap"><h2>更多业务场景</h2><span>SELECT PATTERNS</span></div>
    <div className="docs-select-cases">
      <article>
        <h3>搜索单选 · 切换项目</h3>
        <p>选项多时，输入「画布」或「AIOS」缩小范围。找不到会显示空态。</p>
        <Combobox.Root items={projects}>
          <label htmlFor={projectId}>目标项目</label>
          <Combobox.Input id={projectId} placeholder="输入项目名称" />
          <Combobox.Content>
            <Combobox.Empty>没有匹配的项目</Combobox.Empty>
            <Combobox.List>{(project: string) => <Combobox.Item key={project} value={project}>{project}</Combobox.Item>}</Combobox.List>
          </Combobox.Content>
        </Combobox.Root>
      </article>
      <article>
        <h3>搜索多选 · 批量导出格式</h3>
        <p>可选多个格式，移除任意一项。PDF 暂不支持，用来演示禁用态。</p>
        <form className="docs-select-form" onSubmit={event => {
          event.preventDefault();
          setSubmitted(new FormData(event.currentTarget).getAll('formats').map(String));
        }}>
          <Combobox.Root multiple name="formats" items={formats} value={chosen} onValueChange={next => { setChosen(next); setSubmitted(null); }}>
            <label htmlFor={formatsId}>批量导出格式</label>
            <Combobox.InputGroup>
            <Combobox.Chips>
              {chosen.map(format => <Combobox.Chip key={format.value}>
                {format.label}<Combobox.ChipRemove aria-label={'移除 ' + format.label}>×</Combobox.ChipRemove>
              </Combobox.Chip>)}
              <Combobox.Input id={formatsId} placeholder={chosen.length === formats.filter(format => !format.unavailable).length ? '已选全部可用格式' : '搜索或继续添加'} />
            </Combobox.Chips>
            <Combobox.Trigger aria-label="展开格式选项" />
            </Combobox.InputGroup>
            <Combobox.Content>
              <Combobox.Empty>没有匹配的格式</Combobox.Empty>
              <Combobox.List>{(format: typeof formats[number]) =>
                <Combobox.Item key={format.value} value={format} disabled={format.unavailable}>{format.label}</Combobox.Item>
              }</Combobox.List>
            </Combobox.Content>
          </Combobox.Root>
          <Button size="sm" type="submit" disabled={!chosen.length}>查看表单提交值</Button>
          {submitted && <output aria-live="polite">提交值：{submitted.join('、')}</output>}
        </form>
      </article>
    </div>
    <p className="docs-select-note">上方的「统计周期」适合短列表单选。长列表搜索与多选使用 <a href="#/components/combobox">Combobox</a>，不需要替换短列表。</p>
  </section>;
}
