# Context Harbor

Context Harbor is an open-source, local-first context standard, TypeScript/Node CLI, and MCP/HTTP projection server being built to end AI memory lock-in: the goal is to let developers and power users own their sourced facts, preferences, and decisions in an inspectable local archive and connect any AI assistant (Claude Code, Codex, Cursor, ChatGPT, or local models) to scoped context in under 60 seconds — with full source lineage, conflict visibility, and instant revocation.

![Context Harbor: aspirational vision concept, not a product screenshot](assets/vision-concept.png)

## Status

**Foundation landed (Q1 / W1).** The 12-month Q1–Q4 roadmap, 12 scoped contributor quests, CI, and the foundation every other quest builds on are merged: a strict TypeScript/Node 22 workspace and the typed context model (`CH-Q01`: three epistemic record kinds, mandatory provenance, non-destructive correction chains, sharing grants, runtime validators and tests). The CLI and the MCP/HTTP projection server are **not shipped yet**; they are open quests (`CH-Q02` onward). See [`PROGRESS.md`](PROGRESS.md) for current landed work and [`ROADMAP.md`](ROADMAP.md) for the full 12-month vision and quarterly plan.

## What Context Harbor Aims to Change (Roadmap Targets)

- **Fast tool switching (Q2 target: under 60 seconds):** Carry one user-owned context layer across Claude, Codex, Cursor, ChatGPT, and local models instead of re-explaining your work in every vendor silo.
- **Lineage over black-box magic (Q1 target):** Every record separates `stated_preference`, `sourced_fact`, and `uncertain_inference`, links to its source and timestamp, surfaces conflicts instead of hiding them behind a fake truth score, and preserves original evidence whenever you amend a fact.
- **Sharp, honest permissions (Q1 target):** Grant each assistant only the scopes it needs, inspect what it can see, and cut off future access immediately on expiry or revocation — while stating plainly that revocation cannot erase data already delivered to a third-party provider.
- **Explicit Year-1 boundaries:** No hosted multi-tenant SaaS cloud, no automatic whole-device scanning, and no opaque RAG/embeddings without verifiable source lineage.

## How to Run

Requires **Node.js 22+**.

```sh
git clone https://github.com/thepianistdirector/context-harbor.git
cd context-harbor

npm install
node scripts/validate-repo.mjs   # repository and quest validation
npm run typecheck
npm test
```

## How to Contribute

Context Harbor welcomes both human contributors and agent-assisted PRs — via **Tanduna** or directly through **GitHub**:

1. **Pick an open quest:** Inspect the active quest catalog in [`tanduna/quests.json`](tanduna/quests.json). The [project roadmap is on Tanduna](https://tanduna.com/p/context-harbor); its quests are not claimable there yet (see [`BLOCKERS.md`](BLOCKERS.md)). Earlier pre-launch design contracts remain archived in [`TASKS.md`](TASKS.md).
2. **Claim on GitHub:** Search [open GitHub issues](https://github.com/thepianistdirector/context-harbor/issues?q=is%3Aissue+is%3Aopen) for your chosen `CH-Q*` ID before starting. Comment on the existing issue to claim it — or, if none exists yet, open a new issue titled with the `CH-Q*` ID — then follow [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`AGENTS.md`](AGENTS.md).
3. **Ready right now:**
   - `CH-Q02` — Conflict, staleness, revocation and deletion fixtures with a deterministic projection evaluator (the next step on the critical path)
   - `CH-Q03` — JSON Schema definitions for records, grants and exports
   - `CH-Q11` (`good first issue`) — Multi-assistant MCP/HTTP onboarding guides & config templates
   - `CH-Q12` (`good first issue`) — Threat model & third-party copy boundary specification

## Related Work

- [Mem0](https://github.com/mem0ai/mem0)
- [Solid](https://solidproject.org/about)

These are related open references, not partners or endorsements. Dependencies and licenses are evaluated before adoption.

## License

Published under [GNU AGPL-3.0](LICENSE). See [`assets/README.md`](assets/README.md) for concept image provenance.
