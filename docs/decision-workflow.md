# One decision, several ways to work

A developer once stopped a sync experiment after it lost edits. Years later a new assistant should recover the reason, cite the source and explain when to try again. A private note from another job must remain absent, even from search counts and conflict messages.

[Try the synthetic notebook](https://github.com/thepianistdirector/context-harbor/blob/4f7da1f34be54361afe453d32203fd86a4b80e72/docs/notebook.md) · [Find a first check](quests.md) · [See the dated plan](../ROADMAP.md)

## The decision belongs to the owner

The owner chooses a file and a scope. A client can read a permitted decision. A client with separate suggestion permission can propose new wording. Only the owner can approve a revision, decide between conflicting sources or restore earlier wording. Keep original evidence, manual edits and the status of a superseded belief. Changing jobs should never transfer an employer's archive to a personal assistant.

The draft demonstrates a narrow path. The rows below map that path to published work. They neither reserve a quest nor enlarge its allowed files. Run the checks from the development branch after building with Node 22+ and installing Python 3.11+.

Wave | Owner and agent action | Existing work | Reproducible draft check
---|---|---|---
W1 | Pin a decision, scope, actor, date, source, reason and trigger. A second reader cannot infer a private contradiction. | CH-Q12, CH-Q66, CH-Q68 | `node --test dist/test/decision-pack.test.js`
W2 | Import only a named note. Compare it with the original and keep the conflicting source. | CH-Q69–72 | The demo begins with an authored notebook. File parsing and rollback still require the importer tests.
W3 | Compare both positions. Resolve one context, then reject a stale suggestion after a manual edit. | CH-Q73–76 | `node --test dist/test/resolve-decision.test.js dist/test/decision-review.test.js`
W4 | Review exactly what each client can read. Separate a portable selection from the owner's backup. | CH-Q77–79, CH-Q85 | `node --test dist/test/offline.test.js`
W5 | Ask the same question over HTTP and MCP, queue a change and revoke one reader. Inspect the next read. | CH-Q80–82, CH-Q96–98, CH-Q101 | `node --test dist/test/decision-transports.test.js dist/test/decision-assistant.test.js`
W6 | Return the selected decision offline. Check refusal and retained copies separately. Rehearse an owner correction. | CH-Q83–84, CH-Q102, CH-Q106–109 | `npm run notebook` and `npm test`

The transport experiment uses Unix-domain HTTP sockets and stdio, with identities bound by a trusted host. It lacks the full CLI, token, import and persistent delivery-log journey required by CH-Q84. The Python example is an independent reader for a selective pack. It does not implement the full SDK or the signed project pack.

## One set of operations

Use the same domain functions in an embedded assistant, interface, CLI, callable module, local API and MCP bridge. The product must show what is authorized before every connection. Keep the grant decision outside model control.

Operation | Draft surface | Boundary
---|---|---
`memory.query` and `decision.ask` | CLI, module, HTTP and MCP | Search current, permitted wording and quote the source. Missing evidence must stay unknown.
`grant.inspect` and `context.preview` | CLI, module, HTTP and MCP | Inspect permission and the exact selection. Owner-only exclusion explanations never travel.
`decision.propose` | Offline proposal file or an explicitly enabled, owner-attached service | A suggestion cannot change evidence. Standalone MCP reads only.
`conflict.resolve` | Owner CLI and module | Compare the sources before recording a choice. Recheck the complete notebook before applying.
Review and recovery | Owner CLI and module | Inspect current, proposed and edited wording. Keep a new version. Restore wording against the latest grants.
Portable export | Owner CLI | Preview JSON or Markdown. Send a selected reading copy. Keep the editable versioned notebook local.

## Model and client boundaries

The local classifier is an optional aid to evidence retrieval. Its answer can be wrong. It quotes authored text and never sets truth or permission. Named client support is a target until tested against a specific version. Run Codex, Claude Code, Antigravity, T3 Code and compatible clients through the same acceptance cases. Publish setup steps only for verified routes.

Any remote inference needs explicit destination, scope and cost approval before sending. Use each client's own supported local sign-in. An embedded SDK or hosted app needs an independently supported provider route. Never relay consumer tokens, assume API entitlement, silently change providers or retry a local failure remotely. A person without MCP can exchange Markdown, JSON and an editable proposal without granting write access.

## How to measure success

Use a fixed synthetic corpus before asking for consented trials. List the versions of both clients and the machine. Report each failed attempt alongside successes.

- **Continuity** · Count switches where B resumes the task, cites the right reason and recovers the trigger without another explanation. Divide by all attempted switches.
- **Stale reuse** · Count cases where a withdrawn decision is presented as current. Distinguish a correctly labelled historical quotation.
- **Exclusions** · Add unique private markers and compare the full serialized responses with and without the private rows. Target zero unselected records, leaked identifiers or distinguishable counts.
- **Revocation** · Measure elapsed time from confirmed revocation to first refusal per transport. Count any successful reads after revocation. Verify the previously saved copy separately.
- **Portability** · Compare IDs, exact reason, reopening conditions, source, status, conflicts and refusals across the three language readers. Check that a stale proposal cannot overwrite a manual edit.

A useful first independent contribution is a fixture from a profession you know. Invent a source, an obsolete decision and a precise condition for reopening it. Add a private control. A reader should fail if it loses the condition, names the private control or silently chooses a winner.
