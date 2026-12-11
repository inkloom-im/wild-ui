# Wild UI × shadcn/ui 能力对照

冻结于 2026-12-10。基线为本地 docs/component-reference-preview（e074f41 与已存在的未提交改动），不是 GitHub main 或线上状态。先查公开导出、再查真实示例；“有公开组件”不代表 API 或业务覆盖完全等同。

来源：[官方目录](https://ui.shadcn.com/docs/components) · [业务 Blocks](https://ui.shadcn.com/blocks) · [Attachment](https://ui.shadcn.com/docs/components/base/attachment) · [Prompt Input](https://ui.shadcn.com/docs/ai-elements/base/prompt-input) · [Chat](https://ui.shadcn.com/docs/ai-elements/base/chat)

## 补齐顺序与验收

1. **输入和上传**：选择文件按钮、附件卡和业务上传分离；支持按钮标签/图标替换、无默认拖拽、单选或多选、可移除、进度及错误。输入组合由正文、附件区、模型/强度/动作区和发送/停止组成。首批无后端，由应用拥有上传和校验。
2. **业务表单与导航**：Radio Group、Tabs、Accordion/Collapsible、Popover、Tooltip、Alert Dialog、Breadcrumb、Sidebar、Command；验收设置页、录入表单、移动端导航和删除确认。
3. **数据、复杂输入及反馈**：Table/DataTable 进阶、Calendar/Date Picker、Spinner、Empty、Input OTP、Chart、Resizable/Scroll Area；验收带筛选的报表、空/错/加载与键盘操作。
4. **完整工作台及低频组件**：Message Scroller、Bubble、Sources/Citations、Tool/Task/Queue 及剩余目录条目；验收回看历史不抢滚动、消息流、可停/重试、预览与可恢复失败。纯平台组合不需要复制另一家的 API，但要记录等价覆盖。

完成定义：包导出、独立文档、真实组合场景、手机/桌面与键盘测试都具备；只在 demo 中出现或只是名称相似不算完成。视觉保留 Wild UI 陶瓷按键与内凹输入，不照搬 shadcn/ui 外观。

## 通用组件（66）

| 上游条目 | 基线 | Wild UI 对照 |
| --- | --- | --- |
| Accordion | 缺独立实现 | — |
| Alert | 缺独立实现 | — |
| Alert Dialog | 已实现 | 危险操作语义、安全焦点与显式确认 |
| Aspect Ratio | 已实现 | 比例切换及媒体适配 |
| Attachment | 已有部分能力 | 已能选取和移除；缺独立选择按钮协议、可组合附件卡与上传状态。 |
| Avatar | 已实现 | 图像加载失败回退与可访问名称 |
| Badge | 有公开组件 | — |
| Breadcrumb | 已实现 | 祖先链接、当前页语义与窄宽换行 |
| Bubble | 已有部分能力 | 消息区有角色文字，缺消息气泡及组合插槽。 |
| Button | 有公开组件 | — |
| Button Group | 已实现 | 独立操作、组合语义与方向控制 |
| Calendar | 已实现 | 日期范围、停排日、跨月键盘选择 |
| Card | 有公开组件 | — |
| Carousel | 缺独立实现 | — |
| Chart | 缺独立实现 | — |
| Checkbox | 有公开组件 | — |
| Code Block | 缺独立实现 | — |
| Collapsible | 已实现 | 单区折叠、受控状态与草稿保留 |
| Combobox | 有公开组件 | — |
| Command | 已有部分能力 | 文档搜索有快捷键；没有包级命令面板。 |
| Context Menu | 缺独立实现 | — |
| Data Table | 已有部分能力 | 已支持选择、排序、分页；列显隐、筛选组合和异步数据建议补对照。 |
| Date Picker | 已实现 | 主题浮层、清空、表单日期值 |
| Dialog | 有公开组件 | — |
| Direction | 缺独立实现 | — |
| Drawer | 有公开组件 | — |
| Dropdown Menu | 有公开组件 | — |
| Empty | 已有部分能力 | 对话和业务演示有空态，缺共享组件。 |
| Field | 有公开组件 | — |
| Hover Card | 缺独立实现 | — |
| Input | 有公开组件 | TextField。 |
| Input Group | 缺独立实现 | — |
| Input OTP | 缺独立实现 | — |
| Item | 缺独立实现 | — |
| Kbd | 已实现 | 独立按键语义与真实快捷键示例 |
| Label | 已有部分能力 | Field/TextField 有标签，独立组合件未导出。 |
| Marker | 缺独立实现 | — |
| Menubar | 缺独立实现 | — |
| Message | 已有部分能力 | MessageList 有角色和失败状态，缺单条消息组合与动作。 |
| Message Scroller | 缺独立实现 | — |
| Native Select | 已有部分能力 | 旧 Select 保留兼容；默认文档只展示主题 Select，遵守不露系统下拉的要求。 |
| Navigation Menu | 缺独立实现 | — |
| Pagination | 有公开组件 | — |
| Popover | 缺独立实现 | — |
| Progress | 有公开组件 | — |
| Questionnaire | 缺独立实现 | — |
| Radio Group | 缺独立实现 | — |
| Resizable | 缺独立实现 | — |
| Scroll Area | 已实现 | 独立滚动、键盘导航及可选双轴 |
| Select | 有公开组件 | ThemedSelect，保留旧 Select 兼容。 |
| Separator | 已实现 | 横向、纵向与装饰模式 |
| Sheet | 已实现 | 四侧贴边、焦点管理、业务草稿保留 |
| Sidebar | 缺独立实现 | — |
| Skeleton | 有公开组件 | — |
| Slider | 有公开组件 | — |
| Spinner | 缺独立实现 | — |
| Switch | 有公开组件 | — |
| Table | 已有部分能力 | DataTable 内有表格；没独立表格原语。 |
| Tabs | 缺独立实现 | — |
| Textarea | 有公开组件 | TextArea。 |
| Toast | 有公开组件 | — |
| Toggle | 已实现 | 开关语义与凹凸态 |
| Toggle Group | 已实现 | 方向键、单选/多选、禁用项 |
| Tooltip | 缺独立实现 | — |
| Trace | 缺独立实现 | — |
| Typography | 已有部分能力 | 已有字体 tokens 和文档样式，缺业务排版组件。 |

## AI Elements（21）

| 上游条目 | 基线 | Wild UI 对照 |
| --- | --- | --- |
| Chain of Thought | 已实现 | 可展开的公开动作、时间和证据 |
| Chat | 已有部分能力 | 只有单线程本地模拟，缺滚动锚定与工作台导航。 |
| Checkpoint | 已实现 | 恢复影响预览、显式确认、失败重试 |
| Confirmation | 缺独立实现 | — |
| Context | 缺独立实现 | — |
| File Tree | 缺独立实现 | — |
| Inline Citation | 缺独立实现 | — |
| Message | 已有部分能力 | MessageList 有角色和失败状态，缺单条消息组合与动作。 |
| Model Selector | 已有部分能力 | 存在模拟模型下拉，缺能力信息与模型/参数组合。 |
| Plan | 已实现 | 有序状态、详情、单步重试 |
| Prompt Input | 已有部分能力 | 已有受控文本/停止/键盘，缺输入组、内置区域插槽和完整工具栏。 |
| Queue | 已有部分能力 | 已有本地任务队列样例，包级组件尚未独立。 |
| Reasoning | 缺独立实现 | — |
| Sources | 缺独立实现 | — |
| Stack Trace | 已实现 | 展开、筛选依赖帧、复制当前堆栈 |
| Subagent | 已实现 | 委派范围、状态、执行记录与交付回执 |
| Suggestion | 缺独立实现 | — |
| Task | 已有部分能力 | 任务样例有排队和取消，需抽象为通用状态组件。 |
| Terminal | 已实现 | 只读实时日志、跟随/脱离底部、复制 |
| Test Results | 已实现 | 筛选失败、展开详情、独立复测记录 |
| Tool | 缺独立实现 | — |

## 当前交付台账（2026-12-11，本地工作树）

| 清单 | 已实现 | 部分覆盖 | 未做 |
| --- | ---: | ---: | ---: |
| 通用组件 | 66 / 66 | 0 | 0 |
| AI Elements | 21 / 21 | 0 | 0 |

“已实现”指本地包已有公开实现且目录有独立用例，不代表上游全部 API 对等或已发布。“部分覆盖”不计入完成数；独立导出、可交互文档与行为回归是后续批次的交付门槛。目录页的组件入口混有库自有组件、通用组件与 AI 组件，不能与这两条清单的完成数互换。单条 Message 已在 AI Elements 清单验收；通用 Message 由独立的 MessageNotice 通知条目覆盖，不重复计数。模拟工作台不重复计数；Chat、Model Selector、Queue 和 Task 均已提供包级导出和独立预览。

Sidebar、Command、Popover、Tooltip 和导航场景已交付本地预览；接下来推进数据与高级输入，以及 AI 执行计划和运行证据。Chat 的稿件校对用例组合了 Model Selector、Confirmation 和 Tool，不会执行真实工具。样式修复单记，不抵新组件。

### 通用组件（66）逐项状态

| 条目 | 当前状态 |
| --- | --- |
| Accordion | 已实现 |
| Alert | 已实现 |
| Alert Dialog | 已实现 |
| Aspect Ratio | 已实现 |
| Attachment | 已实现 |
| Avatar | 已实现 |
| Badge | 已实现 |
| Breadcrumb | 已实现 |
| Bubble | 已实现 |
| Button | 已实现 |
| Button Group | 已实现 |
| Calendar | 已实现 |
| Card | 已实现 |
| Carousel | 已实现 |
| Chart | 已实现 |
| Checkbox | 已实现 |
| Code Block | 已实现 |
| Collapsible | 已实现 |
| Combobox | 已实现 |
| Command | 已实现 |
| Context Menu | 已实现 |
| Data Table | 已实现 |
| Date Picker | 已实现 |
| Dialog | 已实现 |
| Direction | 已实现 |
| Drawer | 已实现 |
| Dropdown Menu | 已实现 |
| Empty | 已实现 |
| Field | 已实现 |
| Hover Card | 已实现 |
| Input | 已实现 |
| Input Group | 已实现 |
| Input OTP | 已实现 |
| Item | 已实现 |
| Kbd | 已实现 |
| Label | 已实现 |
| Marker | 已实现 |
| Menubar | 已实现 |
| Message | 已实现 |
| Message Scroller | 已实现 |
| Native Select | 已实现 |
| Navigation Menu | 已实现 |
| Pagination | 已实现 |
| Popover | 已实现 |
| Progress | 已实现 |
| Questionnaire | 已实现 |
| Radio Group | 已实现 |
| Resizable | 已实现 |
| Scroll Area | 已实现 |
| Select | 已实现 |
| Separator | 已实现 |
| Sheet | 已实现 |
| Sidebar | 已实现 |
| Skeleton | 已实现 |
| Slider | 已实现 |
| Spinner | 已实现 |
| Switch | 已实现 |
| Table | 已实现 |
| Tabs | 已实现 |
| Textarea | 已实现 |
| Toast | 已实现 |
| Toggle | 已实现 |
| Toggle Group | 已实现 |
| Tooltip | 已实现 |
| Trace | 已实现 |
| Typography | 已实现 |

### AI Elements（21）逐项状态

| 条目 | 当前状态 |
| --- | --- |
| Chain of Thought | 已实现 |
| Chat | 已实现 |
| Checkpoint | 已实现 |
| Confirmation | 已实现 |
| Context | 已实现 |
| File Tree | 已实现 |
| Inline Citation | 已实现 |
| Message | 已实现 |
| Model Selector | 已实现 |
| Plan | 已实现 |
| Prompt Input | 已实现 |
| Queue | 已实现 |
| Reasoning | 已实现 |
| Sources | 已实现 |
| Stack Trace | 已实现 |
| Subagent | 已实现 |
| Suggestion | 已实现 |
| Task | 已实现 |
| Terminal | 已实现 |
| Test Results | 已实现 |
| Tool | 已实现 |
