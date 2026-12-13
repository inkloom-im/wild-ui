# Wild UI 2.0 平台与协作

当前分支处于候选阶段。使用 Node 22 或 24，运行 `corepack pnpm install --frozen-lockfile`、`corepack pnpm run check` 和 `corepack pnpm dev`。访问 `/#/patterns/2.0`。如需在其他项目试装，先运行 `corepack pnpm pack --pack-destination <本地目录>`，在隔离的消费端安装生成的 .tgz 文件。公开 npm 版本仍以注册表为准。

## 模块边界

| 模块 | 责任 |
| --- | --- |
| wild-ui | 原有 270 个公开导出，包含表格、表单、图表、对话和编辑器 |
| wild-ui/v1 | 指向相同根模块，避免出现两份上下文 |
| wild-ui/production | [生产应用适配器与查询控件](production-13.md) |
| wild-ui/core | 不导入 React 的数据、版本、布局、主题定义。browserChannel 和 messageJournal 仅在浏览器调用读写操作 |
| wild-ui/platform | React 提供器、协作编辑器、搭建器与预览，重新导出 core |
| wild-ui/styles.css | 包含旧版变量与平台样式，也可以改用 styles.layered.css |

## 协作接入

```tsx
import { useMemo } from 'react'
import { WildProvider, SharedEditor, browserChannel } from 'wild-ui/platform'
import 'wild-ui/styles.css'

const valid = (v: unknown): v is string => typeof v === 'string' && v.length <= 100000

export function Notes({account, room, author}: {account: string, room: string, author: string}) {
  const channel = useMemo(() =>
    browserChannel(account, room, author, '', valid), [account, room, author])
  return <WildProvider system={{locale:'zh-CN', mode:'system'}}>
    <SharedEditor channel={channel} label="团队草稿"/>
  </WildProvider>
}
```

同一浏览器同源窗口可共享文档。浏览器适配器使用 Web Locks 和 localStorage。需要 HTTPS 或 localhost，私密材料请使用经过鉴权的独立服务。账户和房间共同组成存储键。退出登录时应用负责销毁订阅并按自身策略清理数据。演示不会把文本传到云端。

`useSharedDocument` 接收稳定的 Channel 对象。实例更换后旧文档立即隐藏，失效的读取会被丢弃。基础版本、编辑草稿和冲突副本分别保留。读写异常时本页草稿仍在内存中。未确认保存前离开页面可能丢失草稿。

文本编辑器停笔 650 毫秒后同步，输入法组合阶段不提交。双方各有一次连续改动且范围不重叠时自动合并。复杂编辑可能要求手工选择。处理冲突时“保留草稿”会停用自动同步，检查差异后再手工保存。若在请求返回前继续输入，返回值只推进基础版本，更新的草稿仍然可见。

### Remote service contract

For different accounts or machines, supply a stable `networkChannel('/api/rooms/team', valid)` or a custom Channel. The package does not include a hosted workspace service.

- GET returns a JSON revision with a nonnegative integer version, a validated value and a server-assigned author.
- PUT sends a JSON object with value and a quoted If-Match version. The server authorizes room access, validates the body and updates atomically. Success returns the next revision. A stale version returns HTTP 412 and the latest revision.
- GET on the endpoint followed by /events opens EventSource. A notification or reconnect triggers a fresh read. The browser treats the event as an invalidation.
- Servers own authentication, CSRF protection, rate limits, data retention, audit and permission changes. Do not put credentials in document state or URLs.

## 插件与模板

```tsx
import { useState } from 'react'
import {
  createRegistry, StudioBuilder, WildProvider, type Plugin, type Blueprint
} from 'wild-ui/platform'

const registry = createRegistry<Plugin>([{
  kind: 'note', version: 1, label: '说明',
  fields: [{key: 'body', label: '正文', initial: 'Hello'}],
  render: ({block}) => <p>{block.settings.body}</p>
}])

export function Builder(){
  const [value,onChange] = useState<Blueprint>({
    schema: 2, title: '周报', blocks: [registry.make('note','intro')]
  })
  return <WildProvider><StudioBuilder {...{registry,value,onChange}}/></WildProvider>
}
```

- 插件由应用本地注册，导入文件只包含数据。注册函数和渲染器应来自受信任的包。React 错误边界用于隔离客户端渲染故障，不能隔离不受信任的可执行代码。
- 只读展示使用 BlueprintView。每份布局最多 48 个区块，每个插件最多 32 个字段。限制字段、长度与选项，拒绝未知插件、重复 ID 和未来版本。加载旧数据时先调用 registry.parse，并实现插件的 migrate 函数。
- 使用 Blueprint.schema 区分布局格式，使用 Block.version 区分单个插件的配置格式。布局共享采用文档级版本冲突提示，覆盖前可对比两份 JSON。
- 示例模板包含服务概览、写作工作台和周报。拖动或使用上移、下移按钮更改区块顺序。选择通栏后在空间允许时占据两列。导入和模板切换只影响本地草稿，明确保存后才会同步。

## 主题、迁移与回退

WildProvider 接受 light、dark 两组 ThemeConfig，以及 locale、mode、density、motion 和 wildness。子提供器继承未指定的设置。品牌色使用六位十六进制，圆角取 0 到 24，阴影取 0 到 10。组件仍可读取旧的 --rw-* 变量。新样式可使用 --rw-color-surface、--rw-color-text、--rw-color-action、--rw-space-section 和 --rw-elevation-panel。

使用 `wild-ui changes` 审查根入口相对 1.2.0 的公开属性变化。新增子路径由打包消费者测试覆盖。旧应用无需迁移数据即可回退，详情见 [迁移说明](../MIGRATION.md)。

## 发布前检查

运行 check、test:pack、test:browser、test:engines、test:visual、test:metrics 和 test:hour。视觉截图依赖系统、字体和浏览器版本。保持已有视觉基线，避免用批量重建截图掩盖失败。若端口冲突，长测可通过 WILD_SOAK_PORT 选择本机端口。

按 [人工验收表](workspace-validation.md) 逐项记录实测结果。额外检查中文输入法组合字符、软键盘覆盖、手指拖动替代操作、读屏播报冲突和焦点恢复。未完成的人工检查保留为空。正式发布需另行确认。
