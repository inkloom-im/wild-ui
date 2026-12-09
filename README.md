# Rex Wild UI

**通用触觉编辑风 · Tactile Editorial**。一套给工具站、内容站和 React 应用用的原子组件：纸感底色、清楚的边界、短行程的按压反馈。借鉴 MUI / Ant Design 的主题与 API 一致性，不复制它们的外观。

**v0.1**：十一个原语，两种明暗主题，三档视觉张力。不修改已有应用，也不需要 Tailwind。此版本为初始仓库版本，尚未发布到 npm。

![Rex Wild UI 组件实验台：纸感主题和标准张力](docs/workbench-preview.png)

## 本地体验

```sh
npm ci
npm run dev
```

打开控制台给出的地址，即进入组件文档。用 Ctrl / ⌘ + K 搜组件名、中文别名或参数；点进组件可试操作、调参数、复制 TSX。单组件链接可直接分享。顶部「场景」保留工具站、博客、阅读器和表单台。文档和场景首次打开默认「狂野」，也能切换「克制 / 标准 / 狂野」与亮暗主题。

文档站是组件库外的独立静态产物；运行 npm run build:demo 输出 site-dist，npm run preview 预览。组件地址使用哈希路由，因此子路径托管也无需服务端重写；文档不进入 npm 包。

## 从仓库接入

```sh
npm ci && npm run build && npm pack
# 在使用方安装生成的 rex-wild-ui-0.1.0.tgz
```

```tsx
import { Button, TextField, Theme } from 'rex-wild-ui';
import 'rex-wild-ui/styles.css';

export function Example() {
  return (
    <Theme scheme="light" wildness="standard">
      <form>
        <TextField label="项目名称" name="project" required />
        <Button type="submit">保存</Button>
      </form>
    </Theme>
  );
}
```

React 18.2 或 19。ESM + TypeScript 类型，React 为 peer dependency。若使用 Hugo 或原生 HTML，可单独导入 `rex-wild-ui/tokens.css`，并在容器添加 `data-rw-theme="light"` 和 `data-rw-wildness="standard"`；这只提供变量，不提供组件。

| 分类 | 组件 | 主要约定 |
| --- | --- | --- |
| 操作 | `Button` | `primary/secondary/quiet/danger`；不默认提交表单；loading 期间阻止重复操作 |
| 字段 | `TextField`、`TextArea` | label、description、error 连到真实输入控件 |
| 选择 | `Checkbox`、`Switch`、`Segmented`、`Select`、`Slider` | 原生复选框或单选组；支持原生键盘与表单值；一期 Select 为单选，Slider 为单滑块 |
| 展示 | `Card`、`Badge`、`Skeleton` | 状态搭配可读文字；骨架不朗读，业务容器负责加载状态 |

用 `Theme` 的 `style` 在单个子树覆盖 `--rw-accent`、`--rw-on-accent` 等语义变量，保持浅色和深色对比度。主题不修改 `body`；演示页布局不是公共包的一部分。

- [设计原则](DESIGN.md) · [动效约定](MOTION.md) · [跨项目接入建议](docs/adoption.md)
- `npm run check`：类型、交互测试、库构建、演示构建
- 浏览器验证：先构建演示，再运行 `npx playwright install chromium` 和 `npm run test:browser`。覆盖真实键盘导航、两档主题展示、移动版溢出和自动化无障碍检查。
- 维护约定：新增原语应带用户可观察的交互测试与用法，业务需求优先在应用里组合。

MIT
