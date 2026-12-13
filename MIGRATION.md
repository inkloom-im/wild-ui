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
