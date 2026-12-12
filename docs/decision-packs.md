# Reopen a decision without the original assistant

In 2026 a synthetic team paused offline sync because a merge lost edits. Five years later, another contributor needs to know what would justify a new trial. The owner has supplied both English and Spanish wording. No model account, translation service or remote storage is required.

Build the draft with Node 22+ after installing development dependencies. The independent example reader uses Python 3.11+ and its standard library. Run these commands at the repository root in a POSIX shell.

```sh
npm run build
notebook=fixtures/decisions/kite.json
cli=dist/src/decisions/cli.js
node "$cli" preview "$notebook" reader md
node "$cli" preview "$notebook" reader json
```

Check the source, actor, date, decision, reason and reopening condition. The Markdown and JSON views have **different** digests. Look for the Spanish translation in the JSON. Neither the private item nor the unselected predecessor should travel. Stop here to decline. The preview itself contains the selected data, so use a private terminal.

For this synthetic fixture only, copy the JSON digest printed to stderr into the first command below. Use a new destination in a trusted local folder. Export reads the notebook again and refuses a changed view.

```sh
reviewed=PASTE_REVIEWED_JSON_DIGEST
out=$(mktemp -d)
node "$cli" export "$notebook" reader json "$reviewed" "$out/kite.json"
python3 examples/read_decision.py "$reviewed" es < "$out/kite.json" > "$out/returned.json"
node "$cli" reopen "$out/returned.json" "$reviewed"
cmp "$out/kite.json" "$out/returned.json"
```

The second reader prints a summary to stderr and returns the complete selection to stdout. Request a missing language to see refusal. For a Markdown handoff repeat preview and export with `md` and its own digest. Markdown is a reading copy. The editable owner notebook and the portable JSON have distinct schemas.

## Boundary

Use UTF-8 without a byte order mark. The reader requires the requested wording for every selected decision, including any retired evidence. Choose a shared language or narrow the selection. The portable format refuses corrected claims that it cannot attribute separately from the original source. The original and its correction history stay local.

- The person running the CLI already controls the notebook. A client label selects a view and provides no authentication. Never give a recipient the notebook, direct disk access or arbitrary shell access.
- Only permitted, explicitly selected sourced decisions cross this boundary. The owner must check each field for sensitive text or identifying source paths. A translation is omitted if the original wording changes. Author-supplied translations may still be wrong.
- A digest pins the reviewed bytes. A recipient needs a trusted copy of that digest. It provides no signature or confidentiality. Previously exported files remain readable after revocation.
- Use regular UTF-8 files up to 1 MiB on a local filesystem supporting hard links. The command creates a new file without overwriting the destination. It never follows a source reference. The fixture grants expire on 1 January 2032.

## Review a wrong suggestion

Continue with the synthetic export above. Include the expected client label with a returned proposal. This prevents accidental mix-ups between identical exports. It cannot authenticate an offline sender. For example, it might mistakenly reduce the evidence requirement to one reviewer.

```sh
node "$cli" propose "$out/kite.json" reader "$reviewed" hold reopenWhen "One review is enough." > "$out/change.json"
node "$cli" review "$notebook" reader "$out/change.json"
```

Inspect the proposed wording, current wording and source. To reject it, stop. To correct it, review the exact replacement. The owner keeps control of the source file and the decision history.

```sh
edit="Require two independent trials with zero lost edits."
node "$cli" review "$notebook" reader "$out/change.json" "$edit"
```

Copy the **second** review's approval digest below. It binds the complete private notebook, client, proposal and owner wording. Never send this digest or the revised notebook to the client.

```sh
approval=PASTE_SECOND_APPROVAL
node "$cli" approve "$notebook" reader "$out/change.json" "$approval" "$out/revised.json" "$edit"
node "$cli" preview "$out/revised.json" reader md
node "$cli" review "$out/revised.json" reader "$out/change.json"
```

Expect the last command to refuse the stale suggestion with exit 1. Request a new preview. The owner's earlier notebook is still available for comparison. For recovery, review the prior wording and propose a corrective edit against the latest version. Never restore old permissions by reverting a whole notebook.

If you edit an approved field by hand, keep its history. The preview withdraws the stale attribution. Review the next proposal against a fresh export. Approval records the intervening manual change in owner history.

Only reasons and reopening conditions are editable through this path. A revision records the proposed and accepted words locally and exposes the latest edit's actor, field and time. Old translations disappear from the view when their source wording changes. These commands assume an owner-controlled workspace. Arguments can appear in shell history. Use synthetic data for the rehearsal.

## Ask the same question from a program

```sh
node "$cli" inspect "$notebook" reader
node "$cli" query "$notebook" reader es "fusion cambios"
```

The query returns a cited decision, why it was made and what would reopen it. This local extractor matches every requested word against the current subject or wording, ignoring accents and case. Missing translations and private-only terms yield no matches. A disputed match keeps resolution `unknown` even if the other claim did not match the search. It does not generate evidence.

An owner application can import `decisionService` from `dist/src/decisions/service.js`. Supply a function that returns the latest owner JSON on every call. Keep the service private. Only the latest 256 disclosure receipts are retained in memory. Give a client only its bound operation function.

```js
const service = decisionService(loadLatestNotebook)
const ask = service.bind("reader")
const answer = ask("memory.query", { language: "en", terms: "offline sync" })
```

- `grant.inspect` reveals the current read and proposal permissions plus expiry. No client can approve a write.
- `context.preview` returns exactly the JSON, its digest and the Markdown view.
- `decision.propose` takes a base digest, visible ID, field and text. Only a client with explicit proposal permission may queue a change. A reader can still send an unsolicited file outside this system. Treat it as untrusted.
- The owner can inspect `service.pending()` and pass a returned proposal through review. The queue holds at most 20 requests per client per session. `service.receipts()` records successful previews and searches with only time, client, operation and delivered IDs. Both lists live in memory and disappear on restart.

## Resolve a disagreement only in Kite

One lab note says to restart sync after a single trial. A second source requires two reviewers. The editor can see both. The reader can see only the original decision. Compare the claims before choosing.

```sh
cli=dist/src/decisions/cli.js
book=fixtures/decisions/contested.json
why="A single trial cannot establish that both reviewers found no losses."
node "$cli" ask "$book" editor en "What did we decide about offline sync?"
node "$cli" compare "$book" kite "offline sync" hold "$why"
```

Expect `unresolved` first. Inspect each source and every ID in `retire`. The comparison is an owner operation. Never send the comparison or the approval to a client. To proceed, use the approval printed above.

```sh
approval=PASTE_COMPARISON_APPROVAL
out=$(mktemp -d)
node "$cli" resolve "$book" kite "offline sync" hold "$why" "$approval" "$out/chosen.json"
node "$cli" ask "$out/chosen.json" editor en "What did we decide about offline sync?"
```

Only the exact scope and subject are affected. Keep sources that agree on language, claim, reason and reopening condition. A different condition can be disputed even when the claim is identical. The owner's resolution log keeps the reason for choosing between sources. The selected decision's own reason and reopening condition can travel. A client whose only visible decision is retired gets no current answer. It cannot infer the identity or text of the replacement from the response.
