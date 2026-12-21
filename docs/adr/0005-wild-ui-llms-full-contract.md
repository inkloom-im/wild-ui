# ADR 0005 · Wild UI `llms-full.txt` contract

## Status

Accepted during requirements clarification on 2026-12-21.

## Decision

`public/llms-full.txt` will be generated from the existing API metadata source used by `scripts/generate-api.mjs`. It will contain stable Markdown sections for every public export, including the export name, signature, description, Props, usage/import form, dependencies when available, and the smallest available example. The website remains the source for interactive playgrounds, CSS variable guidance, and composition relationships. No second hand-maintained metadata file is introduced for this P2 deliverable.

## Evidence

- `scripts/generate-api.mjs` already emits `public/api.json` and `public/llms.txt` from the TypeScript public surface.
- `public/api.json` contains the 270 export entries, props, signatures, descriptions, dependencies, usage, and examples needed for the generated full reference.
- User response to the fifth grill question selected generation from existing API metadata.
