# Blockers

Items requiring owner (Lucas) action or external platform availability. Removed once resolved.

## 2026-12-08 — Tanduna task drafts need web publication
Blocked on: Tanduna's MCP creates tasks only as unpublished maintainer drafts; the web publication flow must review and approve each before collaborators can claim it.
Recommendation: Lucas (project owner on Tanduna) approves the `CH-Q*` drafts on https://tanduna.com/p/context-harbor. Until then GitHub issues and `tanduna/quests.json` are the claimable source.

## 2026-12-08 — `review-bound` status can be forged by a same-repo workflow
Blocked on: a GitHub App token kept in a `main`-only environment, required as the status source in branch protection (repo settings are owner-only).
Recommendation: until then, maintainers confirm before merging that `gh run list --workflow review-bound.yml --commit <sha>` shows this workflow posted the status (see `AGENTS.md`).
