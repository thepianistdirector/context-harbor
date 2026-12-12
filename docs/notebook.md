# Try the five-year handoff

What would persuade you to reopen an old design decision? Two notes in a synthetic research notebook disagree on whether a team should restart offline sync. You are the owner. Decide what another assistant should receive.

From this draft's root, use Node 22+, npm and Python 3.11+. Install development dependencies once. The rehearsal runs locally and needs no inference account.

```sh
npm install --ignore-scripts --no-package-lock --no-audit --no-fund
npm run notebook
```

1. **Compare the evidence.** Look for `kite.md#L7` and `lab.md#L6`. Type `hold` to keep edits local for Kite. Any other response ends the session.
2. **Inspect the export.** Read the entire JSON. It contains one decision, its evidence and the author's Spanish translation. The owner history, credentials, grants, private record and competing source stay out. Type `send` to pass this selection to two local clients.
3. **Switch languages.** An independent Python reader returns the selection byte for byte. The local classifier answers an English question with an exact Spanish quote. The condition requires two independent reviewers.
4. **Challenge the editor.** The synthetic editor proposes one review. Type `reject` or supply a better condition such as `Repeat twice with independent reviewers and no lost edits.` Inspect the revised view. The stale translation disappears. Only `accept` adopts the corrected version.
5. **Check what survives.** A retry of the old suggestion fails after correction. The editor loses fresh access. The reader can still read. The previous copy remains intact. Rerun to recover the initial fixture.

The rehearsal uses a simulated 2031 clock, a scripted wrong suggestion and in-memory permissions. The assistant extracts evidence locally. There is no provider sign-in, background indexing or persistent change. For a version you can keep, follow [the explicit file workflow](decision-packs.md). To test two running MCP processes and private HTTP endpoints, see [the transport checks](decision-transports.md).
