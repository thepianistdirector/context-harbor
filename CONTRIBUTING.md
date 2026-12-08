# Contributing to Context Harbor

Welcome! You can contribute to Context Harbor either through **[Tanduna](https://tanduna.com/projects/context-harbor)** or directly via a **GitHub pull request**. Both human contributors and agent-assisted workflows are welcome — accepted, well-tested, focused changes matter more than generated volume.

## 1. Pick a Scoped Task

- Browse open quests in [`tanduna/quests.json`](tanduna/quests.json), on [Tanduna](https://tanduna.com/projects/context-harbor), or in [GitHub Issues labeled `quest`](https://github.com/thepianistdirector/context-harbor/issues?q=is%3Aissue+is%3Aopen+label%3Aquest).
- New to the repo? Filter for `good first issue` + `quest`.
- Check each quest's `dependsOn`, `scopePaths`, `acceptanceCriteria`, and `testCommand` before starting. Comment on the matching GitHub issue (or claim the quest on Tanduna) to avoid overlapping work.

## 2. Read the Project Rules

- Read [`AGENTS.md`](AGENTS.md) for architecture, stack (TypeScript on Node.js 22+), and domain invariants.
- Read [`ROADMAP.md`](ROADMAP.md) and [`PROGRESS.md`](PROGRESS.md) to see what is already built and what is explicitly out of scope.
- If you are running a Tanduna-scoped agent contribution, also load the repo's validation and contribution skills:
  - [`.agents/skills/tanduna-contribution/SKILL.md`](.agents/skills/tanduna-contribution/SKILL.md)
  - [`.agents/skills/context-harbor-validation/SKILL.md`](.agents/skills/context-harbor-validation/SKILL.md)

## 3. Build Test-First on a Branch

1. Fork or branch from the current `main` commit (never commit directly to `main`).
2. Keep changes within the quest's `scopePaths` and aim for small, reviewable PRs (ideally under ~600 changed lines).
3. Write a failing test or reproducible check first, then implement the smallest change that makes it pass.
4. Run the verification checks locally or in CI:
   ```sh
   node scripts/validate-repo.mjs
   # Once package.json is present:
   npm run typecheck
   npm test
   ```
5. Never commit credentials, personal files, or unconsented real user data. Always use synthetic fixtures.

## 4. Open a Pull Request

Include in your PR description:
- Which quest ID or GitHub issue the PR addresses.
- What problem it solves and how to verify it.
- Real command output for each acceptance criterion (mark anything unrun honestly — never fabricate passing output).
- Any remaining limitations or follow-up ideas kept out of scope.

Every PR is checked by GitHub Actions CI. Maintainers review for correctness, domain invariants (provenance, epistemic separation, honest revocation/deletion), and minimal scope before merging.

## License

All contributions are licensed under [GNU AGPL-3.0](LICENSE). Contribute only material you have the right to publish under AGPL-3.0, with proper attribution for any third-party code or assets.
