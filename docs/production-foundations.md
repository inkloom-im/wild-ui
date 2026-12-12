# Wild UI 生产接入 / Production foundations

交互页：`#/patterns/production-foundations`。先在真实路由局部引入 `Theme` 和 `wild-ui/styles.css`；不要全局替换项目已有控件。Theme 的颜色和触感独立，叠层默认挂到 Theme 内；跨容器可指定 `container`。业务权限、加载数据、翻页、排序与本地化仍由应用控制。

| API | 要点 |
| --- | --- |
| Button / IconButton | 原生 button；xs/sm/md/lg/icon-sm/icon/icon-lg；primary/secondary/quiet/outline/ghost/link/danger；loading & disabled；asChild 用一个会传递事件和 ref 的子元素，Route Link 保留真实链接语义；render 可覆盖元素。IconButton 必须有 aria-label。 |
| Input | 仅一个 input 节点，支持原生属性、ref 和 invalid；用 Field 做 label 和错误关联，用 InputGroup layout="inline" 和 Addon 做前后缀。 |
| NumberInput | 带 Wild UI 数字步进按键，支持 min/max/step、value/defaultValue、onValueChange、unit 和可本地化的 incrementLabel/decrementLabel。裸 Input type="number" 仍保留浏览器默认外观，避免影响旧消费者。 |
| Card | CardHeader/Title/Description/Content/Footer/Action 可省略；density normal/compact/flush；整张卡可用 render={<Link to="…" />}，不可再嵌套按钮或链接；有多项操作用 CardAction。 |
| Alert | 可选富文本 title、icon、actions；或直接组合 AlertTitle/Description/Icon/Action。toneLabel=false 隐藏内置徽标；lang 可选中英文默认文案，toneLabel 和 closeLabel 可传自定义翻译。announcement off/polite/assertive。 |
| Dialog | Root 支持 controlled/defaultOpen、disablePointerDismissal、disableEscapeDismissal；Content 支持 initialFocus/finalFocus/container、mobileLayout default/fullscreen/bottom、scrollBody；Header/Body/Footer 自由组合，--rw-dialog-section-gap / --rw-dialog-body-gap 可微调；按需放 Close，可用 render 替换。嵌套时每层有独立遮罩，仅最上层可交互，逐层关闭恢复原焦点。 |
| Toast | 原有 Provider 保留局部队列；应用级用一个 GlobalProvider 和一个 Viewport，toast 与 useToast 使用同一队列。id 相同更新而不重复堆叠；update、close、promise、timeout（0 不自动关闭）、actionProps、Viewport position 和 closeLabel。 |
| Select | 原生 Select 和 ThemedSelect 不变；新 SelectRoot + Trigger/Value/Content/Group/Label/Item/ItemText/Separator。用 items 提供稳定的值到标签映射；Item label 用于键盘按字搜索；Value children 是所选值的渲染函数。Popup style 和 positioner 可控制面板。 |
| Tabs | items 模式保留；新的 TabsList（给 aria-label）、TabsTrigger、TabsContent。orientation horizontal/vertical；默认按需挂载，keepMounted 在离开时保留表单。 |
| Textarea | 原生属性、ref，无额外节点；autoSize、minRows/maxRows、resize；maxLength 用原生限制，TextareaCount 的 value 应与受控输入一致，可用 format 翻译，输入法组合不截断内容。 |
| DataTable | responsive scroll/cards/collapse、responsiveBreakpoint（表容器 CSS 像素）；列 mobile primary/secondary/hidden；renderCard、cardActions、onRowClick/rowActionLabel；传稳定 getRowId，选择/排序/分页仍由应用管理，布局切换不会清空。 |

```tsx
import { Button, Field, Input, InputGroup, InputGroupAddon, Theme, Toast, toast } from 'wild-ui';
import 'wild-ui/styles.css';

<Theme scheme="dark" wildness="restrained">
  <Toast.GlobalProvider>
    <Field label="预算">{control =>
      <InputGroup layout="inline">
        <Input {...control} type="number" min={0} />
        <InputGroupAddon placement="end">USD</InputGroupAddon>
      </InputGroup>
    }</Field>
    <Button asChild variant="outline"><Link to="/tools">全部工具</Link></Button>
    <Button onClick={() => toast.success('已保存', { id: 'save' })}>保存</Button>
    <Toast.Viewport closeLabel="关闭通知" position="bottom-end" />
  </Toast.GlobalProvider>
</Theme>
```

## 响应式表格和数据状态

`responsive="cards"` 在容器宽度不超过 `responsiveBreakpoint` 时启用。卡片按当前列顺序显示，过滤已隐藏的列及标记为 `mobile: 'hidden'` 的字段。将操作列标为隐藏后，用 `cardActions` 提供卡片操作。使用 `onRowClick` 和 `rowActionLabel` 同时支持点击与键盘打开详情。自定义交互区域可以添加 `data-rw-ignore-row-click`。启用 `virtualized` 时保留表格滚动，避免挂载整批卡片。

`Empty` 可选 `variant="empty" | "no-match" | "error" | "forbidden"`，由组件提供图标与标题播报。省略 variant 时保持原有行为。DataTable 使用字符串状态文案时可传 `stateDescriptions` 增加说明，`emptyAction` 提供首次录入入口。无权访问时传 `error` 与 `errorVariant="forbidden"`，由业务决定是否提供下一步操作。

## 消费方验证

`pnpm run test:pack` 在临时目录中分别安装 React 18 和 19 及本地打包产物，执行 TypeScript、Vite、服务端渲染与 JSDOM 水合检查。检查覆盖链接事件、敏感值遮蔽和水合后按容器宽度切换卡片。React Hook Form 可以通过 `{...register(name)}` 使用裸输入。核对工具栏、列表和危险操作后，再逐条路由迁移。
