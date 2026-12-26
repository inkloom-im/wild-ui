# Wild UI 开发者体验（DX）优化路线图

本文档记录 Wild UI 在 2.x 向后兼容前提下的分期优化计划，以及面向 3.0 的破坏性清理清单。

- **服务对象**：接入方开发者（人类与 AI Coding Agent）和本仓库维护者双线推进，优先接入方体验。
- **兼容原则**：2.x 严格保持现有根入口导出、Props 与样式入口兼容；通过新增领域子入口、`@deprecated` 引导、诊断工具与工程门禁渐进演进。

---

## Phase 1 · 工程门禁、代码规范与 RSC 边界（本期实施）

目标：解除源码格式与体积预算的耦合，补齐 CI 质量门禁，修复 Next.js App Router RSC 边界，清理仓库冗余产物。

- [x] 清理 `package.json` 冗余的 `pnpm.onlyBuiltDependencies` 字段（已统一维护在 `pnpm-workspace.yaml`）。
- [x] 引入 **Biome** 统一格式化与 Lint（`biome.json`、`pnpm run lint`、`pnpm run format`），对 `src cli scripts server` 执行高信号 `recommended` 规则检查，并格式化历史因体积预算手动压行的 `src/suite/`、`src/workspace/`、`src/platform/`（强制纳入 `format` 校验）。存量 `a11y` / `useExhaustiveDependencies` / `noArrayIndexKey` / 风格规则暂设为 `off`，留待 Phase 3 分批重新开启。
- [x] 改造 `scripts/check-size.mjs`：通过 Vite 内置 `esbuild` 在内存中对 JS/CSS 做 minify 后再计算 gzip（不修改 `dist/` 原有产物，保持 `test:pack` 断言兼容），彻底解耦源码可读性与体积预算。
- [x] 将 `lint` 与 `docs:check-examples` 接入 `scripts/check.mjs`（CI `verify` 任务自动执行）。
- [x] 修复 Next.js RSC `'use client'` 边界：
  - 抽离纯服务端安全的 `src/classes.ts`（`src/theme.tsx` 继续透传导出，零破坏）。
  - 纯展示组件（`Skeleton`、`InputGroup`、`Label`、`Table`、`Separator`/`Kbd`）改为从 `./classes.js` 导入，可安全在 RSC 中直接渲染。
  - 为交互组件（`Selection`、`Fields`、`ControlSelect`、`Suggestion`、`Input`、`StatCard`）补齐 `'use client'`。
  - 新增 `test/rsc-boundaries.test.tsx` 守卫，防止后续回归。
- [x] 仓库卫生清理：删除根目录 60 个本地 `*.log`、移除未跟踪临时探测脚本 `scripts/p0-*-probe.mjs`、将 Git 中 CI 未使用的 208 张 `win32` 视觉快照移出追踪并加入 `.gitignore`。

---

## Phase 2 · 接入方核心 DX（2.x 兼容演进，已完成）

目标：让消费项目按需导入更清晰、旧 API 迁移有明确提示、问题排查一步到位。

1. **领域子入口（向后兼容）**
   - [x] 在 `package.json` `exports` 中新增语义化子入口：`wild-ui/ai`、`wild-ui/data`、`wild-ui/forms`、`wild-ui/editor`、`wild-ui/mobile`。
   - [x] 保持根入口 `wild-ui` 完整导出不变。
   - [x] 在 `scripts/test-pack.mjs` 中为每个新子入口补充打包与树摇验证。
2. **推荐主力与 `@deprecated` 治理**
   - 为跨版本重叠/旧代组件补充 `@deprecated` JSDoc 与替代指引（如 `Select` → `ThemedSelect`、`TextArea` → `Textarea`、`TextField` → `Field` + `Input`、`PromptInput` → `Composer` 等）。
   - 让 `scripts/generate-api.mjs`、`public/llms.txt`、`cli/audit.mjs`、`cli/server.mjs`（MCP）自动透出弃用标记与替代建议。
   - [x] 在文档站侧栏将弃用组件折叠标注为兼容保留，避免新用户与 AI Agent 误选。
3. **升级 `wild-ui doctor`**
   - 实际检查消费项目：是否引入 `wild-ui/styles.css` 或 `wild-ui/styles.layered.css`、Tailwind v4 `@layer` 声明顺序、React peer 版本兼容性、已弃用导出以及未知 `--rw-*` token 使用情况。
   - [x] 为新子入口、`doctor` 诊断与 `@deprecated` 校验补齐 Vitest 单测。

---

## Phase 3 · 内部研发架构与站点性能（核心完成）

目标：降低维护成本与新增组件的心智负担，显著降低文档站首屏负载。

1. **样式按领域拆分与聚合**
   - [x] 将单文件 `src/styles.css`（2,657 行 / ~172 KB）按大括号深度 0 精确拆分为 `src/styles/` 7 个按域文件（`foundation`、`overlays-and-controls`、`data`、`navigation`、`ai-and-editor`、`widgets-and-pro`、`product-recipe`），字节重建 100% 等价。
   - [x] 由 `scripts/copy-css.mjs` 负责内联展开并产出兼容的 `dist/styles.css`、`dist/base.css` 与 `dist/styles.layered.css`，同步更新 `scripts/test-pack.mjs` 断言。
2. **新增组件脚手架与接入清单**
   - [x] 新增 `scripts/new-component.mjs`（`pnpm run new:component`），自动生成组件/测试模板（支持 `--server` 与 `--dry-run`）并输出 6 处注册代码片段清单。
   - [ ] 后续可选：将 `src/index.ts`、`scripts/generate-api.mjs`、`server/docs-pages.ts` 收敛到单一真源 JSON/TS 注册表。
3. **文档站性能与细节修复**
   - [x] `demo/docs-app.tsx` 按路由 `React.lazy` 懒加载（抽出 `demo/design-meta.ts`，拆分首页、设计理念、旗舰示例、组件目录与详情页）。
   - [x] 清理 `demo/main.tsx` 中被 `legacyPath()` 截断的死路由，修复组件详情页 `完整 API ↗` 循环跳转（改为指向 `/llms/components/<slug>.md`）。
   - [x] 修复 `src/workspace/format.tsx` 中 Mermaid 硬编码配色（读取 `--rw-paper` / `--rw-ink` / `--rw-accent`）与 `ArtifactPreview` 背景色，为 `RichMarkdown` 补 `useMemo`。
   - [x] 补齐 `public/_headers` 安全头（`Referrer-Policy`、`X-Frame-Options`）与 `/screenshots/*` 缓存策略。
   - [x] `vite.config.ts` 增加 Windows 下 `maxWorkers: 2`，消除 `vitest run` 并发内存尖峰。
   - [ ] 后续可选：将 `public/screenshots/*.png` 转换为 WebP 并补充宽高属性。
4. **分期收紧 Biome 存量规则与全库格式化（后续可选）**
   - [ ] 逐步重新开启 `biome.json` 中暂时关闭的存量 `a11y`、`useExhaustiveDependencies`、`noArrayIndexKey`、`useIterableCallbackReturn` 等规则，并将格式化校验从 `src/suite`、`src/workspace`、`src/platform` 扩面至全库。

---

## Phase 4 · 3.0 破坏性清理清单

> 以下改动会改变依赖契约或公开导出，统一留待 `wild-ui@3.0.0` 执行：

- **重型依赖可选化**：将 `beautiful-mermaid`、`codemirror` + `@codemirror/*` + `@lezer/highlight`、`katex`、`fflate`、`qrcode.react` 从必填 `dependencies` 迁移为 `peerDependencies` + `peerDependenciesMeta.optional: true`（或拆分为独立适配包）。
- **移除弃用导出**：正式移除 2.x 期间已标 `@deprecated` 的旧代与重名组件导出（如 `Select`、`TextArea`、`TextField`、`PromptInput` 等）。
- **CSS 入口瘦身**：让 `base.css` 仅包含核心基础样式，AI / Pro / Workspace / Editor 等重型模块样式随对应领域子入口按需引入。
