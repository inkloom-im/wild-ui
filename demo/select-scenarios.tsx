import type { ColorScheme, Wildness } from '../src';
import { selectSource } from './live-reference-source';
import { ExamplePanel } from './docs-code';
import { ProjectPicker } from './select-example-project';
import projectSource from './select-example-project.tsx?raw';
import { FormatPicker } from './select-example-formats';
import formatSource from './select-example-formats.tsx?raw';

const scenarios = [
  {
    title: '搜索单选 · 切换项目',
    detail: '试着输入「画布」或「AIOS」缩小范围。没有匹配项时会显示提示。',
    Preview: ProjectPicker,
    component: 'ProjectPicker',
    source: projectSource,
  },
  {
    title: '搜索多选 · 批量导出格式',
    detail: '选择多个格式，移除任意一项，再查看提交值。PDF 暂不支持，已设为禁用。',
    Preview: FormatPicker,
    component: 'FormatPicker',
    source: formatSource,
  },
];

interface SelectScenariosProps {
  scheme?: ColorScheme;
  wildness?: Wildness;
  compact?: boolean;
}

export default function SelectScenarios({
  scheme = 'light', wildness = 'wild', compact,
}: SelectScenariosProps) {
  const density = compact ? 'compact' : 'comfortable';
  return <section className="docs-panel" aria-label="Select 业务场景">
    <div className="panel-cap"><h2>更多业务场景</h2><span>SELECT PATTERNS</span></div>
    <div className="docs-select-cases">
      {scenarios.map(({ title, detail, Preview, component, source }) => {
        const code = selectSource(source, component, scheme, wildness, density);
        return <ExamplePanel key={component} title={title} code={code}>
          <div style={{ width: 'min(100%, 30rem)', marginInline: 'auto', boxSizing: 'border-box', padding: '1rem' }}>
            <p style={{ marginTop: 0 }}>{detail}</p>
            <Preview />
          </div>
        </ExamplePanel>;
      })}
    </div>
    <p className="docs-select-note">上方的「统计周期」适合短列表单选。需要搜索或多选时，使用 <a href="#/components/combobox">Combobox</a>。</p>
  </section>;
}
