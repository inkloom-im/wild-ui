import * as UI from "../src";
import { useState, type ReactElement } from "react";
// Start each example with “  Name: props => ”. The reference viewer reads this same source as plain text.
export const examples:Record<string,(props:Record<string,string|boolean|number>)=>ReactElement>={
  LongPressMenu: props => <UI.LongPressMenu label="Options" items={[{id:"a",label:"Atlas"}]} onSelect={()=>{}} {...props}/>,
  KeyboardViewport: props => <UI.KeyboardViewport {...props}>Atlas</UI.KeyboardViewport>,
  InsightChart: props => <UI.InsightChart label="Latency" kind="gauge" data={[{id:"a",label:"Atlas",value:84}]} {...props}/>,
  DashboardStudio: props => <UI.DashboardStudio label="Traffic" data={[{id:"a",label:"Atlas",value:84}]} {...props}/>,
  CommandPalette: props => <UI.CommandPalette label="Commands" items={[{id:"a",label:"Atlas"}]} onSelect={()=>{}} {...props}/>,
  EditorWorkspace: props => <UI.EditorWorkspace initial={[{id:"a",name:"a.ts",folder:"src",text:""}]} onSave={async()=>{}} {...props}/>,
  WritingStudio: props => <UI.WritingStudio label="Draft" value="Atlas" onChange={()=>{}} {...props}/>,
  CodeEditor: props => <UI.CodeEditor label="Draft" value="Atlas" onChange={()=>{}} {...props}/>,


  RichMarkdown: props => <UI.RichMarkdown source="**Hello**" {...props}/>,
  ArtifactPreview: props => <UI.ArtifactPreview title="Preview" source="# Hello" {...props}/>,
  ChatSearch: props => {
    const [selected, setSelected] = useState("");
    const records: UI.ChatRecord[] = [{
      id: "docs", name: "Wild UI", group: "项目",
      entries: [{
        id: "install", question: "如何安装？", reply: "pnpm add wild-ui",
        status: "done", elapsed: 120,
      }],
    }];
    return (
      <div className="rw-pro-stack">
        <p>试试搜索「安装」。</p>
        <UI.ChatSearch records={records} onSelect={(_, id) => setSelected(id)} {...props} />
        <output>{records[0].entries.find(item => item.id === selected)?.reply}</output>
      </div>
    );
  },
  MessageActions: props => <UI.MessageActions text="Demo" {...props}/>,
  MessageThread: props => <UI.MessageThread items={["Draft"]} onReply={()=>{}} {...props}/>,
  BranchTree: props => {
    const [current, setCurrent] = useState("start");
    return (
      <UI.BranchTree
        entries={[
          { id: "start", question: "如何安装？", reply: "pnpm add wild-ui", status: "done", elapsed: 80 },
          { id: "next", parent: "start", question: "如何使用？", reply: "引入样式。", status: "done", elapsed: 120 },
        ]}
        current={current}
        onSelect={setCurrent}
        {...props}
      />
    );
  },
  ContextInspector: props => <UI.ContextInspector sources={[{label:"Instructions",tokens:42,included:true}]} {...props}/>,
  MemoryPanel: props => <UI.MemoryPanel items={["Use English"]} onChange={()=>{}} {...props}/>,
  PromptStudio: props => <UI.PromptStudio initial="Hi {{name}}" onApply={()=>{}} {...props}/>,
  ModelRouter: props => <UI.ModelRouter models={[{id:"a",label:"Atlas",policy:"Local"}]} value="a" onChange={()=>{}} {...props}/>,
  TokenBudget: props => <UI.TokenBudget tokens={42} limit={200} {...props}/>,
  ChatExport: props => <UI.ChatExport records={[]} {...props}/>,
  MultimodalComposer: props => <UI.MultimodalComposer onSend={async()=>{}} {...props}/>,

  FormStudio: props => <UI.FormStudio initial={[{key:"name",title:"Model",format:"text"}]} onSubmit={()=>{}} {...props}/>,

  VirtualThread: props => <UI.VirtualThread label="Demo" messages={[{id:"a"}]} render={r=>r.id} {...props}/>,
  MatrixGrid: props => <UI.MatrixGrid rows={[{id:"1"}]} columns={[{key:"id",label:"ID",read:r=>r.id}]} label="Demo" onChange={()=>{}} {...props}/>,
  TimePicker: props => <UI.TimePicker label="Demo" value="12:30" onChange={()=>{}} {...props}/>,
  DateTimePicker: props => <UI.DateTimePicker label="Demo" value="2026-12-13T12:30" onChange={()=>{}} {...props}/>,
  TreeSelect: props => <UI.TreeSelect label="Demo" items={[{id:"1",label:"Atlas"}]} value="" onChange={()=>{}} {...props}/>,
  MultiSelect: props => {
    const [selected, setSelected] = useState<string[]>([]);
    return (
      <UI.MultiSelect
        label="选择工作区"
        items={[{ id: "a", label: "Atlas" }, { id: "b", label: "Birch" }]}
        value={selected}
        onChange={setSelected}
        {...props}
      />
    );
  },
  ColorPicker: props => <UI.ColorPicker label="Demo" value="#af3422" onChange={()=>{}} {...props}/>,
  InputActions: props => <UI.InputActions label="Demo" password value="Atlas" onChange={()=>{}} {...props}/>,
  TagInput: props => {
    const [tags, setTags] = useState(["Atlas"]);
    return <UI.TagInput label="标签" value={tags} onChange={setTags} {...props} />;
  },
  Tour: props => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <UI.Button onClick={() => setOpen(true)}>开始导览</UI.Button>
        <UI.Tour
          open={open}
          onOpenChange={setOpen}
          steps={[
            { title: "预览", body: "在预览面板里试用组件。" },
            { title: "查看代码", body: "点 View Code，再复制完整示例。" },
          ]}
          {...props}
        />
      </>
    );
  },
  Watermark: props => <UI.Watermark text="Preview" {...props}><UI.Card>Example</UI.Card></UI.Watermark>,
  QRCode: props => <UI.QRCode label="Demo" value="Wild UI" {...props}/>,
  SplitButton: props => <UI.SplitButton label="Save" items={[{id:"1",label:"Copy"}]} onClick={()=>{}} onSelect={()=>{}} {...props}/>,
  AICanvas: props => <UI.AICanvas markdown="# Results" code="42" onChange={()=>{}} {...props}/>,
  AIChat: props => (
    <UI.AIChat
      assistant="Echo"
      empty="本地回显示例，不会调用模型。"
      suggestions={["你好，Wild UI！", "试试分段回复"]}
      stream={async function* ({ messages }) {
        yield "收到：";
        yield messages[messages.length - 1].content;
      }}
      {...props}
    />
  ),
  AIFeedback: props => <UI.AIFeedback onFeedback={()=>{}} onRegenerate={()=>{}} {...props}/>,
  Accordion: props => (
    <UI.Accordion items={[
      { value: "install", label: "如何安装？", content: <code>pnpm add wild-ui</code> },
      { value: "theme", label: "如何切换主题？", content: "把 Theme 的 scheme 设置为 dark。" },
    ]} {...props} />
  ),
  ActionSheet: props => {
    const [open, setOpen] = useState(false);
    const [format, setFormat] = useState("PNG");
    return (
      <>
        <UI.Button onClick={() => setOpen(true)}>导出格式：{format}</UI.Button>
        <UI.ActionSheet
          title="选择导出格式"
          open={open}
          onOpenChange={setOpen}
          items={[{ id: "PNG", label: "PNG" }, { id: "JPEG", label: "JPEG" }]}
          onSelect={setFormat}
          {...props}
        />
      </>
    );
  },
  AdvancedFilter: props => <UI.AdvancedFilter fields={[]} value={{match:"all",rules:[]}} onChange={()=>{}} {...props}/>,
  AgentGraph: props => {
    const [selected, setSelected] = useState("draft");
    return (
      <UI.AgentGraph
        nodes={[
          { id: "draft", title: "整理资料", state: "success" },
          { id: "review", title: "交叉检查", state: "running", depends: ["draft"] },
        ]}
        selected={selected}
        onSelect={setSelected}
        {...props}
      />
    );
  },
  AgentPanel: props => <UI.AgentPanel title="编辑助手" tasks={[{ id: "check", title: "检查引用", state: "running" }]} {...props} />,
  AgentStudio: props => <UI.AgentStudio initial={[{id:"a",title:"Start",input:"Demo",after:[],x:40,y:40,kind:"step"}]} execute={async()=>({text:"OK"})} {...props}/>,
  AgentWorkflow: props => <UI.AgentWorkflow steps={[{ id: "doc", title: "整理文档", state: "running" }]} {...props} />,
  Alert: props => <UI.Alert title="Demo" {...props}/>,
  AlertAction: props => <UI.AlertAction  {...props}>Demo</UI.AlertAction>,
  AlertDescription: props => <UI.AlertDescription  {...props}>Demo</UI.AlertDescription>,
  AlertDialog: props => <UI.AlertDialog.Root {...props}><UI.AlertDialog.Trigger>Open</UI.AlertDialog.Trigger><UI.AlertDialog.Content><UI.AlertDialog.Title>Demo</UI.AlertDialog.Title><UI.AlertDialog.Description>Settings</UI.AlertDialog.Description><UI.AlertDialog.Close>Close</UI.AlertDialog.Close></UI.AlertDialog.Content></UI.AlertDialog.Root>,
  AlertIcon: props => <UI.AlertIcon {...props}><UI.WildIcon name="warning" /></UI.AlertIcon>,
  AlertTitle: props => <UI.AlertTitle  {...props}>Demo</UI.AlertTitle>,
  AnalyticsChart: props => (
    <UI.AnalyticsChart kind="radar" label="模型对比" data={[
      { label: "写作", value: 90 },
      { label: "编程", value: 75 },
      { label: "推理", value: 86 },
    ]} {...props} />
  ),
  AnimatedNumber: props => <UI.AnimatedNumber value={1} {...props}/>,
  AppLayout: props => <UI.AppLayout title="Admin" pages={[{id:"a",label:"Home",content:"Dashboard"}]} {...props}/>,
  Artifact: props => <UI.Artifact part={{id:"a",type:"artifact",kind:"markdown",title:"Demo",version:1,content:"# Hi"}} {...props}/>,
  ArtifactFiles: props => <UI.ArtifactFiles initial={[{path:"demo.md",text:"# Hello"}]} {...props}/>,
  ArtifactWorkspace: props => <UI.ArtifactWorkspace initial={{markdown:"# Hello",code:"42"}} {...props}/>,
  AspectRatio: props => <UI.AspectRatio {...props}><UI.Card>16 : 9</UI.Card></UI.AspectRatio>,
  AssistantTurn: props => <UI.AssistantTurn markdown="Hello" {...props}/>,
  Attachment: props => <UI.Attachment items={[]} onAdd={()=>{}} onRemove={()=>{}} {...props}/>,
  AttachmentItem: props => <UI.AttachmentItem name="Demo" {...props}/>,
  AttachmentPreview: props => <UI.AttachmentPreview file={new File(["Hello"],"demo.txt",{type:"text/plain"})} {...props}/>,
  Avatar: props => <UI.Avatar name="Demo" initials="Demo" {...props}/>,
  Badge: props => <UI.Badge  {...props}>Demo</UI.Badge>,
  BottomSheet: props => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <UI.Button onClick={() => setOpen(true)}>查看导出详情</UI.Button>
        <UI.BottomSheet title="导出详情" open={open} onOpenChange={setOpen} {...props}>
          <p>画布 01 · PNG · 1920 × 1080</p>
        </UI.BottomSheet>
      </>
    );
  },
  BranchNavigator: props => {
    const [current, setCurrent] = useState("start");
    return (
      <UI.BranchNavigator
        entries={[
          { id: "start", question: "如何安装？", reply: "pnpm add wild-ui", status: "done", elapsed: 80 },
          { id: "next", parent: "start", question: "如何使用？", reply: "引入样式。", status: "done", elapsed: 120 },
        ]}
        current={current}
        onSelect={setCurrent}
        {...props}
      />
    );
  },
  Breadcrumb: props => <UI.Breadcrumb items={[{ id: "docs", label: "文档", href: "/docs" }, { id: "api", label: "API" }]} {...props} />,
  Bubble: props => <UI.Bubble author="Demo" {...props}>Demo</UI.Bubble>,
  BulkActions: props => <UI.BulkActions selectedCount={1} actions="Demo" {...props}/>,
  Button: props => {
    const [count, setCount] = useState(0);
    return (
      <UI.Button onClick={() => setCount(n => n + 1)} {...props}>
        点赞 · {count}
      </UI.Button>
    );
  },
  ButtonGroup: props => <UI.ButtonGroup {...props}><UI.Button>保存</UI.Button><UI.Button variant="secondary">取消</UI.Button></UI.ButtonGroup>,
  Calendar: props => <UI.Calendar  {...props}/>,
  Card: props => <UI.Card  {...props}>Demo</UI.Card>,
  CardAction: props => <UI.CardAction  {...props}>Demo</UI.CardAction>,
  CardContent: props => <UI.CardContent  {...props}>Demo</UI.CardContent>,
  CardDescription: props => <UI.CardDescription  {...props}>Demo</UI.CardDescription>,
  CardFooter: props => <UI.CardFooter  {...props}>Demo</UI.CardFooter>,
  CardHeader: props => <UI.CardHeader  {...props}>Demo</UI.CardHeader>,
  CardTitle: props => <UI.CardTitle  {...props}>Demo</UI.CardTitle>,
  Carousel: props => (
    <UI.Carousel label="工作区" slides={[
      { id: "a", label: "画布", content: <UI.Card>图片工作台</UI.Card> },
      { id: "b", label: "编辑器", content: <UI.Card>写作工作台</UI.Card> },
    ]} {...props} />
  ),
  Cascader: props => {
    const [value, setValue] = useState<string[]>([]);
    return (
      <UI.Cascader
        label="目录"
        nodes={[{
          id: "docs", label: "文档",
          children: [{ id: "start", label: "快速入门" }, { id: "api", label: "API" }],
        }]}
        value={value}
        onChange={setValue}
        {...props}
      />
    );
  },
  ChainOfThought: props => <UI.ChainOfThought title="Demo" events={[]} {...props}/>,
  Chart: props => <UI.Chart label="Demo" data={[{id:"a",label:"A",value:30}]} {...props}/>,
  Chat: props => <UI.Chat composer="Demo" {...props}/>,
  ChatWorkspace: props => <UI.ChatWorkspace initial={[{id:"demo",group:"Team",name:"Demo",entries:[]}]} stream={async function*(){yield "Hello"}} {...props}/>,
  Checkbox: props => <UI.Checkbox label="Demo" {...props}/>,
  Checkpoint: props => <UI.Checkpoint title="Demo" impact="Demo" onRestore={()=>{}} {...props}/>,
  CitationReader: props => (
    <UI.CitationReader items={[{
      id: "docs", title: "快速入门", source: "在应用入口加载一次样式文件。", quote: "加载一次",
    }]} {...props} />
  ),
  CodeBlock: props => <UI.CodeBlock label="Demo" code="Demo" {...props}/>,
  Collapsible: props => (
    <UI.Collapsible.Root {...props}>
      <UI.Collapsible.Trigger>查看修改记录</UI.Collapsible.Trigger>
      <UI.Collapsible.Panel>增加搜索、多选与空状态示例。</UI.Collapsible.Panel>
    </UI.Collapsible.Root>
  ),
  Combobox: props => (
    <UI.Combobox.Root items={["Atlas", "Birch", "Cedar"]} {...props}>
      <UI.Combobox.Input aria-label="查找模型" placeholder="输入模型名" />
      <UI.Combobox.Content>
        <UI.Combobox.Empty>没有匹配的模型</UI.Combobox.Empty>
        <UI.Combobox.List>
          {(name: string) => (
            <UI.Combobox.Item key={name} value={name}>{name}</UI.Combobox.Item>
          )}
        </UI.Combobox.List>
      </UI.Combobox.Content>
    </UI.Combobox.Root>
  ),
  Command: props => {
    const [action, setAction] = useState("");
    return (
      <div className="rw-pro-row">
        <UI.Command
          label="项目命令"
          items={[{ id: "new", label: "新建项目" }, { id: "open", label: "打开项目" }]}
          onSelect={item => setAction(item.label)}
          {...props}
        />
        <output>{action}</output>
      </div>
    );
  },
  ComparisonReader: props => <UI.ComparisonReader results={[]} {...props}/>,
  Composer: props => {
    const [draft, setDraft] = useState<UI.ComposerDraft>({ text: "" });
    const [last, setLast] = useState("");
    return (
      <div className="rw-pro-stack">
        <UI.Composer
          value={draft}
          onChange={setDraft}
          onSend={value => {
            setLast(value.text);
            setDraft({ text: "" });
          }}
          {...props}
        />
        {last && <output>本地预览：{last}</output>}
      </div>
    );
  },
  ConfigForm: props => <UI.ConfigForm fields={[]} onSubmit={()=>{}} {...props}/>,
  Confirmation: props => <UI.Confirmation title="Demo" onDecision={()=>{}} {...props}>Demo</UI.Confirmation>,
  Context: props => <UI.Context usedTokens={22} maxTokens={80} {...props}/>,
  ContextManager: props => <UI.ContextManager items={[]} selected={[]} budget={1} onChange={()=>{}} {...props}/>,
  ContextMenu: props => (
    <UI.ContextMenu.Root {...props}>
      <UI.ContextMenu.Trigger>右键查看选项</UI.ContextMenu.Trigger>
      <UI.ContextMenu.Content>
        <UI.ContextMenu.Item>重命名</UI.ContextMenu.Item>
        <UI.ContextMenu.Item>复制</UI.ContextMenu.Item>
      </UI.ContextMenu.Content>
    </UI.ContextMenu.Root>
  ),
  ContextWindow: props => <UI.ContextWindow used={60} capacity={120} policy="recent" onChange={()=>{}} {...props}/>,
  ConversationArchive: props => <UI.ConversationArchive scope="demo:archive" snapshot={()=>({title:"Draft",content:"Demo",search:"Demo"})} onOpen={()=>{}} validate={(x):x is string=>typeof x==="string"} {...props}/>,
  ConversationBranch: props => <UI.ConversationBranch points={[]} current="Demo" onSelect={()=>{}} onFork={()=>{}} {...props}/>,
  ConversationHistory: props => <UI.ConversationHistory items={[]} current="Demo" onSelect={()=>{}} onCreate={()=>{}} onRename={()=>{}} onDelete={()=>{}} {...props}/>,
  ConversationSidebar: props => <UI.ConversationSidebar items={[]} current="Demo" select={()=>{}} onChange={()=>{}} {...props}/>,
  Dashboard: props => (
    <UI.Dashboard
      items={[{ id: "tasks", title: "任务进度", content: <UI.Progress label="已完成" value={68} /> }]}
      editable={false}
      onChange={() => {}}
      {...props}
    />
  ),
  DashboardPro: props => <UI.DashboardPro widgets={[]} storageKey="demo:DashboardPro" {...props}/>,
  DataGrid: props => <UI.DataGrid rows={[{id:"1",name:"Atlas"}]} label="Demo" columns={[{key:"name",label:"Name"}]} onChange={()=>{}} {...props}/>,
  DataTable: props => <UI.DataTable caption="Models" rows={[{id:"1"}]} columns={[{id:"id",header:"ID",cell:r=>r.id}]} getRowId={r=>r.id} {...props}/>,
  DataTableColumnSettings: props => {
    const rows = [
      { id: "atlas", model: "Atlas", family: "对话", status: "在线" },
      { id: "birch", model: "Birch", family: "图像", status: "维护中" },
    ];
    const columns: UI.DataTableColumn<typeof rows[number]>[] = [
      { id: "model", header: "模型", rowHeader: true, cell: row => row.model },
      { id: "family", header: "用途", cell: row => row.family },
      { id: "status", header: "状态", cell: row => row.status },
    ];
    const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
    const [order, setOrder] = useState<readonly string[]>([]);
    return (
      <div className="rw-pro-stack">
        <div className="rw-pro-row">
          <UI.DataTableColumnSettings
            columns={columns}
            hiddenColumnIds={hidden}
            onHiddenColumnIdsChange={setHidden}
            columnOrder={order}
            onColumnOrderChange={setOrder}
            onReset={() => { setHidden(new Set()); setOrder([]); }}
            {...props}
          />
        </div>
        <UI.DataTable caption="示例模型" rows={rows} columns={columns} getRowId={row => row.id}
          hiddenColumnIds={hidden} columnOrder={order} />
      </div>
    );
  },
  DataTablePro: props => <UI.DataTablePro caption="Models" rows={[{id:"1"}]} columns={[{id:"id",header:"ID",cell:r=>r.id}]} getRowId={r=>r.id} groupBy={()=>"Demo"} groupLabel="Demo" {...props}/>,
  DatePicker: props => <UI.DatePicker label="Demo" value={null} onValueChange={()=>{}} {...props}/>,
  DateRangePicker: props => <UI.DateRangePicker label="Demo" value={null} onValueChange={()=>{}} {...props}/>,
  DescriptionList: props => <UI.DescriptionList items={[{ label: "工作区", value: "Atlas" }, { label: "成员", value: 5 }]} {...props} />,
  DesignProvider: props => <UI.DesignProvider palette="forest" {...props}>Demo</UI.DesignProvider>,
  Dialog: props => (
    <UI.Dialog.Root {...props}>
      <UI.Dialog.Trigger>查看草稿</UI.Dialog.Trigger>
      <UI.Dialog.Content>
        <UI.Dialog.Title>项目周报</UI.Dialog.Title>
        <UI.Dialog.Description>草稿仅保存在当前工作区。</UI.Dialog.Description>
        <UI.Dialog.Close>关闭</UI.Dialog.Close>
      </UI.Dialog.Content>
    </UI.Dialog.Root>
  ),
  DiffView: props => <UI.DiffView before="Draft" after="Final" kind="text" {...props}/>,
  Direction: props => <UI.Direction direction="ltr" {...props}>Demo</UI.Direction>,
  DockLayout: props => <UI.DockLayout items={[]} {...props}/>,
  Drawer: props => <UI.Drawer.Root {...props}><UI.Drawer.Trigger>Open</UI.Drawer.Trigger><UI.Drawer.Content><UI.Drawer.Title>Demo</UI.Drawer.Title><UI.Drawer.Description>Settings</UI.Drawer.Description><UI.Drawer.Close>Close</UI.Drawer.Close></UI.Drawer.Content></UI.Drawer.Root>,
  DropdownMenu: props => (
    <UI.DropdownMenu.Root {...props}>
      <UI.DropdownMenu.Trigger>导出格式</UI.DropdownMenu.Trigger>
      <UI.DropdownMenu.Content>
        <UI.DropdownMenu.Item>Markdown</UI.DropdownMenu.Item>
        <UI.DropdownMenu.Item>JSON</UI.DropdownMenu.Item>
      </UI.DropdownMenu.Content>
    </UI.DropdownMenu.Root>
  ),
  Empty: props => <UI.Empty title="Demo" {...props}/>,
  Field: props => <UI.Field label="Demo" {...props}>{p=><UI.Input {...p}/>}</UI.Field>,
  FileManager: props => <UI.FileManager folders={[]} files={[]} onChange={()=>{}} {...props}/>,
  FilePicker: props => <UI.FilePicker onSelect={()=>{}} {...props}/>,
  FileTree: props => {
    const [selected, setSelected] = useState("intro");
    return (
      <UI.FileTree
        nodes={[{
          id: "docs", kind: "folder", label: "docs", children: [
            { id: "intro", kind: "file", label: "intro.md" },
            { id: "usage", kind: "file", label: "usage.md" },
          ],
        }]}
        defaultExpanded={["docs"]}
        selectedId={selected}
        onSelect={file => setSelected(file.id)}
        {...props}
      />
    );
  },
  FilterBar: props => <UI.FilterBar {...props}><UI.Input type="search" aria-label="筛选项目" placeholder="筛选项目" /></UI.FilterBar>,
  FloatingActionButton: props => <UI.FloatingActionButton label="Demo" onClick={()=>{}} {...props}/>,
  Form: props => {
    const [saved, setSaved] = useState("");
    return (
      <UI.Form onSubmit={data => setSaved(String(data.get("name")))} {...props}>
        <UI.FormField name="name" required label="项目名称">
          {field => <UI.Input {...field} />}
        </UI.FormField>
        <UI.Button type="submit">保存</UI.Button>
        {saved && <output>已保存：{saved}</output>}
      </UI.Form>
    );
  },
  FormDesigner: props => <UI.FormDesigner fields={[]} onChange={()=>{}} {...props}/>,
  FormField: props => <UI.Form onSubmit={()=>{}}><UI.FormField name="demo" label="Demo" {...props}>{p=><UI.Input {...p}/>}</UI.FormField></UI.Form>,
  FormList: props => <UI.FormList label="Models" items={["Atlas"]} identify={x=>x} create={()=>"New"} render={x=>x} onChange={()=>{}} {...props}/>,
  FormSection: props => <UI.FormSection title="Demo" {...props}/>,
  GenerativeUI: props => <UI.GenerativeUI value={[{type:"metric",label:"Usage",value:25}]} {...props}/>,
  HoverCard: props => (
    <UI.HoverCard.Root {...props}>
      <UI.HoverCard.Trigger>Atlas</UI.HoverCard.Trigger>
      <UI.HoverCard.Content>Atlas · 写作助手</UI.HoverCard.Content>
    </UI.HoverCard.Root>
  ),
  IconButton: props => <UI.IconButton aria-label="Add" {...props}>Demo</UI.IconButton>,
  ImageViewer: props => <UI.ImageViewer images={[{src:"data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22%3E%3C/svg%3E",alt:"Empty"}]} {...props}/>,
  ImportPreview: props => <UI.ImportPreview fields={[]} onImport={()=>{}} {...props}/>,
  InfiniteScroll: props => <UI.InfiniteScroll count={1} hasMore={false} load={async()=>{}} {...props}/>,
  InlineCitation: props => <UI.InlineCitation label="Demo" title="Demo" {...props}/>,
  Input: props => <UI.Input aria-label="Model" placeholder="Atlas" {...props}/>,
  InputGroup: props => <UI.InputGroup {...props}><UI.Input aria-label="工作区" /><UI.InputGroupAddon>.im</UI.InputGroupAddon></UI.InputGroup>,
  InputGroupAddon: props => <UI.InputGroup><UI.Input aria-label="工作区" /><UI.InputGroupAddon {...props}>.im</UI.InputGroupAddon></UI.InputGroup>,
  InputOTP: props => <UI.InputOTP label="Demo" {...props}/>,
  InteractivePlot: props => <UI.InteractivePlot label="Demo" spec={{kind:"trend",series:[{name:"A"}],rows:[{label:"A",values:[0]},{label:"B",values:[2]}]}} {...props}/>,
  Item: props => <UI.Item title="Demo" {...props}>Demo</UI.Item>,
  Kanban: props => <UI.Kanban columns={["Todo","Done"]} tasks={[]} onChange={()=>{}} {...props}/>,
  Kbd: props => <UI.Kbd  {...props}>Demo</UI.Kbd>,
  Label: props => <UI.Label  {...props}>Demo</UI.Label>,
  LocaleProvider: props => <UI.LocaleProvider locale="en-US" {...props}>Demo</UI.LocaleProvider>,
  Marker: props => <UI.Marker  {...props}>Demo</UI.Marker>,
  Menubar: props => (
    <UI.Menubar.Root aria-label="项目" {...props}>
      <UI.Menubar.Menu>
        <UI.Menubar.Trigger>文件</UI.Menubar.Trigger>
        <UI.Menubar.Content>
          <UI.Menubar.Item>新建</UI.Menubar.Item>
          <UI.Menubar.Item>打开</UI.Menubar.Item>
        </UI.Menubar.Content>
      </UI.Menubar.Menu>
    </UI.Menubar.Root>
  ),
  Message: props => <UI.Message role="assistant" {...props}>Demo</UI.Message>,
  MessageEditor: props => <UI.MessageEditor value="Demo" onSave={()=>{}} onCancel={()=>{}} {...props}/>,
  MessageList: props => (
    <UI.MessageList messages={[
      { id: "a", role: "user", content: "安装命令是什么？" },
      { id: "b", role: "assistant", content: <code>pnpm add wild-ui</code> },
    ]} {...props} />
  ),
  MessageNotice: props => <UI.MessageNotice title="Demo" {...props}>Demo</UI.MessageNotice>,
  MessageScroller: props => <UI.MessageScroller  {...props}>Demo</UI.MessageScroller>,
  MobileDataList: props => <UI.MobileDataList items={[{ id: "a", label: "Atlas" }]} render={item => item.label} label="模型" {...props} />,
  MobilePicker: props => {
    const [value, setValue] = useState("a");
    return (
      <UI.MobilePicker columns={[{
        label: "工作区", items: [{ id: "a", label: "Atlas" }, { id: "b", label: "Birch" }],
        value, onChange: setValue,
      }]} {...props} />
    );
  },
  ModelComparison: props => <UI.ModelComparison models={["A","B"]} prompt="Demo" stream={async function*(){yield "OK"}} {...props}/>,
  ModelSelector: props => {
    const [model, setModel] = useState<UI.ModelOption | null>(null);
    return (
      <UI.ModelSelector
        items={[
          { id: "a", label: "Atlas", capabilities: ["文本"] },
          { id: "b", label: "Birch", capabilities: ["图片"] },
        ]}
        value={model}
        onValueChange={setModel}
        {...props}
      />
    );
  },
  NativeSelect: props => (
    <UI.NativeSelect
      label="主题"
      name="theme"
      defaultValue="light"
      options={[{ value: "light", label: "浅色" }, { value: "dark", label: "深色" }]}
      {...props}
    />
  ),
  NavigationMenu: props => (
    <UI.NavigationMenu.Root aria-label="组件文档" {...props}>
      <UI.NavigationMenu.List>
        <UI.NavigationMenu.Item>
          <UI.NavigationMenu.Trigger>组件</UI.NavigationMenu.Trigger>
          <UI.NavigationMenu.Content>
            <UI.NavigationMenu.Link href="#/components/button">Button</UI.NavigationMenu.Link>
            <UI.NavigationMenu.Link href="#/components/input">Input</UI.NavigationMenu.Link>
          </UI.NavigationMenu.Content>
        </UI.NavigationMenu.Item>
      </UI.NavigationMenu.List>
      <UI.NavigationMenu.Popup />
    </UI.NavigationMenu.Root>
  ),
  NumberInput: props => <UI.NumberInput incrementLabel="Demo" decrementLabel="Demo" {...props}/>,
  Pagination: props => <UI.Pagination page={1} pageSize={10} total={32} onPageChange={()=>{}} {...props}/>,
  Plan: props => (
    <UI.Plan title="发布计划" steps={[
      { id: "a", title: "准备示例", state: "done" },
      { id: "b", title: "验证示例", state: "running" },
    ]} {...props} />
  ),
  Popover: props => (
    <UI.Popover.Root {...props}>
      <UI.Popover.Trigger>模型信息</UI.Popover.Trigger>
      <UI.Popover.Content>
        <UI.Popover.Title>Atlas</UI.Popover.Title>
        <UI.Popover.Description>支持 Markdown 与纯文本。</UI.Popover.Description>
        <UI.Popover.Close>关闭</UI.Popover.Close>
      </UI.Popover.Content>
    </UI.Popover.Root>
  ),
  Progress: props => <UI.Progress label="Usage" value={60} {...props}/>,
  PromptInput: props => {
    const [text, setText] = useState("");
    const [last, setLast] = useState("");
    return (
      <div className="rw-pro-stack">
        <UI.PromptInput
          value={text}
          onChange={setText}
          onSend={() => {
            setLast(text);
            setText("");
          }}
          {...props}
        />
        {last && <output>本地预览：{last}</output>}
      </div>
    );
  },
  PromptLibrary: props => <UI.PromptLibrary initial={["Hello"]} onApply={()=>{}} {...props}/>,
  PullToRefresh: props => <UI.PullToRefresh onRefresh={async()=>{}} {...props}>Demo</UI.PullToRefresh>,
  QueryBuilder: props => <UI.QueryBuilder fields={[]} value={{match:"all",rules:[],children:[]}} onChange={()=>{}} {...props}/>,
  Questionnaire: props => (
    <UI.Questionnaire
      label="调研"
      questions={[{
        id: "theme", label: "偏好的主题？",
        options: [{ value: "light", label: "浅色" }, { value: "dark", label: "深色" }],
      }]}
      onSubmit={() => {}}
      {...props}
    />
  ),
  Queue: props => <UI.Queue items={[{ id: "a", title: "导出讲义", state: "running", progress: 64 }]} {...props} />,
  RadioGroup: props => (
    <UI.RadioGroup
      label="主题"
      name="theme"
      defaultValue="light"
      options={[{ value: "light", label: "浅色" }, { value: "dark", label: "深色" }]}
      {...props}
    />
  ),
  Reasoning: props => <UI.Reasoning  {...props}>Demo</UI.Reasoning>,
  Resizable: props => <UI.Resizable label="Demo" primary="Demo" secondary="Demo" {...props}/>,
  RichTextEditor: props => <UI.RichTextEditor value="Demo" onChange={()=>{}} label="Demo" {...props}/>,
  RunHistory: props => <UI.RunHistory events={[]} onReplay={()=>{}} {...props}/>,
  SavedViews: props => <UI.SavedViews storageKey="demo:views" value="Atlas" validate={(x):x is string=>typeof x==="string"} onApply={()=>{}} {...props}/>,
  SchemaBuilder: props => <UI.SchemaBuilder fields={[]} onChange={()=>{}} {...props}/>,
  SchemaForm: props => <UI.SchemaForm fields={[{name:"model",label:"Model",type:"text"}]} onSubmit={()=>{}} {...props}/>,
  SchemaFormPro: props => <UI.SchemaFormPro fields={[{name:"model",label:"Model",type:"text"}]} listLabel="Demo" onSubmit={()=>{}} {...props}/>,
  ScrollArea: props => <UI.ScrollArea label="Demo" {...props}>Demo</UI.ScrollArea>,
  Segmented: props => (
    <UI.Segmented
      label="主题"
      defaultValue="light"
      options={[{ value: "light", label: "浅色" }, { value: "dark", label: "深色" }]}
      {...props}
    />
  ),
  Select: props => (
    <UI.Select label="统计周期" defaultValue="week" {...props}>
      <option value="day">每天</option>
      <option value="week">每周</option>
      <option value="month">每月</option>
    </UI.Select>
  ),
  SelectContent: props => <UI.SelectRoot defaultValue="a"><UI.SelectTrigger aria-label="Demo"><UI.SelectValue /></UI.SelectTrigger><UI.SelectContent {...props} ><UI.SelectGroup ><UI.SelectLabel >Group</UI.SelectLabel><UI.SelectItem value="a"><UI.SelectItemText >A</UI.SelectItemText></UI.SelectItem><UI.SelectSeparator /></UI.SelectGroup></UI.SelectContent></UI.SelectRoot>,
  SelectGroup: props => <UI.SelectRoot defaultValue="a"><UI.SelectTrigger aria-label="Demo"><UI.SelectValue /></UI.SelectTrigger><UI.SelectContent ><UI.SelectGroup {...props} ><UI.SelectLabel >Group</UI.SelectLabel><UI.SelectItem value="a"><UI.SelectItemText >A</UI.SelectItemText></UI.SelectItem><UI.SelectSeparator /></UI.SelectGroup></UI.SelectContent></UI.SelectRoot>,
  SelectItem: props => <UI.SelectRoot defaultValue="a"><UI.SelectTrigger aria-label="Demo"><UI.SelectValue /></UI.SelectTrigger><UI.SelectContent ><UI.SelectGroup ><UI.SelectLabel >Group</UI.SelectLabel><UI.SelectItem {...props} value="a"><UI.SelectItemText >A</UI.SelectItemText></UI.SelectItem><UI.SelectSeparator /></UI.SelectGroup></UI.SelectContent></UI.SelectRoot>,
  SelectItemText: props => <UI.SelectRoot defaultValue="a"><UI.SelectTrigger aria-label="Demo"><UI.SelectValue /></UI.SelectTrigger><UI.SelectContent ><UI.SelectGroup ><UI.SelectLabel >Group</UI.SelectLabel><UI.SelectItem value="a"><UI.SelectItemText {...props} >A</UI.SelectItemText></UI.SelectItem><UI.SelectSeparator /></UI.SelectGroup></UI.SelectContent></UI.SelectRoot>,
  SelectLabel: props => <UI.SelectRoot defaultValue="a"><UI.SelectTrigger aria-label="Demo"><UI.SelectValue /></UI.SelectTrigger><UI.SelectContent ><UI.SelectGroup ><UI.SelectLabel {...props} >Group</UI.SelectLabel><UI.SelectItem value="a"><UI.SelectItemText >A</UI.SelectItemText></UI.SelectItem><UI.SelectSeparator /></UI.SelectGroup></UI.SelectContent></UI.SelectRoot>,
  SelectRoot: props => <UI.SelectRoot {...props} defaultValue="a"><UI.SelectTrigger aria-label="Demo"><UI.SelectValue /></UI.SelectTrigger><UI.SelectContent ><UI.SelectGroup ><UI.SelectLabel >Group</UI.SelectLabel><UI.SelectItem value="a"><UI.SelectItemText >A</UI.SelectItemText></UI.SelectItem><UI.SelectSeparator /></UI.SelectGroup></UI.SelectContent></UI.SelectRoot>,
  SelectSeparator: props => <UI.SelectRoot defaultValue="a"><UI.SelectTrigger aria-label="Demo"><UI.SelectValue /></UI.SelectTrigger><UI.SelectContent ><UI.SelectGroup ><UI.SelectLabel >Group</UI.SelectLabel><UI.SelectItem value="a"><UI.SelectItemText >A</UI.SelectItemText></UI.SelectItem><UI.SelectSeparator {...props} /></UI.SelectGroup></UI.SelectContent></UI.SelectRoot>,
  SelectTrigger: props => <UI.SelectRoot defaultValue="a"><UI.SelectTrigger {...props} aria-label="Demo"><UI.SelectValue /></UI.SelectTrigger><UI.SelectContent ><UI.SelectGroup ><UI.SelectLabel >Group</UI.SelectLabel><UI.SelectItem value="a"><UI.SelectItemText >A</UI.SelectItemText></UI.SelectItem><UI.SelectSeparator /></UI.SelectGroup></UI.SelectContent></UI.SelectRoot>,
  SelectValue: props => <UI.SelectRoot defaultValue="a"><UI.SelectTrigger aria-label="Demo"><UI.SelectValue {...props} /></UI.SelectTrigger><UI.SelectContent ><UI.SelectGroup ><UI.SelectLabel >Group</UI.SelectLabel><UI.SelectItem value="a"><UI.SelectItemText >A</UI.SelectItemText></UI.SelectItem><UI.SelectSeparator /></UI.SelectGroup></UI.SelectContent></UI.SelectRoot>,
  Separator: props => <UI.Separator  {...props}/>,
  ServerDataTable: props => <UI.ServerDataTable caption="Models" columns={[]} getRowId={()=>"a"} load={async()=>({rows:[],total:0})} {...props}/>,
  Sheet: props => <UI.Sheet.Root {...props}><UI.Sheet.Trigger>Open</UI.Sheet.Trigger><UI.Sheet.Content><UI.Sheet.Title>Demo</UI.Sheet.Title><UI.Sheet.Description>Settings</UI.Sheet.Description><UI.Sheet.Close>Close</UI.Sheet.Close></UI.Sheet.Content></UI.Sheet.Root>,
  Sidebar: props => (
    <UI.Sidebar label="导航" groups={[{
      label: "文档",
      items: [{ label: "入门", href: "/docs" }, { label: "组件", href: "/docs/components" }],
    }]} {...props} />
  ),
  Skeleton: props => <UI.Skeleton  {...props}/>,
  Slider: props => <UI.Slider label="Demo" {...props}/>,
  Sources: props => <UI.Sources items={[{ id: "a", title: "快速入门", excerpt: "在应用入口引入一次样式。" }]} {...props} />,
  Sparkline: props => <UI.Sparkline values={[2,8,5]} {...props}/>,
  Spinner: props => <UI.Spinner  {...props}/>,
  SplitWorkspace: props => <UI.SplitWorkspace first="Demo" second="Demo" label="Demo" {...props}/>,
  StackTrace: props => <UI.StackTrace title="Demo" message="Demo" frames={[]} {...props}/>,
  StatCard: props => <UI.StatCard label="Demo" value="Demo" {...props}/>,
  StepForm: props => <UI.StepForm initial={{}} steps={[{title:"Name",render:()=><UI.Input aria-label="Name"/>}]} onSubmit={()=>{}} {...props}/>,
  Steps: props => <UI.Steps current={0} labels={["Edit","Review"]} {...props}/>,
  StreamingMarkdown: props => <UI.StreamingMarkdown markdown="Demo" {...props}/>,
  Subagent: props => <UI.Subagent title="Review" agent="QA" state="running" assignment="Check" {...props}/>,
  Suggestion: props => {
    const [text, setText] = useState("");
    return (
      <div className="rw-pro-stack">
        <UI.Suggestion
          label="尝试一下"
          items={[{ id: "a", label: "总结", prompt: "请用三句话总结这篇文章。" }]}
          onSelect={item => setText(item.prompt)}
          {...props}
        />
        <output>{text}</output>
      </div>
    );
  },
  SwipeActions: props => <UI.SwipeActions actions="Demo" {...props}>Demo</UI.SwipeActions>,
  Switch: props => <UI.Switch label="Demo" {...props}/>,
  TabBar: props => {
    const [value, setValue] = useState("home");
    return (
      <UI.TabBar
        items={[{ id: "home", label: "首页" }, { id: "docs", label: "文档" }]}
        value={value}
        onChange={setValue}
        label="导航"
        {...props}
      />
    );
  },
  Table: props => <UI.Table label="Demo" {...props}><UI.Table.Body><UI.Table.Row><UI.Table.Cell>Atlas</UI.Table.Cell></UI.Table.Row></UI.Table.Body></UI.Table>,
  Tabs: props => <UI.Tabs {...props} defaultValue="a"><UI.TabsList aria-label="Demo"><UI.TabsTrigger value="a">First</UI.TabsTrigger></UI.TabsList><UI.TabsContent value="a">Demo</UI.TabsContent></UI.Tabs>,
  TabsContent: props => <UI.Tabs defaultValue="a"><UI.TabsList aria-label="Demo"><UI.TabsTrigger value="a">First</UI.TabsTrigger></UI.TabsList><UI.TabsContent {...props} value="a">Demo</UI.TabsContent></UI.Tabs>,
  TabsList: props => <UI.Tabs defaultValue="a"><UI.TabsList {...props} aria-label="Demo"><UI.TabsTrigger value="a">First</UI.TabsTrigger></UI.TabsList><UI.TabsContent value="a">Demo</UI.TabsContent></UI.Tabs>,
  TabsTrigger: props => <UI.Tabs defaultValue="a"><UI.TabsList aria-label="Demo"><UI.TabsTrigger {...props} value="a">First</UI.TabsTrigger></UI.TabsList><UI.TabsContent value="a">Demo</UI.TabsContent></UI.Tabs>,
  Task: props => <UI.Task title="Task" state="running" {...props}/>,
  Terminal: props => <UI.Terminal title="Demo" lines={[]} {...props}/>,
  TestResults: props => <UI.TestResults title="组件测试" results={[{ id: "a", title: "键盘选择", state: "passed" }]} {...props} />,
  TextArea: props => <UI.TextArea label="Demo" {...props}/>,
  TextField: props => <UI.TextField label="Demo" {...props}/>,
  Textarea: props => <UI.Textarea aria-label="Description" placeholder="Demo" {...props}/>,
  TextareaCount: props => <UI.TextareaCount value="Demo" {...props}/>,
  Theme: props => <UI.Theme  {...props}>Demo</UI.Theme>,
  ThemedSelect: props => (
    <UI.ThemedSelect
      label="主题"
      defaultValue="light"
      options={[{ value: "light", label: "浅色" }, { value: "dark", label: "深色" }]}
      {...props}
    />
  ),
  Timeline: props => <UI.Timeline events={[{ id: "a", time: "09:30", title: "创建草稿" }, { id: "b", time: "10:05", title: "完成校对" }]} {...props} />,
  Toast: props => (
    <UI.Toast.GlobalProvider {...props}>
      <UI.Button onClick={() => UI.toast.success("已保存草稿")}>显示通知</UI.Button>
      <UI.Toast.Viewport />
    </UI.Toast.GlobalProvider>
  ),
  Toggle: props => <UI.Toggle value="A" {...props}>Demo</UI.Toggle>,
  ToggleGroup: props => <UI.ToggleGroup aria-label="Style" {...props}><UI.Toggle value="A">A</UI.Toggle></UI.ToggleGroup>,
  TokenAnalytics: props => <UI.TokenAnalytics input={1} output={1} elapsedMs={1} inputRate={1} outputRate={1} {...props}/>,
  Tool: props => <UI.Tool title="Tool" state="running" {...props}/>,
  ToolInspector: props => <UI.ToolInspector node={{id:"1",title:"Check",state:"queued"}} {...props}/>,
  Tooltip: props => (
    <UI.Tooltip.Root {...props}>
      <UI.Tooltip.Trigger>快捷键</UI.Tooltip.Trigger>
      <UI.Tooltip.Content>按 Ctrl + K 搜索</UI.Tooltip.Content>
    </UI.Tooltip.Root>
  ),
  Trace: props => <UI.Trace label="耗时" spans={[{ id: "parse", label: "解析文档", start: 0, duration: 84, status: "ok" }]} {...props} />,
  Transfer: props => <UI.Transfer items={[]} value={[]} onChange={()=>{}} {...props}/>,
  Tree: props => {
    const [value, setValue] = useState<string[]>([]);
    return (
      <UI.Tree
        label="目录"
        nodes={[{
          id: "docs", label: "文档",
          children: [{ id: "start", label: "快速入门" }, { id: "api", label: "API" }],
        }]}
        value={value}
        onChange={setValue}
        {...props}
      />
    );
  },
  Typography: props => <UI.Typography  {...props}>Demo</UI.Typography>,
  Upload: props => <UI.Upload upload={async()=>{}} {...props}/>,
  UsagePanel: props => <UI.UsagePanel tokens={1} elapsedMs={1} {...props}/>,
  VoiceComposer: props => <UI.VoiceComposer transcribe={async()=>"Demo"} onText={()=>{}} {...props}/>,
  WildIcon: props => <UI.WildIcon name="check" {...props}/>,
  WorkspaceNav: props => <UI.WorkspaceNav pages={[{id:"demo",label:"Home",group:"Pages",content:"Overview"}]} {...props}/>,
};
