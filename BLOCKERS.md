# Blockers

Items requiring owner (Lucas) action or external platform availability. Removed once resolved.

## 2026-12-08 — `CH-Q*` tasks on Tanduna await web publication
Blocked on: the 11 open quests (`CH-Q02`–`CH-Q12`) were loaded on Tanduna at ~15:00Z through its MCP, which creates them only as unpublished maintainer drafts (project totals: 11 open, 11 unpublished, 0 available). The owner must approve them in Tanduna's web publication flow before collaborators can claim them there. (An earlier attempt at ~14:24Z failed with Cloudflare error 1102 while Tanduna was overloaded; fixed on Tanduna's side at ~14:55Z.)
Recommendation: Lucas publishes the 11 drafts on https://tanduna.com/p/context-harbor. Until then GitHub issues and `tanduna/quests.json` are the claimable source.

## 2026-12-08 — `review-bound` status can be forged by a same-repo workflow
Blocked on: a GitHub App token kept in a `main`-only environment, required as the status source in branch protection (repo settings are owner-only).
Recommendation: until then, maintainers check the verdict records on the PR for the current head before merging, not the status alone (see `AGENTS.md`).
