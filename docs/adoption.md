# 从现有项目提炼到组件库

这是一份可复用边界盘点，不是已完成迁移的清单。组件库采用独立实现，示例不含业务数据或应用私有代码。

| 样本 | 已观察到的模式 | 可以先接入什么 | 仍留在应用中 |
| --- | --- | --- | --- |
| Rex AI Tools | 暖纸底色、粗边框、朱砂主操作；已有按钮和骨架等原语 | 原生 Button、TextField、Segmented、Select、Slider、Skeleton；工具站先验证标准/狂野档 | API 倍率、额度计算、充值流程及微信端实现 |
| Rex Hugo | 独立 CSS token，硬边框、实体投影；正文需要安静 | CSS-only token，对照品牌差异后再映射卡片和标签 | 文章版式、生成模板、站点导航及现有构建规则 |
| AIOS Pro | 统一原语入口，按钮、表单、状态、骨架分离 | Button、Switch、Checkbox、Badge、Skeleton 的单页试用 | 会话状态、模型路由、附件逻辑、桌面 IPC |
| Huabu | 全局样式分层，画布、控制件、管理主题各有职责 | 从独立表单或参数面板试行，不替换画布皮肤 | 编辑器画布、导入进度任务、资产管理 |
| 小说阅读场景 | 设计稿明确要求降低正文内的触觉密度 | 克制档、书签类开关和输入框组合 | 阅读排版、章节导航和写作业务状态 |

建议先在工具站做一个可回退的页面级接入，再试 AIOS 参数面板；Hugo 首先只对接 token，不引入 React。迁移在应用内完成，不能让应用反向决定公共 API。

向 [Material UI 的主题定制](https://mui.com/material-ui/customization/theming/) 和 [Ant Design 的 token 分层](https://ant.design/docs/react/customize-theme/) 学习统一定制入口和渐进覆盖。一期不复制它们的 API、视觉或组件数量。

## 1.1.0 页面级试点

在 Wild UI 目录执行 `pnpm run build`、`pnpm run test:adoption` 和 `pnpm run test:pages`。后一个脚本接受包含四个项目的父目录，默认取上级目录。只在本机有这些源码和配套依赖时运行。使用真实页面模块与模拟数据做隔离构建，浏览器请求由本机测试拦截。无需修改四个应用的依赖、路由或部署。

| 项目 | 真实输入 | 验收范围 |
| --- | --- | --- |
| Rex AI Tools | AdminDataTable、样式合并函数、React Hook Form、Zod | 将表格原语映射到 Wild UI，验证链接跳转、Dialog 输入框、原有表格及新 DataTable 共存 |
| AIOS | ApprovalPanel 及其控制台组件 | 与 AgentPanel、AIChat、WorkspaceNav 共同渲染，审批使用本地空回调 |
| Huabu | ImageSettingsPanel、canvasThemes 与尺寸工具 | 真实 Ant Design 面板与 Wild UI 工具栏、文件编辑器共存 |
| Rex Hugo | 英文关于页标题及摘要 | 生成静态排版，读取主题变量，客户端不加载 React |

前三页先生成 HTML，再在 Chromium 水合并切换界面语言。检查未捕获异常和可恢复水合错误，记录包括 React 与宿主依赖在内的页面入口 gzip 大小。该数字不能直接当成新组件的体积增量。独立的 `test:pack` 从安装后的包构建单按钮示例，检查工作流、图表、表格等模块是否被移除，同时验证 Tailwind v4 层叠顺序。

## 复测与判定

- `pnpm run check` 执行类型、单元、产物、体积、Figma 插件和文档站检查。1.0.0 的 API 快照取自正式 npm 包的 dist/api.json。以旧版声明作为赋值目标检查公开导出的 TypeScript 兼容性。
- `pnpm run test:browser` 运行 Chromium 全量测试。用 `pnpm run test:engines` 对三内核执行关键流程。窄屏 axe 匹配 WCAG 2.0 至 2.2 的 A 与 AA 自动规则，仍需人工读屏、触摸和真实设备验证。
- `pnpm run test:visual` 以固定视口和减少动态效果模式比对截图。仓库保存 Windows 基线，PR 使用同一 Linux 环境从基准分支生成参考图。不要自动覆盖失败的参考图。
- `pnpm run test:soak` 覆盖原有 DataTable。默认 30 分钟的 `pnpm run test:endurance` 反复跳转十万行尾部、编辑撤销、滚动并切换千轮对话。每轮检查消息与 DOM 窗口上限，强制回收后检查堆增长。结果只代表该浏览器、数据与场景。

## 1.2 页面试点

四个项目各使用独立的本地迁移分支 `codex/wild-ui-1-2-pilot`。应用发布、数据库与真实外部调用保持独立。项目回退只需还原对应依赖、锁文件及页面变更。

| 项目 | 本轮页面模块 | 验证范围 |
| --- | --- | --- |
| Rex AI Tools | 管理表格、审计筛选、详情弹窗和清空提示、模型使用列表 | TSX、后台表格 SSR 与水合、路由和弹窗操作 |
| AIOS Pro | 用户消息、执行事件和审批面板 | TSX、真实审批组件禁用重复操作，使用本机回调 |
| Huabu | 图片属性面板、画布工具栏、资产操作 | TSX、与 Ant Design 共存、属性面板 SSR 与水合 |
| Rex Hugo | 正文样式、引用块、关于页标识 | 独立 Hugo 静态构建，检查中英文内容和样式资源 |

可复现步骤和仍需设备参与的部分见 [工作空间验收](./workspace-validation.md)。接入对照、宿主权限和回退步骤见 [升级指南](../MIGRATION.md)。
