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
