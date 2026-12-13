# 生产应用实验室

在项目根目录运行 `corepack pnpm dev`，进入 `/#/patterns/1.3`。所有演示默认使用本地数据。浏览器存储只适合非敏感的试用内容。接入方负责分配账户作用域、清理本地副本、校验权限和服务端版本。

| 页面路径后缀 | 验证方法 | 边界 |
| --- | --- | --- |
| models | 追加条件并保存视图，跳至最后 100 条，双击修改，撤销、重做，再模拟冲突并重试 | Web Worker 按需生成一百万条模型，游标每页 100 行，导出最多两万行。导入仅更新已加载的 ID。重开页面恢复模拟数据 |
| arena | 启用两种模型，比较中断后续传与工具事件，勾选本机保存后刷新并检索 | 模拟请求故意重放首段。手动切换同源服务才会发送真实请求。工具请求仅展示，真实服务的费用由宿主提供 |
| runs | 运行到人工审批，刷新并批准或拒绝。模拟失败，重试后回放 | 通过 Web Locks 串行化本机演示的审批写入。生产宿主必须原子校验版本、节点、审批身份和幂等键 |
| prompt | 在两个文件间切换，用 Ctrl 或 Cmd + S 保存快照，预览版本，再打开另一标签页制造冲突 | 本地草稿和最近二十个快照。改写为本地样例 |
| monitor | 在双轴图横拖或移动两端滑块。查看阈值、异常行与对应时间点 | 模拟一天数据。预测采用最近三十个可用点的均值 |
| design | 选择主题、密度和配色，用 Tab 与方向键检查滑块和开关 | 检查常态、禁用、校验异常与加载。自动化不能取代人工读屏和真机输入验证 |

## Production API

The existing root exports are retained. Import the following opt-in modules from `wild-ui/production`. Load `wild-ui/styles.css` once. Keep credentials and execution policy on your server.

| API | 中文 | English |
| --- | --- | --- |
| StructuredQueryBuilder | 受控嵌套筛选，fields 定义可选字段，value 保存条件树 | Provide fields, a Group value and onChange. Validate external values with validGroup before rendering |
| FilterGroup / FilterSummary / QueryPreview | 组合条件、摘要和 JSON 预览 | Compose rules, a text summary and a JSON view separately |
| CursorSource | 每个表格实例独立管理缓存，切换账户时丢弃实例 | Provide fetchPage and a stable key including account, sort and filter. Call invalidate after writes, cancel on unmount |
| saveBatch / History | 逐行保存并返回成功和失败两组，历史记录接收不可变值 | Retry failures only. Resolve revision conflicts before retry. History holds immutable local snapshots |
| peaks | 在点数上限内保留时间顺序、首尾和局部极值 | Return samples in source order. Limit must be an integer of at least four |
| advance / position | 推进单步工作流并恢复事件位置 | Re-read authoritative events before each transition. Reuse the operation key on reconnect. Never authorize from browser state |
| messageJournal | 按账号、会话、消息增量写入 IndexedDB | Pass an account and thread ID. Supply revision zero for a new row. Writes return the next revision. Search uses a bounded cursor. Call clear to remove that thread |

```tsx
import { useState } from 'react'
import { Theme } from 'wild-ui'
import { StructuredQueryBuilder, type Group } from 'wild-ui/production'
import 'wild-ui/styles.css'

export function Filters(){
  const [value, onChange] = useState<Group>({join:'and', items:[]})
  return <Theme><StructuredQueryBuilder
    fields={[{key:'calls',label:'Calls',type:'number'}]}
    value={value} onChange={onChange}/></Theme>
}
```

## 现有接口扩展

- `ConfigForm.renderers` 按字段路径提供受控文本控件。只读、隐藏、私密和计算字段沿用原有草稿过滤。仅在已知旧版本时使用 `migrateDraft`。输入中延迟 300 ms 调用 `validateChange`，提交时仍须通过 `validate` 和服务端校验。
- `MatrixGrid.autoHeight` 按已渲染列的最大高度扩展，最高 320 px。Home 和 End 跳转行首、行尾，Ctrl 组合键跳至整表首尾。
- `createChatStream` 默认保持原有字符串流。可用 `onEvent` 获取用量和工具参数片段。仅在同源代理支持幂等重放时传入 `resume: {requestId, attempts: 1}`。每次生成使用新的请求 ID。代理需要为每个有效 SSE 事件分配稳定且唯一的 ID，同时支持 Idempotency-Key 与 Last-Event-ID。未携带 ID 的部分输出不会自动重发。
- `InsightChart` 的 axes 模式支持 `threshold` 与 `onBrush`。给触摸和键盘用户提供同等的范围选择器。

## 验证与回退

运行 `corepack pnpm run check`、`test:pack`、`test:browser`、`test:engines`、`test:visual --update-snapshots=none`、`test:metrics` 和 `test:hour`。性能脚本统计浏览器实际请求的 JS 重压缩后大小与二十次路由切换的合成 P95。正式验收另见 [人工清单](workspace-validation.md)。

`node scripts/pilot-build.mjs <试点根目录> <项目名>` 将已迁移的项目复制到独立目录，使用相邻项目已安装的依赖和本地 dist 构建。Huabu 使用 Next webpack。构建脚本仅适用于受信任的本机试点。独立构建、SSR 水合、真实路由和正式上线是不同的验证项。

如需回退，请恢复原锁文件与 1.2.0，移除 production 子路径和新增属性。1.2 的对话存储没有被迁移或覆盖。
