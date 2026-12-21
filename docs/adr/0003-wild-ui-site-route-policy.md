# ADR 0003 · Wild UI site route policy

## Status

Accepted during requirements clarification on 2026-12-21.

## Decision

The redesigned site uses clean paths as canonical URLs: `/docs`, `/docs/agent`, `/docs/components`, `/examples`, and `/docs/archive`. Existing hash URLs, including `/#/examples`, `/#/patterns/*`, and `/#/patterns/api/*`, remain supported as compatibility entry points and redirect or replace to their clean equivalents. Historical examples remain reachable through the archive policy rather than disappearing without a route.

The implementation must generate static HTML for every canonical public path because the Cloudflare asset host has no SPA fallback. Hash compatibility may load the root document and migrate in the browser, but it must not be the canonical link or sitemap form.

## Evidence

- `server/docs-pages.ts` already generates static `/docs/*` pages.
- `wrangler.jsonc` sets `not_found_handling` to `none` and does not provide a SPA fallback.
- `demo/main.tsx` currently dispatches hash routes separately from `demo/docs-app.tsx`.
- User response to the third grill question selected clean canonical paths with hash compatibility.
