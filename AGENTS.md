# Context Harbor — Agent & Maintainer Instructions

Context Harbor is an open-source (AGPL-3.0), local-first portable context standard, TypeScript/Node CLI, and local MCP/HTTP projection server built to end AI memory lock-in: any developer or power user should be able to connect a new AI assistant or coding agent to their exact sourced, permissioned context in under 60 seconds with full provenance, conflict visibility, and instant revocation.

## Owner Decisions (Recorded 2026-12-08)

These decisions govern direction, ambition, stack, and infrastructure for `context-harbor`:

- **12-month vision & ambition** (`2026-12-08-context-harbor-context-harbor-north-star-e30264`, `2026-12-08-context-harbor-context-harbor-ambition-direct-72710d`): Build a sovereign local-first standard + portable CLI & MCP server that ends AI vendor lock-in across Claude, Codex, ChatGPT, Cursor, and future assistants — aiming aggressively for under-60-second multi-assistant onboarding, sub-50ms local projections, an Adapter Conformance Kit, team ownership without leakage, and Context Harbor Standard v1.0 with multi-language SDKs and empirical benchmarks within 12 months.
- **First users & contributors** (`2026-12-08-context-harbor-context-harbor-first-users-e4ad4b`): Developers and power users switching across multiple AI assistants and coding agents daily, plus open-source contributors building importers, fixtures, and bridges.
- **v0.1 proof & initial stack** (`2026-12-08-context-harbor-context-harbor-first-release-48c1d1`): TypeScript on Node.js 22+ (CLI + local MCP/HTTP). Prove selective local file import with lineage, user inspection/correction/revocation, and serving the exact same permissioned projection to two distinct assistant clients.
- **Year-1 out of scope** (`2026-12-08-context-harbor-context-harbor-out-of-scope-f82519`): No hosted multi-tenant SaaS cloud, no automatic whole-device ingestion, and no opaque RAG/embeddings without verifiable source lineage.
- **CI infrastructure** (`2026-12-08-context-harbor-context-harbor-ci-github-hoste-813aac`): This repository is public; GitHub Actions workflows run on GitHub's free hosted `ubuntu-latest` runners (never InstaBox CI), and builds/tests run in CI (or remote dev boxes), not on the maintainer's Mac.

## Stack & Commands

- **Runtime:** Node.js 22+ (`>=22.0.0`), TypeScript (strict mode), ES modules.
- **Testing:** Built-in `node:test` + `node:assert/strict`. Keep dependencies minimal; prefer standard Node libraries over heavy frameworks.
- **Repository governance check:** `node scripts/validate-repo.mjs`
- **Build & tests:**
  - `npm run typecheck`
  - `npm test`

## Core Domain Invariants

Every change touching schemas, storage, importers, projections, or servers must uphold these invariants (see `.agents/skills/context-harbor-validation/SKILL.md`):

1. **Epistemic separation:** Always distinguish `stated_preference`, `sourced_fact`, and `uncertain_inference`. Never collapse records into an unexplained truth score.
2. **Mandatory provenance:** Every record links to an explicit source, timestamp, actor, and scope.
3. **Non-destructive corrections:** User amendments append correction history while preserving the original extracted/imported evidence.
4. **Honest deletion & revocation:** Revocation and expiry block *future* access immediately (even for cached client IDs), while explicitly stating that previously delivered data may remain with a third-party recipient.
5. **Bounded ingestion only:** Never scan or watch the whole device automatically. Only import paths explicitly approved by the user; failed or malformed imports must leave existing records intact.
6. **Non-enumeration:** A scoped client projection must never leak record counts, IDs, or metadata outside its granted scope.

## Workflow & Quality Bar

- Work on one small, reviewable vertical slice per branch and PR (keep diffs focused, under ~600 changed lines where feasible).
- Write a failing acceptance test first (red before the change, green after).
- Keep `PROGRESS.md` current when milestones move; record owner-only blockers in `BLOCKERS.md`.
- Never commit secrets, personal data, or unconsented user files; use synthetic fixtures.
- Before launching any audit, run `node scripts/review-preflight.cjs PR AUTHOR EFFORT REVIEWER_A EFFORT_A REVIEWER_B EFFORT_B` from a trusted default-branch checkout. Stop on failure. The [receipt guide](docs/review-bound.md) covers the active consumer, eligible models and owner evidence path.
- Keep exactly one truthful `Built-by: <model-slug>` line. For `gpt-6.3-astra` also disclose `Built-by-effort: high` or `Built-by-effort: xhigh`. Leave uncertain identities unverified and preserve historical attribution.
- Before integration, inspect the owner records, confirm two independent families outside the author's family approved the current head and comparison base, and check ordinary CI. A same-repository workflow could forge a status. A draft policy cannot authorize itself. A builder correction never counts as an approval.
- License is GNU AGPL-3.0 (`LICENSE`). Do not relicense or alter the license text.
