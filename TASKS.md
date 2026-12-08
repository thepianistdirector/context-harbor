# Context Harbor: task contracts (historical planning baseline)

> **Superseded for active contributions:** This file preserves the pre-launch planning baseline (`a288bac`) and legacy Tanduna task links for historical reference. Active contributor quests are maintained in [`tanduna/quests.json`](tanduna/quests.json) and GitHub issues labeled `quest` (bound to current `main`, with no model restriction). See [`CONTRIBUTING.md`](CONTRIBUTING.md).

Twelve proposed work packages, with named waves and dependency order. None is completed by publishing this document. The linked Tanduna revision is the contribution authority; this repository records the maintainer's intended contract while Tanduna's structured requirement support is being updated.

Every task below names its repository, branch, verified planning commit, preferred model, allowed fallback, immutable public skills, task-specific testing procedure and maintainer acceptance flow. A later implementation task still needs its prerequisite code, a rebased execution revision, narrow file scope and real functional commands. Do not treat the current planning commit as if that future code exists.

The allowed model pair is GPT-6 Astra and Claude Fable 5.1, with the effort stated per task. A model declaration is not independent runtime evidence; unresolved proof remains visible to the maintainer. See [CONTRIBUTING.md](CONTRIBUTING.md) and [the machine-readable authored contracts](task-contracts.json).

## W1-T1 — Specify facts, events and sharing projections

**Wave:** W1 · **Prerequisites:** None; maintainer scope review first

Design typed context records with source, time, scope, expiry and correction history.

**Saved Tanduna task:** [W1-T1](https://tanduna.com/p/context-harbor/tasks/tsk_00fb08c30650afa4a36e29b72b695fd2)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Maintainer accepts the scoped design protocol; this is not product implementation.

**Preferred:** `gpt-6-astra` / medium. **Accepted fallback:** `claude-fable-5-1` / medium. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- Examples distinguish a stated preference, sourced fact and uncertain inference.
- A user-facing walkthrough shows what each of two assistants would receive and why.

### Testing procedure

Create examples for a preference, sourced fact, inference and conflict. Walk two assistant projections record by record and explain inclusion, exclusion, provenance, expiry and correction behavior.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

This task uses the saved reproducible manual protocol. Distinguish paper/synthetic exercises from actual participant or physical observations.

**Evidence artifact:** `docs/work/W1-T1/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.

## W1-T2 — Build conflict and deletion fixtures

**Wave:** W1 · **Prerequisites:** W1-T1

Create synthetic cases covering outdated facts, disagreement, revocation and copied information.

**Saved Tanduna task:** [W1-T2](https://tanduna.com/p/context-harbor/tasks/tsk_4d0da28351268f85d39b7377117639e4)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Prerequisite results must be accepted and integrated. Maintainer publishes a new task revision against that integrated base before execution; runtime work also needs the real harness and exact allowed paths.

**Preferred:** `gpt-6-astra` / high. **Accepted fallback:** `claude-fable-5-1` / high. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- Each fixture has an expected visible result and an explicit unknown where certainty is impossible.
- The deletion contract distinguishes local removal, future access and third-party copies.

### Testing procedure

Create synthetic stale, conflicting, revoked and copied-source fixtures with explicit expected outcomes. Rehearse deletion locally and a subsequent client request; retain the distinction between future refusal and third-party copies.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

This task uses the saved reproducible manual protocol. Distinguish paper/synthetic exercises from actual participant or physical observations.

**Evidence artifact:** `docs/work/W1-T2/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.

## W2-T1 — Import approved files with source lineage

**Wave:** W2 · **Prerequisites:** W1-T1, W1-T2

Implement a bounded local file importer without automatic device-wide discovery.

**Saved Tanduna task:** [W2-T1](https://tanduna.com/p/context-harbor/tasks/tsk_fd7eb10445168879de74be17f5465ab5)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Prerequisite results must be accepted and integrated. Maintainer publishes a new task revision against that integrated base before execution; runtime work also needs the real harness and exact allowed paths.

**Preferred:** `gpt-6-astra` / high. **Accepted fallback:** `claude-fable-5-1` / high. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- Every extracted record links to its original location and import time.
- Unsupported or failed imports leave existing records intact and show a useful error.

### Testing procedure

Import one supported file and inspect every resulting source link and timestamp. Retry, interrupt and submit malformed/unsupported input; compare the existing archive before and after each failure.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

Exact functional commands, fixtures and paths must be ratified in the execution revision once the prerequisite-selected stack/harness exists. Do not claim these future checks ran.

**Evidence artifact:** `docs/work/W2-T1/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.

## W2-T2 — Build inspect, correct and export flows

**Wave:** W2 · **Prerequisites:** W1-T1, W1-T2, W2-T1

Let a person review, amend and export the archive in an open format.

**Saved Tanduna task:** [W2-T2](https://tanduna.com/p/context-harbor/tasks/tsk_6141b3438b03c920233e6f5f7047470c)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Prerequisite results must be accepted and integrated. Maintainer publishes a new task revision against that integrated base before execution; runtime work also needs the real harness and exact allowed paths.

**Preferred:** `claude-fable-5-1` / high. **Accepted fallback:** `gpt-6-astra` / high. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- A correction preserves the distinction between original evidence and user amendment.
- An exported archive reopens without losing lineage or sharing metadata.

### Testing procedure

Correct a record, inspect original evidence and amendment, export, and reopen in a clean workspace. Compare provenance and sharing fields; use keyboard navigation to complete the same review and correction path.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

Exact functional commands, fixtures and paths must be ratified in the execution revision once the prerequisite-selected stack/harness exists. Do not claim these future checks ran.

**Evidence artifact:** `docs/work/W2-T2/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.

## W3-T1 — Serve context to two client integrations

**Wave:** W3 · **Prerequisites:** W2-T1, W2-T2

Implement a provider-neutral projection API and two bounded reference integrations.

**Saved Tanduna task:** [W3-T1](https://tanduna.com/p/context-harbor/tasks/tsk_6f23b74534134c97134e0f5ae6bd3e4d)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Prerequisite results must be accepted and integrated. Maintainer publishes a new task revision against that integrated base before execution; runtime work also needs the real harness and exact allowed paths.

**Preferred:** `gpt-6-astra` / high. **Accepted fallback:** `claude-fable-5-1` / high. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- Both clients receive equivalent permitted facts in a documented fixture.
- A client cannot enumerate facts outside its scope.

### Testing procedure

Request the same approved projection through two different assistant clients. Compare permitted fields and source references; request an out-of-scope record and record its refusal without leaking content.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

Exact functional commands, fixtures and paths must be ratified in the execution revision once the prerequisite-selected stack/harness exists. Do not claim these future checks ran.

**Evidence artifact:** `docs/work/W3-T1/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.

## W3-T2 — Enforce revocation and expiry

**Wave:** W3 · **Prerequisites:** W2-T1, W2-T2, W3-T1

Apply time limits and explicit revocation to future context access.

**Saved Tanduna task:** [W3-T2](https://tanduna.com/p/context-harbor/tasks/tsk_8b56466ccf4f33a3b601020f04349fe1)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Prerequisite results must be accepted and integrated. Maintainer publishes a new task revision against that integrated base before execution; runtime work also needs the real harness and exact allowed paths.

**Preferred:** `gpt-6-astra` / high. **Accepted fallback:** `claude-fable-5-1` / high. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- Expired and revoked grants fail even with cached client identifiers.
- The UI explains that previously delivered data may remain with the recipient.

### Testing procedure

Fetch context with a valid grant, revoke it and repeat; repeat with expiry. Inspect cache behavior and distinguish blocked future reads from information already delivered to a client.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

Exact functional commands, fixtures and paths must be ratified in the execution revision once the prerequisite-selected stack/harness exists. Do not claim these future checks ran.

**Evidence artifact:** `docs/work/W3-T2/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.

## W4-T1 — Model team ownership and departure

**Wave:** W4 · **Prerequisites:** W3-T1, W3-T2

Define shared context, personal context and what changes when someone leaves a team.

**Saved Tanduna task:** [W4-T1](https://tanduna.com/p/context-harbor/tasks/tsk_daa520385a4c78163a4892aeea834325)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Prerequisite results must be accepted and integrated. Maintainer publishes a new task revision against that integrated base before execution; runtime work also needs the real harness and exact allowed paths.

**Preferred:** `gpt-6-astra` / high. **Accepted fallback:** `claude-fable-5-1` / high. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- Tests cover cross-team access, departed users and private corrections.
- People can see which organization owns a record before contributing it.

### Testing procedure

Use separate owner, member and departing-member actors. Change ownership and revoke membership; verify each projection and export boundary before and after departure using synthetic records.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

Exact functional commands, fixtures and paths must be ratified in the execution revision once the prerequisite-selected stack/harness exists. Do not claim these future checks ran.

**Evidence artifact:** `docs/work/W4-T1/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.

## W4-T2 — Resolve concurrent edits and stale sources

**Wave:** W4 · **Prerequisites:** W3-T1, W3-T2, W4-T1

Implement deterministic conflict presentation and refresh behavior.

**Saved Tanduna task:** [W4-T2](https://tanduna.com/p/context-harbor/tasks/tsk_35be161e4aa799a649ba436a821e663d)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Prerequisite results must be accepted and integrated. Maintainer publishes a new task revision against that integrated base before execution; runtime work also needs the real harness and exact allowed paths.

**Preferred:** `gpt-6-astra` / high. **Accepted fallback:** `claude-fable-5-1` / high. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- Conflicting edits are visible rather than silently overwritten.
- Refreshing a removed or changed source updates dependent context without inventing certainty.

### Testing procedure

Edit the same fact concurrently from two clients and then import an older source. Inspect conflict preservation, resolution history and each client's recovered state; no update may disappear silently.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

Exact functional commands, fixtures and paths must be ratified in the execution revision once the prerequisite-selected stack/harness exists. Do not claim these future checks ran.

**Evidence artifact:** `docs/work/W4-T2/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.

## W5-T1 — Publish the adapter conformance kit

**Wave:** W5 · **Prerequisites:** W4-T1, W4-T2

Provide sample adapters and fixtures for permissions, lineage and deletion semantics.

**Saved Tanduna task:** [W5-T1](https://tanduna.com/p/context-harbor/tasks/tsk_3f417009c3ee61680219f07cf48ad11f)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Prerequisite results must be accepted and integrated. Maintainer publishes a new task revision against that integrated base before execution; runtime work also needs the real harness and exact allowed paths.

**Preferred:** `gpt-6-astra` / high. **Accepted fallback:** `claude-fable-5-1` / high. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- A third-party adapter can run the kit independently.
- Deliberately overbroad or provenance-free adapters fail the relevant checks.

### Testing procedure

Implement a second adapter solely from the public contract and run supported, malformed and out-of-scope fixtures. Record version compatibility and a diagnosed unsupported capability.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

Exact functional commands, fixtures and paths must be ratified in the execution revision once the prerequisite-selected stack/harness exists. Do not claim these future checks ran.

**Evidence artifact:** `docs/work/W5-T1/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.

## W5-T2 — Add encrypted backup and restore design

**Wave:** W5 · **Prerequisites:** W4-T1, W4-T2

Implement a bounded recovery path with explicit key ownership and threat assumptions.

**Saved Tanduna task:** [W5-T2](https://tanduna.com/p/context-harbor/tasks/tsk_a125c84be76bf55bcb4327dd2a7ff0ad)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Prerequisite results must be accepted and integrated. Maintainer publishes a new task revision against that integrated base before execution; runtime work also needs the real harness and exact allowed paths.

**Preferred:** `gpt-6-astra` / high. **Accepted fallback:** `claude-fable-5-1` / high. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- A backup restores records and grants without exposing unrelated workspace context.
- Loss of a recovery key and compromise of a client are documented limitations.

### Testing procedure

Back up and restore a real disposable archive, comparing records, grants and context boundaries. Repeat with a wrong key, missing key and interrupted backup; record actual recovery results and the limits of a compromised client.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

Exact functional commands, fixtures and paths must be ratified in the execution revision once the prerequisite-selected stack/harness exists. Do not claim these future checks ran.

**Evidence artifact:** `docs/work/W5-T2/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.

## W6-T1 — Run multi-tool user pilots

**Wave:** W6 · **Prerequisites:** W5-T1, W5-T2

Observe users completing real, consented workflows across two assistants.

**Saved Tanduna task:** [W6-T1](https://tanduna.com/p/context-harbor/tasks/tsk_057b4fc657ce0e5068f7c6f9f05f8911)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Prerequisite results must be accepted and integrated. Maintainer publishes a new task revision against that integrated base before execution; runtime work also needs the real harness and exact allowed paths.

**Preferred:** `gpt-6-astra` / high. **Accepted fallback:** `claude-fable-5-1` / high. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- Compare repeated explanation effort and correction burden against their prior workflow.
- Publish anonymized failure themes and changes without claiming perfect memory.

### Testing procedure

Observe consented users moving a bounded workflow between two AI tools. Record repeated explanations, incorrect context, corrections and abandonment; exclude private source material from the public findings.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

This task uses the saved reproducible manual protocol. Distinguish paper/synthetic exercises from actual participant or physical observations.

**Evidence artifact:** `docs/work/W6-T1/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.

## W6-T2 — Measure context quality and maintenance cost

**Wave:** W6 · **Prerequisites:** W5-T1, W5-T2

Evaluate stale retrieval, irrelevant context, local resource use and connector failures.

**Saved Tanduna task:** [W6-T2](https://tanduna.com/p/context-harbor/tasks/tsk_1e4220d9321b0237b52b8fd14e97d6b3)

**Repository:** [https://github.com/thepianistdirector/context-harbor](https://github.com/thepianistdirector/context-harbor) · **Branch:** `main`

**Planning base commit:** [`a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd`](https://github.com/thepianistdirector/context-harbor/commit/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd)

**Execution gate:** Prerequisite results must be accepted and integrated. Maintainer publishes a new task revision against that integrated base before execution; runtime work also needs the real harness and exact allowed paths.

**Preferred:** `gpt-6-astra` / high. **Accepted fallback:** `claude-fable-5-1` / high. Other models require a maintainer revision before work.

**Required skills:** [contribution protocol](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md), at the linked immutable versions.

### Acceptance criteria

- Results separate retrieval quality from model answer quality.
- Set supported source and archive limits using measured performance.

### Testing procedure

Run a fixed labeled context set through the maintained adapters and inspect stale, conflicting and missing records. Publish error categories, correction time and measured operating cost with dataset and version limits.

Record setup/fixtures, actions, expected and observed results, relevant logs or artifacts, and PASS / FAIL / NOT RUN for each criterion.

Existing baseline checks (repository root; identity and patch hygiene only):

```sh
git rev-parse HEAD
git status --short
git diff --check a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd
```

Exact functional commands, fixtures and paths must be ratified in the execution revision once the prerequisite-selected stack/harness exists. Do not claim these future checks ran.

**Evidence artifact:** `docs/work/W6-T2/acceptance.md` plus the actual patch, fixtures and logs within the approved task scope.

### Acceptance workflow

1. Contributor identifies the saved Tanduna task revision, repository/base, accepted prerequisites, selected primary or fallback model and effort, and exact required skill versions.
2. Contributor performs the task-specific testing procedure and maps each original acceptance criterion to setup, expected result, observed result and reproducible evidence. Failed and unrun checks remain visible.
3. Maintainer reproduces the material checks, reviews the scoped patch or design artifact and verifies the stated model/skill evidence. Unsupported model claims or missing evidence remain unresolved rather than accepted automatically.
4. Maintainer records acceptance or requested changes against the reviewed revision. A passing format check, generated patch or completed model invocation does not by itself satisfy the task.
