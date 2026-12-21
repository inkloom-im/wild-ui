# ADR 0004 · Wild UI flagship demo execution

## Status

Accepted during requirements clarification on 2026-12-21.

## Decision

The three flagship examples use deterministic, local demo state for streaming, approval, tool progress, diffs, terminal output, routing metrics, and failure/retry states. They do not require provider credentials, external model calls, billing data, or a network service to render the primary journey. The UI must label simulated content as demonstration data where that distinction matters.

The existing same-origin review endpoint may remain an optional development capability, but it is outside the default acceptance path and cannot be required for the public site to work.

## Evidence

- `demo/ai-workbench.tsx` already contains local turn state and an optional review endpoint.
- `demo/editing.tsx`, `demo/model-admin.tsx`, and `demo/task-queue.tsx` already model local success, failure, retry, and progress states.
- User response to the fourth grill question selected deterministic local simulation without external models or credentials.
