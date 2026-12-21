# Wild UI P0 test scope

## User goal

Make the first screen explain Wild UI as an Agent-application React UI library, give developers and Coding Agents a direct entry path, keep the site shell stable across docs and examples, and expose generated Agent documentation on the canonical clean routes.

## Explicit non-goals

- Do not polish the three flagship demos to the P1 checklist in this slice.
- Do not require a model provider, credentials, billing data, or a network service.
- Do not rename the `wild-ui` package or rewrite public exports.
- Do not remove historical routes. Legacy hash links must remain compatibility entry points.

## In-scope observable behavior

| Acceptance behavior | Public entry | Observable assertion | Planned seam |
| --- | --- | --- | --- |
| Stable four-item header | `/` and `/docs` | Header exposes exactly 文档, Agent UI, 基础组件, 实战样板 and keeps search, wildness, theme, and GitHub controls visible | `test/browser/p0-site-redesign.spec.ts` via roles and links |
| Standard default wildness | `/` | Fresh context renders `data-rw-wildness="standard"` on the site shell | Same browser spec with isolated context |
| Homepage positioning and two install paths | `/` | Hero contains the Agent UI positioning, `wild-ui` install command, `skills/wild-ui` or `llms.txt` Agent path, and links to Agent UI/examples | Same browser spec via visible text and links |
| Six-scene Agent map | `/` and `/docs/agent` | Six scene cards are visible and each links to a stable Agent scene path | Same browser spec via card labels and hrefs |
| Four-screen homepage bound | `/` | Homepage content sections are exactly the four agreed sections and no historical workbench matrix is rendered | Same browser spec via section labels and absence of legacy matrix |
| Clean canonical routes | `/docs/agent`, `/examples`, `/docs/archive` | Pages load directly, expose canonical metadata in the generated HTML, and are present in the sitemap | `test/browser/p0-site-redesign.spec.ts` plus static file assertions in `test/browser/docs-pages.spec.ts` |
| Legacy hash compatibility | `/#/examples`, `/#/patterns/ai-workbench`, `/#/patterns/api/Button` | Entry point migrates to the correct clean route without losing the destination | Same browser spec with `page.goto` and URL assertions |
| Generated full Agent reference | `/llms.txt`, `/llms-full.txt` | Both files exist in `site-dist`, contain `wild-ui`, and the full file contains a generated export section with signature/Props/example text | `test/browser/p0-site-redesign.spec.ts` reading `site-dist` |
| Existing docs controls remain usable | `/docs/installation` | Search, menu, theme toggle, and wildness control remain interactive | Existing `docs-pages.spec.ts` and `docs-site-controls.spec.ts` remain unchanged and green |

## Out-of-scope behavior

The P1 demo interaction checklist, component detail redesign, six-theme visual audit of flagship examples, archive content curation, live provider execution, and automatic component-to-example backlinks are explicitly outside this batch.

## Completion criteria

The new focused browser spec passes, existing docs shell tests pass, the generated static build contains the canonical pages and both llms files, and the TypeScript typecheck remains green. Assertions must observe user-facing DOM, URLs, generated files, or visible copy. No assertion may be weakened or deleted to make the new behavior pass.
