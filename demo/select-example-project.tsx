import { useId } from 'react';
import { Combobox } from '../src';

const projects = [
  '青砚 · 小说工作台',
  'Rex Tools · 工具站',
  'AIOS Pro · 桌面工作台',
  '画布 · 素材管理',
  'Wild UI · 组件文档',
];

export function ProjectPicker() {
  const projectId = useId();
  return (
    <div className="rw-pro-stack">
      <Combobox.Root items={projects}>
        <label htmlFor={projectId}>目标项目</label>
        <Combobox.Input id={projectId} placeholder="输入项目名称" />
        <Combobox.Content>
          <Combobox.Empty>没有匹配的项目</Combobox.Empty>
          <Combobox.List>
            {(project: string) => (
              <Combobox.Item key={project} value={project}>
                {project}
              </Combobox.Item>
            )}
          </Combobox.List>
        </Combobox.Content>
      </Combobox.Root>
    </div>
  );
}
