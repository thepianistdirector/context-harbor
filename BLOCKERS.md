# Blockers

Items requiring owner (Lucas) action or external platform availability. Removed once resolved.

## 2026-12-08 — `CH-Q*` tasks not yet on Tanduna
Blocked on: (1) on 2026-12-08 ~14:24Z Tanduna's task API returned Cloudflare error 1102 (worker exceeded resource limits) for create and list calls, so no task was loaded; (2) once loaded, Tanduna's MCP creates tasks only as unpublished maintainer drafts that the owner must approve in the web publication flow. The project page already carries the roadmap.
Recommendation: load the open quests from `tanduna/quests.json` once the API recovers, then Lucas approves the drafts on https://tanduna.com/p/context-harbor. Until then GitHub issues and `tanduna/quests.json` are the claimable source.

## 2026-12-08 — `review-bound` status can be forged by a same-repo workflow
Blocked on: a GitHub App token kept in a `main`-only environment, required as the status source in branch protection (repo settings are owner-only).
Recommendation: until then, maintainers check the verdict records on the PR for the current head before merging, not the status alone (see `AGENTS.md`).
