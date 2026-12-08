# Contributing to Context Harbor

Welcome! You can contribute to Context Harbor directly via a **GitHub pull request** or through **[Tanduna](https://tanduna.com/projects/context-harbor)**. Both human contributors and agent-assisted workflows are welcome — focused, well-tested, honest changes matter more than generated volume.

## 1. Pick and Claim a Scoped Quest

- **Quest catalog:** [`tanduna/quests.json`](tanduna/quests.json) holds the quarter's 58 quests in 6 two-week waves (see [`ROADMAP.md`](ROADMAP.md) and [`tanduna/quarter-plan.json`](tanduna/quarter-plan.json)). Each quest lists its `wave`, `status` (`open`, `reserved_maintainer`, `done`, `superseded` or `deferred`), `dependsOn`, `scopePaths`, `acceptanceCriteria` and `testCommand`. The same quests are claimable, once their plan is published, on [Context Harbor on Tanduna](https://tanduna.com/p/context-harbor).
  - **Start immediately:** pick an `open` quest whose `dependsOn` quests are all merged. Wave 1 (`CH-Q02`, `CH-Q03`, `CH-Q11`, `CH-Q12`) and the wave 2 quests `CH-Q13`, `CH-Q16` and `CH-Q17` are open now. A quest with unfinished prerequisites is blocked until they merge.
  - **Avoid duplication:** `done` quests are merged (see [`PROGRESS.md`](PROGRESS.md)). `superseded` quests (`CH-Q04`–`CH-Q09`) were split into the smaller quests named in their `supersededBy`. `CH-Q10` (Adapter Conformance Kit) is `deferred` to Q3.
- **How to claim:** claim the quest on Tanduna, or search [open GitHub issues](https://github.com/thepianistdirector/context-harbor/issues?q=is%3Aissue+is%3Aopen) for its `CH-Q*` ID and comment there (or open an issue naming the ID if none exists).
- **Archived contracts:** earlier pre-launch design contracts (`W1-T1`–`W6-T2`, pinned to `a288bac`) remain for reference in [`TASKS.md`](TASKS.md), [`task-contracts.json`](task-contracts.json) and [`project-plan.json`](project-plan.json).

## 2. Read the Project Rules

- Read [`AGENTS.md`](AGENTS.md) for architecture, stack (TypeScript on Node.js 22+), and domain invariants.
- Read [`ROADMAP.md`](ROADMAP.md) and [`PROGRESS.md`](PROGRESS.md) to see what is shipped vs. planned and what is out of scope.
- **Repository skills:**
  - [`.agents/skills/context-harbor-validation/SKILL.md`](.agents/skills/context-harbor-validation/SKILL.md) defines the domain validation invariants for all `CH-Q*` quests.
  - `CH-Q*` quests in `tanduna/quests.json` bind to current `main` with **no model restriction**. The pinned-revision / model-pair protocol in [`.agents/skills/tanduna-contribution/SKILL.md`](.agents/skills/tanduna-contribution/SKILL.md) applies only to archived pre-launch Tanduna task revisions in [`TASKS.md`](TASKS.md).

## 3. Build Test-First on a Branch

1. Fork or branch from the current `main` commit (never commit directly to `main`).
2. Keep changes within the quest's `scopePaths` and aim for small, reviewable PRs (ideally under ~600 changed lines).
3. Write a failing test or reproducible check first, then implement the smallest change that makes it pass.
4. Run the verification checks:
   ```sh
   node scripts/validate-repo.mjs
   npm run typecheck
   npm test
   ```
5. Never commit credentials, personal files, or unconsented real user data. Always use synthetic fixtures.

## 4. Open a Pull Request

Include in your PR description:
- Which `CH-Q*` quest ID or GitHub issue the PR addresses.
- What problem it solves and how to verify it.
- Real command output for each acceptance criterion (mark anything unrun honestly — never fabricate passing output).
- Any remaining limitations or follow-up ideas kept out of scope.

Every PR is checked by GitHub Actions CI (`ubuntu-latest`). Maintainers review for correctness, domain invariants (provenance, epistemic separation, honest revocation/deletion), and minimal scope before merging.

## License

All contributions are licensed under [GNU AGPL-3.0](LICENSE). Contribute only material you have the right to publish under AGPL-3.0, with proper attribution for any third-party code or assets.
