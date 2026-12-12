# Move one formatting rule between two local clients

This development demo runs from source with Node 22+. Both coding clients are small deterministic fixtures. No assistant account, project file or network call is used by the demo. The source references point to invented lines.

```sh
npm install --ignore-scripts --no-package-lock --no-audit --no-fund
npm run build
node dist/src/demo/handoff.js two
```

The local comparison on stderr shows two and four spaces with resolution `unknown`. Look for `kite.md#L3`, the actor and timestamp in the JSON on stdout. Those exact bytes, including the newline, form the proposed export. Inspect all fields. Stop here to decline.

To continue, use the printed command with its SHA-256 digest. Try changing only `two` to `four` in that command first. Expect exit 1 with no payload. The digest detects a changed selection. Anyone who sees the preview can compute it.

On confirmation, the first client formats a line. The demo writes the scoped view to a temporary file. A separate Node process receives the file bytes on stdin, validates the rule, formats the same line from its claim and returns the view. Compare `firstClient` and `formatted`, then inspect the receipt.

- `exported` and `returned` match the preview. No grants travel.
- `afterRevoke.a` is denied while `afterRevoke.b` still matches. At expiry B is denied too.
- `retained` shows the exported copy is still readable before temporary cleanup.

Run `npm test` to repeat both choices. The grants and fixed clock exist only for one run. Starting over resets them. This demonstrates the local policy and file boundary. Live MCP, HTTP authentication, persistent revocation, secure deletion and signed archive transfers require separate work.
