# Context Harbor

**Take your reasoning with you.** Switch coding assistants without handing over a private conversation. Keep the source of a decision, why you made it and what would change your mind.

In this fictional case, a team paused offline sync five years ago after a merge lost edits. One lab note now recommends restarting. Can a different assistant explain when to try again in Spanish without seeing a private notebook?

**On main** · The TypeScript library validates records and grants. [Try one rule below](#try-one-convention).

**In the [research notebook draft](https://github.com/thepianistdirector/context-harbor/blob/4f7da1f34be54361afe453d32203fd86a4b80e72/docs/notebook.md)** · Compare sources, preview the exact export, send it through an independent Python reader and correct a bad suggestion. Revoke one client and see why an earlier copy still exists.

**First contribution** · Try a question that should receive no answer. For example, ask why an unrelated project was cancelled. Record the exact response and check that it reveals no hidden IDs. See the [test index](docs/quests.md) and [contribution rules](CONTRIBUTING.md) before claiming work.

## Try the five-year switch

Use a fresh folder with Node 22+, npm and Python 3.11+. This checks out the draft branch. Use the synthetic notebook only. No model account or private files are needed.

```sh
git clone --single-branch --branch feat/notebook-walkthrough https://github.com/thepianistdirector/context-harbor.git harbor-demo
cd harbor-demo
npm install --ignore-scripts --no-package-lock --no-audit --no-fund
npm run notebook
```

Type `hold` to choose the more cautious decision. Review the JSON. Type `send` to transfer just that selection locally. When the editor proposes a single review, type `reject` or enter a stronger condition. Check the new preview before typing `accept`. The reader stays connected when the editor loses access. All edits in this rehearsal are temporary.

The assistant classifies a narrow range of English questions and quotes existing wording. A person supplied the translation. The wrong suggestion is scripted. [Keep an editable version](https://github.com/thepianistdirector/context-harbor/blob/4f7da1f34be54361afe453d32203fd86a4b80e72/docs/decision-packs.md) or [test MCP and local HTTP](https://github.com/thepianistdirector/context-harbor/blob/4f7da1f34be54361afe453d32203fd86a4b80e72/docs/decision-transports.md) separately. No named provider integration has been certified.

## Try one convention

Use Node.js 22+ and npm. From a new checkout, install development dependencies and build the library.

```sh
git clone https://github.com/thepianistdirector/context-harbor.git
cd context-harbor
npm install --ignore-scripts --no-package-lock --no-audit --no-fund
npm run build
```

Paste this into a POSIX shell in the repository. It reads no project files beyond the built library.

```sh
node --input-type=module <<'JS'
import { validateContextRecord } from './dist/src/index.js'
const claim = 'Use two spaces for indentation.'
const createdAt = '2026-12-11T10:00:00Z'
const rule = {
  id: 'indent', subject: 'indentation', kind: 'stated_preference',
  scopes: ['project:kite'], claim, originalClaim: claim, corrections: [], createdAt,
  provenance: { sourceType: 'local_file', sourceRef: 'kite.md#L3',
    actor: 'demo-author', capturedAt: createdAt }
}
console.log(validateContextRecord(rule).ok)
console.log(validateContextRecord({ ...rule, provenance: undefined }).issues[0].path)
JS
```

Expect `true`, then `provenance`. Remove the source and the record fails validation. A valid record says where a claim came from. Validation alone cannot prove the claim is true or grant permission to share it.

## What should travel?

The decision, evidence and reopening condition you inspected. A reference can reveal a filename or author, so check every field. Keep owner history and unrelated work local. A scoped export can be read offline after revocation. It carries no authority to request another copy or change your notebook.

[Data model](docs/spec/context-model.md) · [Roadmap](ROADMAP.md) · [Agent workflow](docs/decision-workflow.md) · [Progress](PROGRESS.md) · [Tanduna](https://tanduna.com/projects/context-harbor) · [AGPL-3.0](LICENSE)

![Illustration of separate gates controlling which cargo leaves a harbor](docs/assets/tanduna/cover.jpg)
