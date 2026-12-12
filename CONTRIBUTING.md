# Contribute a reproducible check

Start with [one concrete failure](docs/quests.md). For example, write a row in the CH-Q12 threat table describing a cached token after revocation. Specify what the next request must return and which previously delivered copy may remain.

## Before changing files

1. Read [AGENTS.md](AGENTS.md), [progress](PROGRESS.md) and the [published quest](https://tanduna.com/projects/context-harbor/quests). Verify its ID, revision hash, base, claim, model instructions, paths, line budget and evidence. The [catalog](tanduna/quests.json) is a dated snapshot. Earlier issues and historical plans can name replaced work.
2. Check prerequisite **outputs** on current main. Compare the saved base against main. Resolve any mismatch, missing interface or path conflict with the maintainer before submission. Never widen a fence yourself.
3. For Tanduna credit, claim the available quest with your linked account and use the exact branch or Quest line from the brief. A GitHub draft alone cannot reserve work. For independent proposals check open PRs and claims for overlap. Disclose any missing eligibility.
4. Read the pinned versions of [contribution rules](.agents/skills/tanduna-contribution/SKILL.md) and [domain checks](.agents/skills/context-harbor-validation/SKILL.md). Record the actual model and effort when available. A requested model name proves nothing about execution.

## Prove one outcome

Use Node.js 22+ in a remote workspace. Branch from the verified base. Keep a single outcome per draft and aim below 600 changed lines. Use the published size limit and explain any overage. Use synthetic data in temporary directories. Never submit personal files, secrets or real transcripts.

Write a failing test or repeatable manual check. Save the failure, implement the fix and run the brief's commands plus the repository checks from the root.

```sh
npm install --ignore-scripts --no-package-lock --no-audit --no-fund
node scripts/validate-repo.mjs
npm run typecheck
npm test
```

In the PR, identify the quest and revision, base and head, scope and limitations. Include the required Built-by line for agent work. Map each criterion to its command, expected result, actual output and PASS, FAIL or NOT RUN. Link CI on this head. Include a negative control.

## Acceptance

Maintainers reproduce the checks and inspect both independent current-head APPROVE records from Opus 5.5 and Gemini 4 Neon alongside green CI. A workflow status alone is insufficient. A new commit needs fresh review. Record progress only after the corresponding event. Completion requires a verified merge meeting all criteria.

See [the license](LICENSE) before contributing. Submit only material you can license under AGPL-3.0.
