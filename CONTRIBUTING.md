# Contributing to Context Harbor

Welcome! You can contribute to Context Harbor directly via a **GitHub pull request** or through **[Tanduna](https://tanduna.com/projects/context-harbor)**. Both human contributors and agent-assisted workflows are welcome — focused, well-tested, honest changes matter more than generated volume.

## 1. Pick and Claim a Scoped Quest

- **Active repository quest catalog:** Browse [`tanduna/quests.json`](tanduna/quests.json) for current `CH-Q*` quests. Each quest lists its `status` (`open`, `reserved_maintainer` or `done`), `dependsOn`, `scopePaths`, `acceptanceCriteria`, and `testCommand`.
  - **Start immediately:** Pick an `open` quest whose `dependsOn` quests are all `done` (currently `CH-Q02`, `CH-Q03`, and the `good first issue` quests `CH-Q11` and `CH-Q12`). Open quests with unfinished prerequisites are blocked until those merge.
  - **Avoid duplication:** `done` quests are merged (see [`PROGRESS.md`](PROGRESS.md)); `reserved_maintainer` quests, when any exist, are being built by the maintainer (none are reserved now).
- **How to claim on GitHub:** Search all [open GitHub issues](https://github.com/thepianistdirector/context-harbor/issues?q=is%3Aissue+is%3Aopen) for the `CH-Q*` ID before starting (external contributors cannot apply the `quest` label themselves, so searching all open issues prevents duplicates). Comment on the matching issue, or open a new issue naming the `CH-Q*` ID if none exists yet.
- **Tanduna sync & archived contracts:** The roadmap is on [Context Harbor on Tanduna](https://tanduna.com/p/context-harbor); the `CH-Q*` tasks are not claimable there yet (tracked in [`BLOCKERS.md`](BLOCKERS.md)), so claim through GitHub issues until they appear. Earlier pre-launch design contracts (`W1-T1`–`W6-T2`, pinned to `a288bac`) remain archived for reference in [`TASKS.md`](TASKS.md), [`task-contracts.json`](task-contracts.json), and [`project-plan.json`](project-plan.json).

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
   # Once package.json is present:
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
