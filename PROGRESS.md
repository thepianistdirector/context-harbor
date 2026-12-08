# Progress

Current status of Context Harbor (`thepianistdirector/context-harbor`).

## 2026-12-08 — W1-T1 Context Schema & TypeScript Workspace

- **Merged PR #2 (`0454b2a`) — Tanduna launch readiness:**
  - Locked owner direction, ambitious 12-month Q1–Q4 roadmap (`ROADMAP.md`), agent guide (`AGENTS.md`), contributor onboarding (`README.md`, `CONTRIBUTING.md`), 12 scoped quests (`tanduna/quests.json`), repository validator (`scripts/validate-repo.mjs`), `.github/review-models.json`, and free GitHub-hosted `ubuntu-latest` CI.
  - Published open quests to GitHub issues (`#3`–`#8`), including immediately pickable `good first issue` quests `CH-Q11` (`#7`) and `CH-Q12` (`#8`).
- **Merged PR #9 — T2 (W1-T1 / `CH-Q01`, now `done`) — TypeScript workspace & typed context model:**
  - Bootstrapped strict TypeScript on Node.js 22 (`package.json`, `tsconfig.json`, built-in `node:test`).
  - Implemented `ContextRecord`, `Provenance`, `CorrectionEntry`, `SharingGrant`, `ContextProjection`, and runtime validators (`src/schema/types.ts`, `src/schema/validate.ts`) enforcing epistemic separation (`stated_preference`, `sourced_fact`, `uncertain_inference`), rejecting unexplained truth scores, and validating non-destructive correction chains.
  - Published two-assistant walkthrough spec (`docs/spec/context-model.md`) and `.github/workflows/review-bound.yml`.
  - Unlocks `CH-Q02` and `CH-Q03` (`#3`).

## Next Up (open to contributors)

The maintainer has paused building after the foundation; every remaining quest is open in [`tanduna/quests.json`](tanduna/quests.json) and on GitHub issues. Critical path to the v0.1 two-assistant proof: `CH-Q02` (evaluator) → `CH-Q04` (archive + importer) → `CH-Q05`/`CH-Q06` (CLI flows, export/reopen) → `CH-Q08` (HTTP + MCP servers). Unreviewed maintainer drafts of these exist on branches `task/T3`, `task/T4`, `task/T5` and `task/T6` and may be used as a starting point; they are not merged or reviewed.
