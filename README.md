# Context Harbor

**Your AI context, on your computer, shared only on your terms.** Context Harbor is being built to keep the preferences, facts and decisions your AI assistants need in an archive on your own machine that you can read. Every item will say where it came from, and you will choose exactly what each assistant may see: Claude Code, Codex, Cursor or a local model. The goal: connect a new assistant in under a minute, and cut any of them off at once. It is open source (AGPL-3.0): a TypeScript/Node command-line tool, a local MCP/HTTP server and an open format.

![A small harbor at dusk: a lit warehouse holds the user's crates of context, and each boat receives only the crates its pier gate allows (illustration)](docs/assets/tanduna/cover.jpg)

## Status

**What works today:** the typed context model on strict TypeScript/Node 22. It has three kinds of record (stated preference, sourced fact, uncertain inference), mandatory provenance, correction history that keeps the original, sharing grants, runtime validators and CI.

**What does not exist yet:** the `harbor` command, the importers, and the MCP and HTTP servers. The next three months (December 8 to March 1) are planned as 6 two-week waves and 58 quests that end in **version 0.1**: import the files you choose, correct what was learned, and connect two different assistants to the same permissioned context, and revoke either one instantly. See [`ROADMAP.md`](ROADMAP.md) for the waves, the 12-month plan and where the project is heading over 3 and 5 years, and [`PROGRESS.md`](PROGRESS.md) for what has landed.

## What Context Harbor changes

- **Switch assistants without starting over.** One context layer that you own works across Claude, Codex, Cursor, ChatGPT and local models.
- **Know where every fact came from.** Each record is a stated preference, a sourced fact or an uncertain inference, linked to its source. Conflicts stay visible, and corrections keep the original evidence.
- **Share sharply, revoke honestly.** Each assistant sees only its grant. Revoking blocks future reads immediately, and the tool says plainly that copies already sent to a provider cannot be erased.
- **Clear year-1 boundaries.** No hosted multi-tenant cloud, no whole-device scanning, and no opaque retrieval without source lineage.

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

Context Harbor welcomes human contributors and agent-assisted pull requests, through **Tanduna** or directly on **GitHub**:

1. **Pick a quest.** Quests are claimable on [Tanduna](https://tanduna.com/p/context-harbor) once their plan is published, and the source of truth is [`tanduna/quests.json`](tanduna/quests.json). Each quest has a goal, concrete steps, allowed paths, required commands and acceptance criteria. Start with a quest whose dependencies are merged.
2. **Claim it.** Claim it on Tanduna, or comment on (or open) a GitHub issue titled with the quest ID. Then follow [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`AGENTS.md`](AGENTS.md): failing test first, synthetic data only, one focused pull request.
3. **Ready right now:**
   - `CH-Q02`: conflict, staleness, revocation and deletion fixtures with a projection evaluator.
   - `CH-Q03`: JSON Schema definitions for records, grants and exports.
   - `CH-Q11` (`good first issue`): setup guides and config templates for several assistants.
   - `CH-Q12` (`good first issue`): threat model and the boundary for third-party copies.
   - `CH-Q13`: the atomic local archive, which unlocks waves 2 to 7.
   - `CH-Q16` and `CH-Q17` (`good first issue`): stable record fingerprints and a seeded synthetic data generator.

## Related Work

- [Mem0](https://github.com/mem0ai/mem0)
- [Solid](https://solidproject.org/about)

These are related open references, not partners or endorsements. Dependencies and licenses are evaluated before adoption.

## License

Published under [GNU AGPL-3.0](LICENSE). Image prompts and provenance: [`docs/assets/tanduna/IMAGES.md`](docs/assets/tanduna/IMAGES.md) and [`assets/README.md`](assets/README.md).
