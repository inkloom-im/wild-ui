# Wild UI site redesign requirements

Status: ready for implementation planning. Requirements clarification is complete.

## Source and interpretation

The attached specification at `C:\Users\Administrator\Downloads\wild_ui_site_redesign_spec.md` is treated as product/design input. The user requested `/grill`, so this record clarifies and records the contract before implementation. The document's implementation details do not override the repository's published package or hosting contract without an explicit decision.

## Confirmed scope

- The clarification covers the complete P0 → P2 redesign in the supplied specification.
- The scope includes the shared site shell, homepage, Agent UI directory, component detail pages, three flagship examples, machine-readable Agent documentation, route migration, and automated maintenance generation.

## Acceptance criteria recorded from the source specification

- The site presents four stable top-level entries for docs, Agent UI, basic components, and examples, with search, visual intensity, color scheme, and GitHub controls remaining available across routes.
- The homepage communicates the Agent-application UI positioning within 30 seconds, provides developer and Coding Agent entry paths, stays within four screens, exposes six Agent capability scenes, and shows three flagship examples.
- Flagship examples satisfy the five checklist items in specification section 4.3, including working state changes, realistic copy, six theme combinations, a component-list affordance, and restrained first-screen density.
- The component directory hides compound subcomponents from the tree while retaining search access, and component detail pages combine interactive preview, props/CSS variables, Agent copy, composition guidance, subcomponents, and accessibility information.
- `/llms.txt` and `/llms-full.txt` remain derived from the same directory/API source as the site.
- Existing deep links and static-host behavior have an explicit migration and fallback policy.

## Non-goals recorded

- Do not silently rename the npm package or rewrite published package exports as part of a site redesign.
- Do not add live provider credentials, real model execution, or external billing/account behavior to demos unless separately decided.
- Do not remove historical routes or data without an archive/redirect policy.

## Decision frontier

| id | dependsOn | status | impact | rationale | evidenceRefs |
| --- | --- | --- | --- | --- | --- |
| scope | [] | resolved | critical | User selected full P0 → P2 clarification. | `docs/adr/0001-wild-ui-redesign-scope.md`, user response 2026-12-21 |
| package-identity | [scope] | resolved | critical | Keep the existing `wild-ui` package identity. The scoped name in the spec is a copy error or placeholder and must not trigger a package migration. | `docs/adr/0002-wild-ui-package-identity.md`, `package.json`, `README.md`, `skills/wild-ui/SKILL.md` |
| route-policy | [scope] | resolved | critical | Use clean canonical paths for docs, Agent UI, components, examples, and archive. Preserve existing hash routes as compatibility entry points that migrate to clean equivalents. Generate static HTML for every canonical public path. | `docs/adr/0003-wild-ui-site-route-policy.md`, `demo/main.tsx`, `demo/docs-app.tsx`, `server/docs-pages.ts`, `wrangler.jsonc` |
| demo-execution | [scope] | resolved | critical | Use deterministic local simulation for streaming, approvals, tool progress, diffs, terminal output, metrics, and failure/retry states. Provider-backed review is optional and cannot be required for the public site. | `docs/adr/0004-wild-ui-demo-execution.md`, `demo/ai-workbench.tsx`, `demo/editing.tsx`, `demo/model-admin.tsx`, `demo/task-queue.tsx` |
| agent-count | [scope] | resolved | low | The current directory source already maps exactly 72 unique exports to three AI groups, so the count can be reused while the six-scene presentation is redesigned. | `server/docs-pages.ts`, `public/api.json`, `CONTEXT.md` |
| llms-full-contract | [scope] | resolved | critical | Generate `llms-full.txt` from the existing API metadata with stable Markdown sections for all exports, signatures, Props, descriptions, usage, dependencies, and examples. Keep CSS variables and composition guidance in webpage metadata. | `docs/adr/0005-wild-ui-llms-full-contract.md`, `scripts/generate-api.mjs`, `public/api.json` |

## First verifiable slice

The first slice is the P0 shell/home/Agent-documentation cut. Its independent verification will be a static build plus browser checks for the four header entries, default `standard` wildness, homepage four-screen limit, developer/Agent install copy, generated `/llms.txt`, and preserved legacy links.

## Current walkthrough evidence

### Happy path

1. A visitor opens `/docs` or `/` and receives the generated static document. The enhanced shell keeps the four canonical navigation entries, search, wildness, color scheme, and GitHub controls visible.
2. The visitor follows `/docs/agent`, chooses a six-scene Agent UI route, or opens `/examples` to a flagship sample.
3. A flagship sample runs its deterministic local script through streaming, tool/approval, result, and retry states. The visitor can switch all three wildness levels and both color schemes without a provider or credential.
4. The visitor copies `wild-ui` installation or Agent guidance. The site links to generated `llms.txt` and `llms-full.txt`, both derived from the API source.

### Failure path

If a visitor opens a legacy hash link, the compatibility layer maps it to the clean canonical route and preserves the destination. If a visitor opens a clean path without a generated static page, `wrangler.jsonc` has no SPA fallback, so the build must fail or produce the missing page before release. Historical links resolve through `/docs/archive` rather than silently disappearing.

## Readiness

`ready`. All critical decisions are resolved, the normal and failure paths are explicit, and feasibility is supported by the existing static page generator, API metadata, docs shell, and reusable demo components. Alignment is confirmed by the five ADRs and the user's five decisions.

## Final requirements decision

```json
{
  "schemaVersion": 1,
  "kind": "rex.requirements-decision.v1",
  "decisionRef": "artifact:docs/requirements/wild-ui-redesign.md",
  "acceptanceCriteria": [
    "The shared shell exposes docs, Agent UI, basic components, and examples with persistent search, wildness, color scheme, and GitHub controls.",
    "The homepage communicates the Agent-application UI position within 30 seconds, stays within four screens, provides developer and Coding Agent install paths using wild-ui, maps six Agent scenes, and shows three flagship examples.",
    "The three flagship examples pass all five section 4.3 checks using deterministic local demo state and work across three wildness levels and two color schemes.",
    "The directory hides compound subcomponents from the tree while search still reaches them, and detail pages include the agreed preview, Props, Agent copy, composition, subcomponent, and accessibility sections.",
    "The canonical clean paths are statically generated, legacy hash links migrate to clean equivalents, /llms.txt remains generated, and /llms-full.txt is generated from the existing API metadata."
  ],
  "nonGoals": [
    "Renaming the npm package or changing published exports",
    "Requiring live model providers, credentials, billing data, or network services for public demos",
    "Removing historical routes without the archive and compatibility policy"
  ],
  "firstSlice": {
    "outcome": "P0 shell, homepage, Agent directory entry, For Agents page, and generated documentation artifacts expose the agreed package, route, and demo contracts.",
    "verification": "Run the static build and browser checks for the four header entries, standard default wildness, four-screen homepage, install/Agent copy, generated llms files, and legacy hash migration."
  },
  "observations": [
    { "kind": "scope.confirmed", "evidenceRefs": ["docs/adr/0001-wild-ui-redesign-scope.md"] },
    { "kind": "package.identity.confirmed", "evidenceRefs": ["docs/adr/0002-wild-ui-package-identity.md"] },
    { "kind": "route.policy.confirmed", "evidenceRefs": ["docs/adr/0003-wild-ui-site-route-policy.md"] },
    { "kind": "demo.execution.confirmed", "evidenceRefs": ["docs/adr/0004-wild-ui-demo-execution.md"] },
    { "kind": "llms.full.contract.confirmed", "evidenceRefs": ["docs/adr/0005-wild-ui-llms-full-contract.md"] },
    { "kind": "existing.implementation.support", "evidenceRefs": ["demo/docs-app.tsx", "server/docs-pages.ts", "scripts/generate-api.mjs", "demo/ai-workbench.tsx", "demo/editing.tsx", "demo/model-admin.tsx", "demo/task-queue.tsx"] }
  ],
  "readiness": {
    "status": "ready",
    "decisions": [
      { "id": "scope", "dependsOn": [], "status": "resolved", "impact": "critical", "rationale": "The user selected the complete P0 to P2 clarification scope.", "evidenceRefs": ["docs/adr/0001-wild-ui-redesign-scope.md"] },
      { "id": "package-identity", "dependsOn": ["scope"], "status": "resolved", "impact": "critical", "rationale": "Keep the published package identity stable as wild-ui.", "evidenceRefs": ["docs/adr/0002-wild-ui-package-identity.md"] },
      { "id": "route-policy", "dependsOn": ["scope"], "status": "resolved", "impact": "critical", "rationale": "Use clean canonical paths with hash compatibility and static generation.", "evidenceRefs": ["docs/adr/0003-wild-ui-site-route-policy.md"] },
      { "id": "demo-execution", "dependsOn": ["scope"], "status": "resolved", "impact": "critical", "rationale": "Use deterministic local demo state as the public acceptance path.", "evidenceRefs": ["docs/adr/0004-wild-ui-demo-execution.md"] },
      { "id": "agent-count", "dependsOn": ["scope"], "status": "resolved", "impact": "low", "rationale": "Reuse the existing 72-entry AI directory count.", "evidenceRefs": ["server/docs-pages.ts", "CONTEXT.md"] },
      { "id": "llms-full-contract", "dependsOn": ["package-identity"], "status": "resolved", "impact": "critical", "rationale": "Generate a stable full reference from the existing API metadata.", "evidenceRefs": ["docs/adr/0005-wild-ui-llms-full-contract.md"] }
    ],
    "walkthroughs": {
      "happyPath": ["artifact:docs/requirements/wild-ui-redesign.md#first-verifiable-slice", "artifact:docs/adr/0003-wild-ui-site-route-policy.md", "artifact:docs/adr/0004-wild-ui-demo-execution.md"],
      "failurePath": ["artifact:docs/requirements/wild-ui-redesign.md#current-walkthrough-evidence", "artifact:docs/adr/0003-wild-ui-site-route-policy.md"]
    },
    "feasibility": {
      "status": "supported",
      "evidenceRefs": ["demo/docs-app.tsx", "server/docs-pages.ts", "scripts/generate-api.mjs", "public/api.json", "wrangler.jsonc"]
    },
    "alignment": {
      "status": "confirmed",
      "evidenceRefs": ["docs/adr/0001-wild-ui-redesign-scope.md", "docs/adr/0002-wild-ui-package-identity.md", "docs/adr/0003-wild-ui-site-route-policy.md", "docs/adr/0004-wild-ui-demo-execution.md", "docs/adr/0005-wild-ui-llms-full-contract.md"]
    }
  }
}
```
