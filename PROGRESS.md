# Progress

Current status of Context Harbor (`thepianistdirector/context-harbor`).

## 2026-12-08 — Tanduna Launch Readiness & Ambitious 12-Month Direction Locked

- **Direction & ambition approved by owner (Lucas):**
  - Bold 12-month vision (`2026-12-08-context-harbor-context-harbor-north-star-e30264`, `2026-12-08-context-harbor-context-harbor-ambition-direct-72710d`): End AI memory lock-in with a sovereign local-first standard, TypeScript/Node CLI, and MCP/HTTP server enabling under-60-second multi-assistant onboarding, full provenance, Adapter Conformance Kit, team ownership without leakage, and Context Harbor Standard v1.0.
  - First users/contributors (`2026-12-08-context-harbor-context-harbor-first-users-e4ad4b`): Developers and power users switching across multiple AI assistants and coding agents daily.
  - v0.1 proof & stack (`2026-12-08-context-harbor-context-harbor-first-release-48c1d1`): TypeScript/Node 22+ (CLI + local MCP/HTTP) proving selective file import with lineage, correction/revocation, and serving the same scoped projection to two distinct clients.
  - Year-1 out of scope (`2026-12-08-context-harbor-context-harbor-out-of-scope-f82519`): No hosted multi-tenant SaaS cloud, no automatic whole-device scanning, no opaque RAG/embeddings without verifiable lineage.
  - CI (`2026-12-08-context-harbor-context-harbor-ci-github-hoste-813aac`): Public repo runs GitHub Actions on free hosted `ubuntu-latest` runners.
- **Contributor readiness (T1 — in progress):**
  - Updated `ROADMAP.md` (full Q1–Q4 ambitious arc + W1–W6 milestones), `AGENTS.md`, `README.md`, `CONTRIBUTING.md`, `PROGRESS.md`, and `BLOCKERS.md`.
  - Authored 12 scoped quests in `tanduna/quests.json` laddering from Q1 v0.1 foundations up to Q2 freshness/auditability and Q3 Adapter Conformance Kit.
  - Verified `LICENSE` is GNU AGPL-3.0 and detected by GitHub as `AGPL-3.0`.
  - Added repository validator (`scripts/validate-repo.mjs`), `.github/review-models.json`, and GitHub Actions CI workflow on `ubuntu-latest` (`review-bound` workflow follows in T2 once the base allowlist is on `main`).

## Next Up (v0.1 Autonomous Build)

- **T2 (W1-T1):** TypeScript/Node 22 workspace bootstrap + typed context schema, provenance, correction history, validator, and two-assistant walkthrough.
- **T3 (W1-T2):** Conflict, staleness, expiry, revocation, and third-party copy fixtures + deterministic projection evaluator.
- **T4 (W2-T1):** Atomic local archive store + bounded explicit-path file importer with source lineage.
- **T5 (W2-T2):** Inspect, correct, revoke, and open-format export/reopen flows.
- **T6 (W3-T1 + W3-T2):** Local HTTP projection API + MCP stdio server + two reference clients + revocation/expiry enforcement.
