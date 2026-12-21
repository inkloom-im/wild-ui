# ADR 0002 · Wild UI package identity in site copy

## Status

Accepted during requirements clarification on 2026-12-21.

## Decision

The redesigned site will continue to show and generate install instructions for the existing npm package `wild-ui`. The `@inkloom/wild-ui` name in the supplied design specification is treated as a copy error or placeholder. The redesign will not rename the package, change package exports, or create a compatibility package as part of this work.

## Evidence

- `package.json` declares `"name": "wild-ui"`.
- `README.md` documents `wild-ui` installation and imports.
- `skills/wild-ui/SKILL.md` instructs consumers to use the installed `wild-ui` package.
- User response to the second grill question selected “继续使用 `wild-ui`”。
