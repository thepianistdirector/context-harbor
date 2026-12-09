# Blockers

Items requiring owner (Lucas) action or external platform availability. Removed once resolved.

## 2026-12-08 — Project images not yet on the Tanduna page
Blocked on: `tanduna.projects.add_image` accepts only inline base64, which an agent cannot pass intact; an `imageUrl` option for files in the connected repo is coming.
Recommendation: once it is live, upload the four files listed in `docs/assets/tanduna/images.json` (cover first, with `cover: true`), using their alt text.

## 2026-12-08 — `review-bound` status can be forged by a same-repo workflow
Blocked on: a GitHub App token kept in a `main`-only environment, required as the status source in branch protection (repo settings are owner-only).
Recommendation: until then, maintainers check the verdict records on the PR for the current head before merging, not the status alone (see `AGENTS.md`).
