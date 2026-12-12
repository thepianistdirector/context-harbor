# Progress

## 2026-12-11 — Baseline and public queue

[main at df7ee135](https://github.com/thepianistdirector/context-harbor/commit/df7ee135a5bcc085aae3d820c3fb285fcc070e2b) contains the model from [PR #9](https://github.com/thepianistdirector/context-harbor/pull/9) and ten passing schema tests. No CLI, store, evaluator or transport has landed at this baseline. The old T3–T6 branches are outside it.

[The queue](docs/quests.md) supersedes the scheduling advice below. CH-Q12, CH-Q66 and CH-Q68 were unclaimed and ready at observation. All other active quests had prerequisites. No live completion was recorded. Check Tanduna again before work. A planning review only approves a brief.

## Draft experiments on 11 December

These PRs are independent GitHub proposals. None reserves or completes a quest. The model and claim requirements remain unresolved. Check the current head, CI and review records before relying on a draft.

- [#21 · CH-Q68](https://github.com/thepianistdirector/context-harbor/pull/21) filters records before detecting conflicts and keeps the owner audit separate.
- [#22 · Local handoff](https://github.com/thepianistdirector/context-harbor/pull/22) builds on #21. Two synthetic clients apply the same rule. This is a file and process rehearsal for the later transport tests.
- [#23 · CH-Q66](https://github.com/thepianistdirector/context-harbor/pull/23) tests local persistence, locking, format checks and validation errors.
- [#24 · CH-Q12](https://github.com/thepianistdirector/context-harbor/pull/24) proposes the threat table from its earlier pinned base.

## Research notebook drafts

[Start the walkthrough](https://github.com/thepianistdirector/context-harbor/blob/4f7da1f34be54361afe453d32203fd86a4b80e72/docs/notebook.md) on the dedicated draft branch. The work builds on #21. These tests exercise synthetic data and local clients. They do not complete a published quest.

- [#25](https://github.com/thepianistdirector/context-harbor/pull/25) and [#26](https://github.com/thepianistdirector/context-harbor/pull/26) carry source, reason and reopening conditions through an offline reader.
- [#27](https://github.com/thepianistdirector/context-harbor/pull/27) and [#28](https://github.com/thepianistdirector/context-harbor/pull/28) separate suggestions from owner changes and preserve manual edits.
- [#29](https://github.com/thepianistdirector/context-harbor/pull/29) compares live local HTTP and MCP sessions through revocation.
- [#30](https://github.com/thepianistdirector/context-harbor/pull/30) and [#31](https://github.com/thepianistdirector/context-harbor/pull/31) quote evidence locally and let the owner resolve just one disagreement.

## Historical notes

The following entries record earlier publications. Their availability statements are historical. [Original contracts](TASKS.md), [machine-readable contracts](task-contracts.json) and [launch plan](project-plan.json) predate the current queue.

## 2026-12-08 — W1-T1 Context Schema & TypeScript Workspace

- **Merged PR #2 (`0454b2a`) — Tanduna launch readiness:**
  - Locked owner direction, ambitious 12-month Q1–Q4 roadmap (`ROADMAP.md`), agent guide (`AGENTS.md`), contributor onboarding (`README.md`, `CONTRIBUTING.md`), 12 scoped quests (`tanduna/history/quests-dec08.json`), repository validator (`scripts/validate-repo.mjs`), `.github/review-models.json`, and free GitHub-hosted `ubuntu-latest` CI.
  - Published open quests to GitHub issues (`#3`–`#8`), including immediately pickable `good first issue` quests `CH-Q11` (`#7`) and `CH-Q12` (`#8`).
- **Merged PR #9 — T2 (W1-T1 / `CH-Q01`, now `done`) — TypeScript workspace & typed context model:**
  - Bootstrapped strict TypeScript on Node.js 22 (`package.json`, `tsconfig.json`, built-in `node:test`).
  - Implemented `ContextRecord`, `Provenance`, `CorrectionEntry`, `SharingGrant`, `ContextProjection`, and runtime validators (`src/schema/types.ts`, `src/schema/validate.ts`) enforcing epistemic separation (`stated_preference`, `sourced_fact`, `uncertain_inference`), rejecting unexplained truth scores, and validating non-destructive correction chains.
  - Published two-assistant walkthrough spec (`docs/spec/context-model.md`) and `.github/workflows/review-bound.yml`.
  - Unlocks `CH-Q02` and `CH-Q03`.

## 2026-12-08 — Quarter planned and published

- The next three months (2026-12-08 → 2027-03-01) are planned as 6 two-week waves and 58 quests ending in version 0.1 (see [`ROADMAP.md`](ROADMAP.md), [`tanduna/history/quests-dec08.json`](tanduna/history/quests-dec08.json) and [`tanduna/history/quarter-dec08.json`](tanduna/history/quarter-dec08.json)). All 58 are published on Tanduna: `CH-Q02`, `CH-Q03`, `CH-Q11` and `CH-Q12` in an earlier plan, and the other 54 in the quarter plan (approved 2026-12-08 after a passed review). The six waves and their quests are in [`tanduna/history/quarter-dec08.json`](tanduna/history/quarter-dec08.json) and on the [Tanduna roadmap](https://tanduna.com/projects/context-harbor/roadmap).
- The Tanduna roadmap page is generated from [`tanduna/roadmap.json`](tanduna/roadmap.json).
- The old quests `CH-Q04`–`CH-Q09` were split into smaller quests sized for one agent run (`superseded`). `CH-Q10` is back in wave 6 as the first piece of the Adapter Conformance Kit.
- Project images (cover plus three illustrations) were generated with Codex and saved in `docs/assets/tanduna/` with [`images.json`](docs/assets/tanduna/images.json); see [`IMAGES.md`](docs/assets/tanduna/IMAGES.md). All four are on the Tanduna project page, cover first (2026-12-09).
