# Context Harbor

Switch coding assistants without pasting a private conversation. Take one project rule with you, see who wrote it and decide which assistant can read it next.

**Try today** · Validate a synthetic record on your machine. The TypeScript model and validators are on main. The local archive, command-line tool and assistant connections are planned. No account, chat export or API key is needed for this example.

**Try the draft** · [Run the two-client demo](https://github.com/thepianistdirector/context-harbor/blob/f767ab3c09536b33273a49789b3531b7e9a95135/docs/handoff.md) on the [demo branch](https://github.com/thepianistdirector/context-harbor/tree/feat/one-rule-handoff). Select two or four spaces, inspect the exact export, then revoke one client. Both clients are local test programs.

**First contribution** · Review [the CH-Q12 threat table](https://github.com/thepianistdirector/context-harbor/pull/24). Try to find a case where a cached copy could be mistaken for a fresh read. Suggest a check that tells them apart. [Check the brief and claim before coding](CONTRIBUTING.md).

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

## The handoff we are building

1. Select the Kite rule above. Leave the rest of the notebook local. If another source says four spaces, see both claims and their sources before deciding.
2. Preview the entire outgoing view, including source references and any correction history. A file name itself can be sensitive. Cancel if any field is wrong.
3. Export only the selected view. Reopen it in a second local client and compare the rule and its source. A full owner backup would contain much more.
4. Revoke the first grant and retry both clients. Only the second should receive a fresh view. An already exported file or provider copy can survive revocation.

[Data model](docs/spec/context-model.md) · [Demo milestones](ROADMAP.md) · [Quest checks](docs/quests.md) · [Merged work](PROGRESS.md) · [Tanduna](https://tanduna.com/projects/context-harbor) · [AGPL-3.0](LICENSE)

![Illustration of separate gates controlling which cargo leaves a harbor](docs/assets/tanduna/cover.jpg)
