# Context Harbor

Context Harbor is an open-source, local-first context standard, TypeScript/Node CLI, and MCP/HTTP projection server built to end AI memory lock-in forever: own your sourced facts, preferences, and decisions in an inspectable local archive and plug any AI assistant (Claude Code, Codex, Cursor, ChatGPT, or local models) into your exact context in under 60 seconds — with full source lineage, conflict visibility, and instant revocation.

![Context Harbor: aspirational vision concept, not a product screenshot](assets/vision-concept.png)

## Status

**Active v0.1 build (Q1 / W1 in progress).** Direction, 12-month Q1–Q4 roadmap, repository governance, CI, and 12 scoped contributor quests are live. We are building the TypeScript/Node 22+ schema, conflict/deletion engine, bounded local archive CLI, and dual-transport MCP/HTTP projection server milestone by milestone. See [`PROGRESS.md`](PROGRESS.md) for current landed work and [`ROADMAP.md`](ROADMAP.md) for the full 12-month vision and quarterly plan.

## What Context Harbor Changes

- **Switch AI tools in 60 seconds, not weeks:** Carry one user-owned context layer across Claude, Codex, Cursor, ChatGPT, and local models instead of re-explaining your work in every new vendor silo.
- **Lineage over black-box magic:** Every record strictly separates `stated_preference`, `sourced_fact`, and `uncertain_inference`, links to its source and timestamp, surfaces conflicts instead of hiding them behind a fake truth score, and preserves original evidence whenever you amend a fact.
- **Sharp, honest permissions:** Grant each assistant only the scopes it needs, inspect exactly what it can see, and cut off future access immediately on expiry or revocation — while stating plainly that revocation cannot erase data already delivered to a third-party provider.
- **Explicit Year-1 boundaries:** No hosted multi-tenant SaaS cloud, no automatic whole-device scanning, and no opaque RAG/embeddings without verifiable source lineage.

## How to Run

Requires **Node.js 22+**.

```sh
git clone https://github.com/thepianistdirector/context-harbor.git
cd context-harbor

# Run repository governance and quest validation
node scripts/validate-repo.mjs
```

As W1–W3 TypeScript runtime PRs land, you can also run:

```sh
npm run typecheck
npm test
```

## How to Contribute

Context Harbor welcomes both human contributors and agent-assisted PRs — via **Tanduna** or directly through **GitHub**:

1. **Pick a quest on Tanduna:** Browse [Context Harbor on Tanduna (`tanduna.com`)](https://tanduna.com/projects/context-harbor), inspect the machine-readable quest catalog in [`tanduna/quests.json`](tanduna/quests.json), or claim a matching [`quest` GitHub issue](https://github.com/thepianistdirector/context-harbor/issues?q=is%3Aissue+is%3Aopen+label%3Aquest).
2. **Or open a GitHub PR directly:** Read [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`AGENTS.md`](AGENTS.md), branch from `main`, write a failing test first, run the quest's test command, and submit a focused PR.
3. **Great starting quests (`good first issue`):** `CH-Q01` (typed schema & walkthrough), `CH-Q02` (conflict & deletion fixtures), `CH-Q03` (JSON Schemas), `CH-Q06` (open-format export/reopen), `CH-Q07` (CLI conflict-diff formatter), and `CH-Q11` (source-file staleness detector).

## Related Work

- [Mem0](https://github.com/mem0ai/mem0)
- [Solid](https://solidproject.org/about)

These are related open references, not partners or endorsements. Dependencies and licenses are evaluated before adoption.

## License

Published under [GNU AGPL-3.0](LICENSE). See [`assets/README.md`](assets/README.md) for concept image provenance.
