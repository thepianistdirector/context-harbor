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
  - Unlocks `CH-Q02` and `CH-Q03`.

## 2026-12-08 — Quarter planned and published

- The next three months (2026-12-08 → 2027-03-01) are planned as 6 two-week waves and 58 quests ending in version 0.1 (see [`ROADMAP.md`](ROADMAP.md), [`tanduna/quests.json`](tanduna/quests.json) and [`tanduna/quarter-plan.json`](tanduna/quarter-plan.json)). All 58 are published on Tanduna: `CH-Q02`, `CH-Q03`, `CH-Q11` and `CH-Q12` in an earlier plan, and the other 54 in the quarter plan (approved 2026-12-08 after a passed review). The six waves and their quests are in [`tanduna/quarter-plan.json`](tanduna/quarter-plan.json) and on the [Tanduna roadmap](https://tanduna.com/projects/context-harbor/roadmap).
- The Tanduna roadmap page is generated from [`tanduna/roadmap.json`](tanduna/roadmap.json).
- The old quests `CH-Q04`–`CH-Q09` were split into smaller quests sized for one agent run (`superseded`). `CH-Q10` is back in wave 6 as the first piece of the Adapter Conformance Kit.
- Project images (cover plus three illustrations) were generated with Codex and saved in `docs/assets/tanduna/` with [`images.json`](docs/assets/tanduna/images.json); see [`IMAGES.md`](docs/assets/tanduna/IMAGES.md). All four are on the Tanduna project page, cover first (2026-12-09).

## Next Up (open to contributors)

The critical path to v0.1 is the evaluator (`CH-Q02`), then the archive (`CH-Q13`), the import core (`CH-Q18`), the `harbor` command (`CH-Q24`), grants (`CH-Q31`), the projection service (`CH-Q36`), the MCP and HTTP servers (`CH-Q38`, `CH-Q39`) and the end-to-end journey (`CH-Q45`). Unreviewed maintainer drafts on branches `task/T3`–`task/T6` predate this plan. They may be read for ideas but are not a base.
