# Blockers

Items requiring owner (Lucas) action or external platform availability. Removed once resolved.

## 2026-12-08 — Project images not yet on the Tanduna page
Blocked on: Tanduna's MCP cannot upload project images yet (the root is adding `tanduna.projects.add_image`).
Recommendation: upload `docs/assets/cover.png` first (position 0), then the other three with the alt text in `docs/assets/IMAGES.md`, as soon as the tool is live.

## 2026-12-08 — `review-bound` status can be forged by a same-repo workflow
Blocked on: a GitHub App token kept in a `main`-only environment, required as the status source in branch protection (repo settings are owner-only).
Recommendation: until then, maintainers check the verdict records on the PR for the current head before merging, not the status alone (see `AGENTS.md`).
