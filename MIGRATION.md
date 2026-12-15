# Wild UI 2.1

从 2.0.0 升级时保持现有导入方式和样式入口。新选项均可省略。组件库继续支持 React 18 和 19。根入口和 `wild-ui/v1` 使用同一实现。

## 受控输入框

以下三个回调用于独立 `Composer`。内置 `AIChat` 沿用自己的会话生命周期。

| 属性 | 何时触发 | 宿主如何处理 |
| --- | --- | --- |
| `onEnqueue(draft)` | 忙时点击排队或按 Enter | 记录文本、引用与附件的快照。接受后通过 `onChange` 对应的状态清空输入，错误或等待澄清时暂停派发 |
| `onInterruptRequest(draft)` | 忙时明确点击插话 | 先确认，取消时保留原稿。确认后停止旧任务，收到停止回执才能发出新请求 |
| `onCommandSelect(command, draft)` | 选中斜杠菜单项 | 同步返回 true 表示已处理并保留原输入。返回 false 时照常插入模板。该操作本身不会发送 |

未配置排队时，忙时 Enter 没有发送行为。Shift+Enter 换行，输入法确认、菜单选择优先于发送。`sendDisabled` 禁止发送、排队与插话，仍能停止。`disabled` 禁止全部交互。应用沿用自己的引用映射、附件校验、重试策略与持久化。队列、停止和插话分开触发。

## 预览与退出保护

给文本或代码 `DiffView` 传入 `readOnly` 即可只看差异。保留行内和并排切换，隐藏所有决定及合并结果，也不会触发 `onReviewChange`。应用继续用自己的稳定操作标识确认写入。`changes` 字段对照的用法不变。

`Dialog.Root` 与 `Drawer.Root` 在 `onOpenChange` 中可检查关闭原因。需确认时同步调用 `event.cancel()`，再展示 `AlertDialog`。示例将初始焦点放在继续编辑，取消后回到输入框，保存期间保持父窗口打开。`/#/patterns/2.1` 也演示了局部主题、键盘交互与窄屏布局。

## 验收与回退

用 `wild-ui changes` 查看相对于 2.0.0 的变更。先用单个受控输入区或只读预览试接。回退时移除新属性，恢复原预览与队列宿主，再恢复原版本与锁文件。没有存储格式迁移。

# Wild UI 2.0

已有应用可保留 `wild-ui` 根入口和任一现有样式入口。需要显式标记旧导入时可使用 `wild-ui/v1`，该别名与根入口引用同一模块。旧版 Theme、DesignProvider 和 LocaleProvider 仍有效。仅在需要协作或布局搭建的页面引入 `wild-ui/platform`，用 WildProvider 统一管理上下文。

不依赖 React 的数据、协作与配置逻辑可以直接从 `wild-ui/core` 引入。工作空间持久化使用独立命名空间，旧草稿不会被转换。注册插件前先校验数据版本与可迁移范围，详见 [平台契约](docs/platform.md)。回退时关闭新入口并恢复之前的锁文件与主题组合。升级时安装 `wild-ui@2.0.0`，锁定版本并在真实页面验收。

# Wild UI 1.3

原有根入口和 CSS 导入保留。生产应用能力通过 `wild-ui/production` 单独导入。先阅读 [适配器契约和迁移说明](docs/production-13.md)，再运行 `wild-ui changes` 审查类型变化。保留已有 QueryBuilder 数据结构，新 StructuredQueryBuilder 使用独立的 Group 结构。应用必须显式提供支持幂等重放的后端才能启用流式续传。

# Wild UI 1.2

## 从 1.1.0 升级

运行 `npx wild-ui@1.2.0 upgrade --dry-run` 核对版本，改动清单后用项目自己的包管理器刷新锁文件。保留 1.1.0 的全部 231 个运行时导出。检查业务代码中针对 Density 的穷尽分支，新增 `spacious`。无参 `useDensity()` 继续返回 compact 或 comfortable，使用 `useDensity(true)` 读取三种密度。旧的 DataGrid、ChatWorkspace 和 AgentStudio 路径仍是默认设置。

### 表格与表单

- 只有显式启用 `DataGrid matrix` 或 `MatrixGrid` 才切换为双轴窗口。列提供 read，能写的列另给纯函数 edit。行高由 rowHeight 计算，范围 44–320 px。冻结区按视口裁剪。按主键保持唯一且无环的父子关系。选区最多写入一万行。服务端提交须按版本校验并原子拒绝过期批次，冲突后先比较再重试。删除和移动由宿主确认与授权。
- 表单表达式只能引用已在前面注册的字段。条件依赖、计算与联动不能执行任意脚本。生成的 TSX 仍需宿主提供 onSubmit，可传入 loadOptions 和 validate。自定义字段规则放在 JSON Schema 的 x-wild 扩展中，使用 `formSchema(schema)` 恢复。
- RHF 可以通过 Controller 的 render 把 field 传给 Input 或 Textarea，把 field.ref 传至原生控件。使用 Zod 的 safeParseAsync 将 issues[0].path.join('.') 和 message 映射到 ConfigForm.validate 的 key 和 message。服务端保留独立校验。

### 对话、工作流和文档

- `ChatWorkspace enhanced` 启用新交互。传入 `indexedChatStorage(accountScope)` 时必须隔离用户和项目。数据库保存在浏览器，换账号时卸载旧会话。不同标签页写入时检查修订号，覆盖前要向用户展示冲突。不要把访问密钥、隐私信息或内部推理写入示例。
- 同源服务器适配器分别处理 /api/chat/completions 与 /api/messages 的 SSE。用户主动切换到代理模式后才发送。流中断时，只有后端支持按前缀续写才提供 resume。应用负责转写、媒体上传、费用、真实模型和会话删除。
- `AgentStudio advanced` 支持 {{0}} 引用第一个上游输出，{{iteration}} 表示当前迭代。图最多 100 个节点，单节点最多循环 20 次。断点暂停整个执行层，调试仅运行所选节点，缺失输入取空串。审批回调需交由服务端记账，执行器须响应 AbortSignal。仅为幂等操作开启重试。不要自动信任外部传入的流程配置。
- 代码编辑器按需加载 CodeMirror，默认 Tab 缩进，Esc 后按 Tab 可离开。写作工具接收 Markdown 字符串，上传回调应返回可信图片地址。编辑器的保存逻辑由宿主提供，布局存储只包含文件标识和面板状态。ArtifactPreview 的 HTML 使用受限 iframe，禁止脚本和第三方请求。
- 使用根样式或 layered 入口时已包含新样式。按层拆入时顺序为 base、advanced、suite。CodeMirror、KaTeX、Mermaid、二维码模块增加了安装依赖，实际传输按页面使用而定，参考页中的 gzip 只统计单个转译后的源码模块。

### 迁移对照

| 来源 | 迁移方式 | 验收重点 |
| --- | --- | --- |
| shadcn/ui | 先用 `audit` 检查显式导入，逐个将 Button、Input、Card 切至根导出，保留上层业务适配器 | 路由按钮用 asChild，最终只有一个 a。Card.render 传入 li 时保留列表结构 |
| Radix UI | Dialog.Root、Trigger、Content、Title、Description、Close 逐一替换，嵌套弹窗用 finalFocus 指向正确触发器 | 关闭拦截、焦点恢复、Esc、键盘顺序及本地化 |
| Ant Design | Button 的 type 改为 variant，htmlType 改为 type，icon 改为子元素。先局部替换并保留既有 ConfigProvider | 禁用、焦点、弹层容器和受控状态 |
| Tailwind CSS | 先导入 wild-ui/styles.layered.css，再导入应用 utilities。不要重复加载完整样式 | 预设层级、暗色模式和作用域 |
| Next.js | 根布局导入一次样式，交互入口使用 use client，浏览器存储放到挂载后读取 | 首屏 SSR、流式水合与客户端导航 |
| React Router | 在根路由加载样式，Link 放在 Button asChild 内，表单提交按钮显式设置 type | 真实链接、刷新、键盘和回退 |
| React 18 / 19 | 只保留一份 React，匹配 react-dom 与类型包 | 用实际 tarball 跑类型检查和消费者构建 |

### 回退

先关闭新增可选属性，再还原依赖、样式入口和锁文件。保留新版本的本机草稿供用户导出，避免旧版本误写新版键。试点应用各自回退自己的迁移提交，组件库发布不触发业务部署。

# Wild UI 1.1

## 从 1.0.0 升级

1. 在应用目录运行 `npx wild-ui@1.1.0 upgrade` 查看声明差异，显式传入 `--write` 才更新 package.json。该命令仅接受单个常规版本声明，可保留 ^ 或 ~ 前缀。随后使用项目原有包管理器安装并检查锁文件。
2. 完整 CSS 与分层入口继续可用。独立样式按 base、advanced、suite 顺序加载。主题预设、虚拟编辑和新图表按需启用。回退时恢复原有依赖和锁文件，移除新组件及对应的单独样式。
3. `DataGrid virtualized` 使用固定行高和不可变数据。保证 id 唯一，编辑器必须返回新对象。提交失败应拒绝 Promise。列合并和树形行继续使用默认模式。服务端根据 page、pageSize、search、sorts、groups 和 hidden 返回当前页与总数。个人视图使用独立的 storageKey，切换账号时更换 key。
4. `ImportPreview` 在本地处理 UTF-8 CSV、TSV 和 XLSX 的 sheet1。文件上限 4 MiB，工作表及共享字符串解压上限合计 8 MiB，最多十万个单元格。公式只读取缓存值。旧 .xls、其他工作表和日期样式转换由调用方处理。
5. `ConfigForm` 的字段路径最多六级，数组项为 id、value 对象。支持对象、文本、枚举、数值、日期和列表的 JSON Schema 子集。计算字段为前序两字段的乘积。导入外部定义前须在宿主校验业务规则、权限和敏感字段标记。
6. 工作流为有向无环图，单节点循环上限 20 次。审批只是界面交互。宿主负责服务端鉴权、操作幂等和响应 AbortSignal。文件及会话示例只演示前端状态，生产环境请另接持久化服务。
7. `Chart` 和 `AnalyticsChart` 可复用 spec。箱线图每行依次提供最小值、下四分位数、中位数、上四分位数和最大值。甘特图提供起止数值，树图使用 group，桑基图使用 label 和 to 表示两端。导出仅包含当前范围。

## Wild UI 1.0

## 从 0.x 升级

在独立分支锁定 `wild-ui@1.0.0`，保留 React 18.2 或 React 19。原有包根导入、Theme、LocaleProvider 和完整样式入口继续可用。使用旧版私有路径的项目，先运行 `pnpm exec wild-ui doctor` 和 `pnpm exec wild-ui migrate Button Card --dry-run`。诊断显示当前声明和已安装的 CLI 版本，不请求网络。升级前保留应用的依赖锁文件与旧主题。

```tsx
import { Theme } from 'wild-ui/components/theme';
import { Button } from 'wild-ui/components/button';
import 'wild-ui/base.css';

export function ModelsLink() {
  return <Theme><Button variant="outline" asChild><a href="/models">模型列表</a></Button></Theme>;
}
```

使用新组件时加上 `import 'wild-ui/advanced.css'`，或全程只用 `wild-ui/styles.css`。新组件可按 `wild-ui/components/advanced/grid`、`forms`、`agent`、`plots` 和 `workspace` 的模块路径导入。Tailwind v4 应用也可单独引入 wild-ui/styles.layered.css，并在 utilities 前声明 wild-ui 层，不再同时加载其他样式入口。新入口为 ESM。Next.js 的交互组件放在客户端边界内。

## 在真实项目中替换

Rex AI Tools 的后台表格可以先保留现有 AdminDataTable。用带 label 的 Table 包装器替代旧 Table，TableHeader 映射到 Table.Head，TableHead 映射到 Table.HeaderCell，Body、Row、Cell 使用同名成员。待验证后再迁移到 DataTable，将 rowKey 映射为 getRowId，mobilePrimary 和 mobileHidden 映射为列属性 mobile 的 primary 和 hidden，操作列由 cardActions 承接。独立按钮保留 ref 与真实链接。使用 Input 和 Textarea 时保留外层 label 及其 htmlFor，避免嵌套。

从源码根目录运行 `pnpm run build` 后执行 `pnpm run test:adoption ../rex-ai-tools/frontend`。该可选检查在内存中把主站源文件的 Table 导入指向 1.0，执行服务端渲染。不修改主站或连接业务后端。生产路由仍需应用方自行选择上线范围。

```tsx
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Input } from 'wild-ui';

const model = z.object({ name: z.string().trim().min(1) });
export function Editor({ save }: { save: (v: z.infer<typeof model>) => Promise<void> }) {
  const { register, handleSubmit, setError, formState } = useForm<z.infer<typeof model>>();
  return <form onSubmit={handleSubmit(async values => {
    const parsed = model.safeParse(values);
    if (parsed.success) await save(parsed.data);
    else setError('name', { message: parsed.error.issues[0].message });
  })}>
    <label htmlFor="model">名称</label>
    <Input id="model" {...register('name')} invalid={!!formState.errors.name} aria-describedby="name-error"/>
    <span id="name-error" role="alert">{formState.errors.name?.message}</span>
    <Button type="submit" loading={formState.isSubmitting}>保存</Button>
  </form>;
}
```

## 交互约定

本地运行 `pnpm dev`，进入 `#/patterns/v1`。API 索引和 MCP 的 get_component 提供参数，get_recipe 可查询 management、workspace 和 agents 的组合示例。模板可用 `pnpm exec wild-ui init portal next` 或 `pnpm exec wild-ui init portal router` 生成，再在新目录安装依赖。

- **数据**。DataGrid 用于本地可编辑数据，要求唯一稳定的 id、无环 parentId、返回新对象的 edit 函数。只读列可启用 merge 和 span。首次点击表头升序，第二次降序，第三次移除；顺序决定优先级。Shift 选择范围，粘贴矩形 TSV，按整批回滚无效值。保存视图包含检索词、列显隐、排序和分组。接收外部新数组后编辑历史失效。大数据使用 DataTable 的 virtualized 或 ServerDataTable 分页。体验台的十万行走前者。
- **表单**。StepForm 的 validate 接收 AbortSignal，最后一步由宿主检查完整数据。草稿必须提供版本、显式序列化和恢复校验，按账号及记录划分 key，不能写入口令。FormList 可递归组合。SchemaBuilder 适用于文本、长文本、日期、数字和勾选字段。复杂联动继续用 SchemaForm 或自定义步骤。
- **任务**。AgentGraph 要求完整无环依赖，RunHistory 只回放已审核的快照。展示工具参数和输出前先脱敏。ConversationBranch 和 ContextManager 由宿主管理内容。ModelComparison 保留中断前文本，resume 仅适用于有续传能力的后端，应返回增量。体验台将 Birch 设置为模拟断流。AIChat 可用 visibleTurns 限制渲染轮数并按需加载历史，不改变发送上下文。分支、模板版本和文档快照默认存在内存中。授权、任务提交、计费和跨设备同步由宿主负责。
- **工作台**。DashboardPro 的修改在点击完成后才持久化，取消编辑会丢弃本次调整。AppLayout 的 storageKey 仅保存打开、固定和当前页 ID。FileManager 的目录路径用 / 分隔。SplitWorkspace 可用方向键、Home、End 和指针调整。
- **图表**。AnalyticsChart 使用非负有限值和唯一标签，双轴的副序列使用 secondary。图表为 SVG，交互可使用下方图例。导出保留当前窗口数据。实时刷新、选中项和时间窗口由宿主管理。
- **设计**。新旧模块共用纸面、陶瓷按键、边框和焦点变量。Figma 开发插件支持九个本地组件，支持绑定的编辑器可同步品牌色与圆角。修改品牌色后需再次核对文字对比度。

## 验收和回退

运行 `pnpm check`、`pnpm test:pack`、`pnpm test:browser`、`pnpm test:engines` 和 `pnpm test:visual`。Windows 截图基线使用 Chrome，PR 使用同一 Linux 环境比较基线和当前分支。执行 `pnpm test:soak` 会在本机预览构建结果，进行十批图表切换和共 1200 次长距离滚动。自动化无障碍扫描不等同于完整的 WCAG 人工认证。

应用回退时恢复此前的依赖和锁文件。若只需回到最近的候选版可锁定 `wild-ui@0.2.0-rc.4`，旧稳定版为 `0.1.0`。移除新增的引用后再回退。发布维护者若需回退 latest，先核对 npm 上旧包的完整性和当前标签，确认影响范围后再移动标签，保留已经发布的版本并用补丁版修复。上传成功但验证超时时只重跑验证。
