---
name: wild-ui
description: Build React forms, tables, dashboards and AI workspaces with the installed Wild UI component library. Use when a project requests Wild UI or imports wild-ui.
---

# Wild UI 2.2

Build tactile React forms, tables, dashboards, and Agent workspaces with the installed `wild-ui` library (React 18.2+/19.x, ESM, zero Tailwind dependency).

## 1. Check Version & Consult Machine-Readable Docs

Read the installed version with `wild-ui doctor` before suggesting APIs. Consult the generated references instead of guessing props:

- Compact directory & 6 Agent UI scenes: `https://ui.inkloom.im/llms.txt` (`public/llms.txt`)
- Full reference (quick start, CSS tokens, recipes, signatures, props, examples): `https://ui.inkloom.im/llms-full.txt` (`public/llms-full.txt`)
- Single component Markdown: `https://ui.inkloom.im/llms/components/<slug>.md` (e.g. `button.md`, `chat-workspace.md`)
- Local CLI helpers: `wild-ui search <query>`, `wild-ui examples <Component>`, `wild-ui audit`, `wild-ui changes`

## 2. Styling, Recipes & Provider Order

- Place `Theme` (or `DesignProvider`) inside `LocaleProvider`.
- **Zero Tailwind by default**: import `wild-ui/styles.css` once. Do not add Tailwind classes unless the host explicitly uses Tailwind.
- **Tailwind v4 `@layer` mode**: remove `wild-ui/styles.css`, declare layer order before Tailwind, and import `wild-ui/styles.layered.css`:
  ```css
  @layer theme, base, wild-ui, components, utilities;
  @import "tailwindcss";
  @import "wild-ui/styles.layered.css";
  ```
- **Recipes**:
  - `recipe="product"` — Classic Neo-Brutalism (pure white paper, newsprint recess, `2px` ink rules, `0px` corners, hard offset shadows, brand yellow `#FFD43B`). Default on the docs site.
  - Omit `recipe` for the **Classic** Tactile Editorial recipe (warm paper, porcelain controls, vermilion action).
- **Intensity & scheme**: set `wildness="restrained" | "standard" | "wild"`, `scheme="light" | "dark"`, and `density="compact" | "comfortable" | "spacious"`. Light/dark changes color, not intensity.
- Override `--rw-*` tokens on `[data-rw-theme]` containers so portaled overlays inherit the theme. Use `wild-ui/tokens.css` only when theming non-React surfaces.

## 3. Agent UI Capability Scenes (6)

- **Conversation & multimodal input** (`conversation`): `ChatWorkspace`, `AssistantTurn`, `Composer`, `VirtualThread`
- **Reasoning, planning & execution** (`execution`): `Reasoning`, `ChainOfThought`, `Plan`, `Checkpoint`
- **Tool calls & human approval** (`approval`): `Tool`, `ToolInspector`, `Confirmation`, `Terminal`
- **Multi-agent orchestration & tracing** (`orchestration`): `AgentGraph`, `Subagent`, `Trace`, `RunHistory`
- **Artifacts & collaborative canvas** (`artifact`): `StreamingMarkdown`, `Artifact`, `DiffView`, `AICanvas`
- **Context & model governance** (`governance`): `InlineCitation`, `ContextWindow`, `MemoryPanel`, `TokenBudget`

Starter product recipes:
- **Coding Agent**: `ChatWorkspace`, `AssistantTurn`, `ToolInspector`, `Confirmation`, `DiffView`, `Terminal`
- **Deep Research**: `Plan`, `Sources`, `AICanvas`, `InlineCitation`, `DiffView`
- **Multi-Agent**: `AgentGraph`, `Subagent`, `Trace`, `RunHistory`
- **AI Operations**: `StatCard`, `ModelRouter`, `TokenBudget`, `Trace`, `DataTable`

## 4. `wild-ui mcp` Workflow

When `npx wild-ui mcp` is configured, follow this loop:

1. `recommend_components` or `generate_page` with a page-requirement `query` to pick a starter composition (`admin`, `editor`, or `ai` workspace).
2. `get_recipe` with `management`, `agents`, or `workspace` for coordinated examples.
3. `search_components` to discover exact public exports for sub-features.
4. `get_component` for every selected export to verify signature, required props, compound members, and example.
5. `validate_props` with `{ name, props }` to catch missing required keys, undocumented props, enum mistakes, and deprecations.
6. `audit_source` on user-authorized TSX/CSS snippets (no files opened) to flag migrations, props, and token issues.
7. `release_changes` when upgrading or checking public contract diffs.

Confirm union types, callbacks, and native prop forwarding with the host TypeScript compiler.

## 5. Host Boundaries & Component Rules

- Keep provider credentials, approvals, tool execution, billing, and authorization in the host application.
- Add `'use client'` for interactive Next.js modules. Pass `AbortSignal` to loaders and keep draft storage opt-in and scoped per account (`indexedChatStorage`).
- Use stable row IDs and immutable updates for `DataGrid`, `MatrixGrid`, `DataTablePro`, and `ServerDataTable`.
- Use `SchemaForm` for validated JSON fields, and pass structured output to `GenerativeUI` only after validation.
- For busy `Composer`, handle `onEnqueue` and `onInterruptRequest` explicitly in the host without silently overwriting drafts.

## 6. Verification Checklist

Before finishing, run the host type checker and tests, then verify:

- [ ] **Accessibility**: visible labels on inputs, `aria-label` on `IconButton`, invalid states via `aria-describedby`, contrast ≥ 4.5:1 (text) / 3:1 (controls & focus).
- [ ] **Keyboard**: full Tab / Shift+Tab / Enter / Space / Esc flow, visible focus rings (≥ 4px clearance from adjacent edges), dialog focus trap and focus return.
- [ ] **Narrow screens**: 320px / 390px layouts with no horizontal overflow and ≥ 44px touch targets on coarse pointers.
- [ ] **Light & dark**: both schemes checked across surfaces, borders, selection wash, overlays, and disabled states.
- [ ] **Reduced motion**: `prefers-reduced-motion` preserves clear state cues without relying on travel animations or color alone.
- [ ] **States**: empty, loading, error, retry, and disabled states all handled explicitly.
