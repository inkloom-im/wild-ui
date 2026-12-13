---
name: wild-ui
description: Build React forms, tables, dashboards and AI workspaces with the installed Wild UI component library. Use when a project requests Wild UI or imports wild-ui.
---

# Wild UI

Read the installed package version and its dist/api.json before writing component code. When the Wild UI MCP server is configured, search with search_components and inspect get_component for each selected export. Match the installed API, including required props and compound members. Demo snippets can depend on local state and imports.

Import wild-ui/styles.css once. Place Theme inside LocaleProvider. Prefer native controls for keyboard input and real links for navigation. Use stable row IDs, pass AbortSignal to loaders, and keep draft storage opt-in for sensitive data.

Use SchemaForm for validated JSON fields. Use ServerDataTable for remote results. Use DataTablePro for grouped reporting. Pass structured output to GenerativeUI only after validation. Keep provider keys and authorization on the server.

Run the consuming project's type checks and tests. Check narrow screens, keyboard navigation, empty, loading and retry states. Report any provider or deployment setup that has not been verified.

Use get_recipe with management, agents or workspace for coordinated examples. Pass stable row IDs. Make editor callbacks immutable, exclude secrets from serialized drafts, and define a resume adapter only for services with a real continuation cursor. Keep write authority outside the run viewer. Use the provider's actual accounting data for billing.
