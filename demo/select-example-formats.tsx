import { useId, useState } from 'react';
import { Button, Combobox } from '../src';

const formats = [
  { value: 'md', label: 'Markdown' },
  { value: 'txt', label: '纯文本 TXT' },
  { value: 'json', label: 'JSON' },
  { value: 'pdf', label: 'PDF', unavailable: true },
];
const available = formats.filter(format => !format.unavailable);

export function FormatPicker() {
  const formatsId = useId();
  const [chosen, setChosen] = useState<typeof formats>([]);
  const [submitted, setSubmitted] = useState<string[] | null>(null);

  return (
    <form
      className="rw-pro-stack"
      onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSubmitted(data.getAll('formats').map(String));
      }}
    >
      <Combobox.Root
        multiple
        name="formats"
        items={formats}
        value={chosen}
        onValueChange={next => {
          setChosen(next);
          setSubmitted(null);
        }}
      >
        <label htmlFor={formatsId}>批量导出格式</label>
        <Combobox.InputGroup>
          <Combobox.Chips>
            {chosen.map(format => (
              <Combobox.Chip key={format.value}>
                {format.label}
                <Combobox.ChipRemove aria-label={'移除 ' + format.label}>
                  ×
                </Combobox.ChipRemove>
              </Combobox.Chip>
            ))}
            <Combobox.Input
              id={formatsId}
              placeholder={chosen.length === available.length
                ? '已选全部可用格式'
                : '搜索或继续添加'}
            />
          </Combobox.Chips>
          <Combobox.Trigger aria-label="展开格式选项" />
        </Combobox.InputGroup>
        <Combobox.Content>
          <Combobox.Empty>没有匹配的格式</Combobox.Empty>
          <Combobox.List>
            {(format: typeof formats[number]) => (
              <Combobox.Item
                key={format.value}
                value={format}
                disabled={format.unavailable}
              >
                {format.label}
              </Combobox.Item>
            )}
          </Combobox.List>
        </Combobox.Content>
      </Combobox.Root>
      <Button size="sm" type="submit" disabled={!chosen.length}>
        查看表单提交值
      </Button>
      {submitted && <output aria-live="polite">提交值：{submitted.join('、')}</output>}
    </form>
  );
}
