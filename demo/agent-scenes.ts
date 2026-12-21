export const agentScenes = [
  { id: 'conversation', title: '对话与多模态输入', body: '流式消息流、多分支重试与富输入。', components: ['ChatWorkspace', 'AssistantTurn', 'Composer', 'VirtualThread'] },
  { id: 'execution', title: '思考、规划与执行', body: '推理摘要、多步任务清单与回滚快照。', components: ['Reasoning', 'ChainOfThought', 'Plan', 'Checkpoint'] },
  { id: 'approval', title: '工具调用与人工审批', body: '函数入参检查、高风险确认与终端输出。', components: ['Tool', 'ToolInspector', 'Confirmation', 'Terminal'] },
  { id: 'orchestration', title: '多 Agent 编排与追踪', body: '子 Agent 委派、拓扑图与耗时追踪。', components: ['AgentGraph', 'Subagent', 'Trace', 'RunHistory'] },
  { id: 'artifact', title: 'Artifact 与协作画布', body: '流式渲染、产物预览与代码 Diff。', components: ['StreamingMarkdown', 'Artifact', 'DiffView', 'AICanvas'] },
  { id: 'governance', title: '上下文与模型治理', body: '溯源角标、窗口占用、记忆与 Token 预算。', components: ['InlineCitation', 'ContextWindow', 'MemoryPanel', 'TokenBudget'] },
] as const;
