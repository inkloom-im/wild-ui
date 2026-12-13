# 更新记录

## 1.0.0 · 2026-12-13

- 首个 1.x 稳定版。保留 rc.4 的组件导出与完整 CSS 入口，增加模块导入和分层 CSS。
- 模型运营体验台提供批量编辑、十万行虚拟数据、分步注册、可配置字段、任务与分支回放、并行续传示例和七种分析图。
- 看板编辑可撤销和取消，布局在点击完成时才写入。支持页签固定、分栏调整、目录层级、看板卡片排序和快捷键定制。
- 增加项目诊断、组合示例、React Router 与 Next.js 起步模板、Figma 变量绑定、跨项目消费和滚动压力检查。详见 [升级指南](./MIGRATION.md)。

## 0.2.0-rc.4 · 2026-12-13

- 新增可选分层 CSS 入口和 Tailwind v4 层顺序说明；原样式入口不变。
- 主题变量交换新增可选颜色，旧四字段格式保持兼容。

## 0.2.0-rc.3 · 2026-12-13

- 看板默认按内容调整高度，打开「编辑布局」后可调节尺寸、排序和重置，保留已保存的布局。
- 统一主题编辑器、表单、表格与 AI 工作台中的滑块、复选框、下拉框、文件选择、上传进度和折叠提示。新增组件目录样式检查与明暗主题快照。

- 将 npm 发布和验收拆为两个作业，核对发布前后的稳定标签、候选版本和压缩包，允许独立重试验收。
- 扩展 Windows 视觉基线、三引擎业务场景和窄屏无障碍检查。文档按需加载，体积检查覆盖嵌套目录。
- 新增 AppLayout、DataTablePro、SchemaFormPro、QueryBuilder、DashboardPro、Kanban、FileManager 和 RichTextEditor，入口为「运营工作台」。
- 新增 Anthropic 文本流、超时与重试、本机会话归档、AI 画布、任务记录、引用高亮、用量估算、反馈和结构化输出。
- 扩展 Playground，生成公开 API 索引和 llms.txt。支持三个 Vite 起步模板、只读 MCP、Wild UI Skill 及 Figma 组件生成。

## 0.2.0-rc.2 · 2026-12-13

- 新增 ServerDataTable、SchemaForm、Tree、Cascader、Transfer、Steps、Timeline、Dashboard 和 AgentPanel。
- LocaleProvider 覆盖 AI、命令面板、通知和常用弹窗的内置文案。显式标签继续优先，未指定语言时沿用原组件默认值。
- 新增主题编辑与变量文件交换、业务组件示例、模型对比和受限 JSX / JSON Playground。
- 代码助手在同一标签页内恢复消息、回答版本、草稿和文本附件。共享画布和操作确认不写入存储。
- 提供按需生成入口的 CLI、候选版本准备、包大小检查和截图回归。

### 迁移

原有包根导入和样式入口保持兼容。使用历史私有路径的项目，可在安装新版后先运行
`pnpm exec wild-ui migrate Button Card --dry-run` 检查 src/ui 下的同名 .ts 文件。
移除 --dry-run 后只会更新精确匹配的单行导出，例如
`export { Button } from 'wild-ui/dist/button.js';`。其他自定义封装保持原样并提示冲突。

## 0.2.0-rc.1 候选

密度、语言、设计系统页面、按需加载和包消费验证。候选版本是否已经发布以 npm 仓库为准。
