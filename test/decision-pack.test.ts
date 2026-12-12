import { test } from "node:test";
import * as assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readNotebook, preview, openPack, type Notebook } from "../src/decisions/pack.js";

const sample = () => readNotebook(readFileSync("fixtures/decisions/kite.json", "utf8"));
const now = "2031-12-12T00:00:00Z";

test("five years later a second reader recovers the reason, trigger and source in two languages", () => {
  const book = sample();
  const a = preview(book, "editor", now);
  const b = preview(book, "reader", now);
  assert.equal(a.json, b.json);
  const pack = openPack(a.json, a.digest);
  assert.equal(pack.decisions.length, 1);
  const d = pack.decisions[0]!;
  assert.equal(d.id, "hold");
  assert.equal(d.source.sourceRef, "kite.md#L7");
  assert.match(d.reason, /lost edits/);
  assert.match(d.reopenWhen, /two independent/);
  assert.equal(d.translation?.language, "es");
  assert.match(d.translation!.reason, /cambios/);
  assert.match(a.markdown, /two independent/);
  assert.throws(() => openPack(a.json.replace("two independent", "one"), a.digest));
});

test("unselected and out-of-scope evidence never changes the client bytes", () => {
  const book = sample();
  const a = preview(book, "editor", now);
  assert.doesNotMatch(a.json + a.markdown, /private-marker|original-marker|hidden-id|abandoned|grantId|allowedScopes/);
  book.decisions = book.decisions.filter(d => d.record.id === "hold");
  assert.deepEqual(preview(book, "editor", now), a);
});

test("only authorized selections expose a supersession link", () => {
  const book = sample();
  book.access[0]!.selected.push("abandoned");
  const view = preview(book, "editor", now);
  const pack = openPack(view.json, view.digest);
  assert.equal(pack.decisions.find(d => d.id === "hold")?.supersedes, "abandoned");
  assert.equal(pack.conflicts.length, 0);
});

test("denied, expired and unknown clients get the same refusal while old bytes survive", () => {
  const book = sample();
  const a = preview(book, "editor", now);
  book.access[0]!.grant = { ...book.access[0]!.grant, revokedAt: now };
  for (const client of ["editor", "missing"]) assert.throws(() => preview(book, client, now), /^Error: Access denied$/);
  assert.throws(() => preview(book, "reader", "2032-01-01T00:00:00Z"), /Access denied/);
  assert.equal(preview(book, "reader", now).json, a.json);
  assert.equal(openPack(a.json, a.digest).decisions[0]?.id, "hold");
});

test("reject ambiguous IDs, malformed sources, cycles and empty triggers", () => {
  const bad: Array<(book: Notebook) => void> = [
    b => b.decisions.push(b.decisions[0]!),
    b => b.access.push(b.access[0]!),
    b => { b.decisions[0]!.reopenWhen = " "; },
    b => { b.decisions[0]!.supersedes = "hold"; },
    b => { Reflect.deleteProperty(b.decisions[0]!.record, "provenance"); },
  ];
  for (const mutate of bad) {
    const book = sample();
    mutate(book);
    assert.throws(() => readNotebook(JSON.stringify(book)));
  }
});

test("an earlier decision stays retired if its replacement is outside the selection", () => {
  const book = sample();
  book.access[0]!.selected = ["abandoned"];
  const a = preview(book, "editor", now);
  assert.equal(JSON.parse(a.json).decisions[0].standing, "retired");
  assert.doesNotMatch(a.json, /hold|lost edits/);
});

test("manual changes invalidate translations and unresolved alternatives stay visible", () => {
  const book = sample();
  const change = structuredClone(book.decisions[0]!);
  change.record = { ...change.record, id: "another", claim: "Try again.", originalClaim: "Try again." };
  book.decisions.push(change);
  book.access[0]!.selected.push("another");
  const a = preview(book, "editor", now);
  const pack = openPack(a.json, a.digest);
  assert.deepEqual(pack.conflicts, [{ ids: ["hold", "another"], resolution: "unknown" }]);
  assert.equal(pack.decisions[1]?.translation, undefined);
});

test("a corrected claim cannot travel as if it came from the original source", () => {
  const book = sample();
  const d = book.decisions[0]!;
  const r = d.record;
  d.record = { ...r, originalClaim: "Enable sync.", corrections: [{
    correctionId: "one", actor: "private-marker", previousValue: "Enable sync.", amendedValue: r.claim,
    correctedAt: now, reason: "private reason", preservesOriginalEvidence: true,
  }] };
  const checked = readNotebook(JSON.stringify(book));
  assert.throws(() => preview(checked, "editor", now), /Invalid decision/);
  assert.equal(checked.decisions[0]!.record.originalClaim, "Enable sync.");
  checked.access[0]!.selected = ["abandoned"];
  assert.doesNotMatch(preview(checked, "editor", now).json, /private-marker/);
});

test("natural joiners survive a round trip while directional overrides are rejected", () => {
  const book = sample();
  const tr = book.decisions[0]!.translation!;
  tr.reason = "می‌خواهیم 👩‍💻 co\u00adoperate";
  const view = preview(readNotebook(JSON.stringify(book)), "editor", now);
  assert.equal(openPack(view.json, view.digest).decisions[0]!.translation?.reason, tr.reason);
  for (const char of ["\u0000", "\u202e", "\u2066"]) {
    tr.reason = "a" + char + "b";
    assert.throws(() => readNotebook(JSON.stringify(book)));
  }
});

test("different reopening conditions on the same decision are unresolved", () => {
  const book = sample();
  const copy = structuredClone(book.decisions[0]!);
  copy.record = { ...copy.record, id: "other" };
  copy.reopenWhen = "One review.";
  book.decisions.push(copy);
  book.access[0]!.selected.push("other");
  const v = preview(book, "editor", now);
  assert.deepEqual(openPack(v.json, v.digest).conflicts, [{ ids: ["hold", "other"], resolution: "unknown" }]);
});

test("wording accepts complete scalars and natural format marks but rejects lone surrogates", () => {
  const book = sample();
  const row = book.decisions[0]!;
  for (const s of ["\ud800", "\udfff", "a\ud800b", "\ud800\u200d\udfff", "a\u202ab", "a\u2069b"]) {
    row.reason = s;
    assert.throws(() => readNotebook(JSON.stringify(book)));
    assert.throws(() => preview(book, "editor", now));
  }
});
test("right-to-left marks, word joiners and paired emoji survive the portable view", () => {
  const book = sample();
  const reason = "שלום\u200f \u200eA\u2060B \ud83d\ude80 \u{1f3f4}\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}";
  book.decisions[0]!.reason = reason;
  const view = preview(readNotebook(JSON.stringify(book)), "reader", now);
  assert.equal(openPack(view.json, view.digest).decisions[0]?.reason, reason);
});
