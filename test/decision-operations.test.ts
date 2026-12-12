import { test } from "node:test";
import * as assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { readNotebook } from "../src/decisions/pack.js";
import { decisionService, operations } from "../src/decisions/service.js";

const file = "fixtures/decisions/kite.json";
const original = readFileSync(file, "utf8");
const now = "2031-01-01T00:00:00Z";
function setup() {
  const book = readNotebook(original);
  const service = decisionService(() => JSON.stringify(book), () => now);
  return { book, service, a: service.bind("editor"), b: service.bind("reader") };
}

test("the local analyst cites the source and explains why and when in the requested wording", () => {
  const { a, b } = setup();
  const result = a("memory.query", { terms: "fusion cambios", language: "es" });
  assert.deepEqual(result, b("memory.query", { terms: "FUSIÓN  cambios", language: "es" }));
  assert.match(JSON.stringify(result), /kite.md#L7.*perdió cambios.*dos revisores/);
  assert.doesNotMatch(JSON.stringify(result), /hidden-id|private-marker|abandoned/);
  for (const terms of ["private-marker", "abandoned", "missing"]) {
    assert.deepEqual(a("memory.query", { terms, language: "en" }), { matches: [] });
  }
  assert.deepEqual(a("memory.query", { terms: "sync", language: "de" }), { matches: [] });
});

test("only marked clients can propose, no client can approve, proposals cannot enter previews", () => {
  const { service, a, b } = setup();
  const initial = a("context.preview", {});
  assert.ok("digest" in initial);
  const request = { base: initial.digest, id: "hold", field: "reason", text: "Review the trial." };
  assert.deepEqual(b("decision.propose", request), { error: "not_authorized" });
  assert.deepEqual(a("decision.approve", request), { error: "not_authorized" });
  assert.deepEqual(a("decision.propose", request), { pending: true });
  assert.deepEqual(a("context.preview", {}), initial);
  assert.deepEqual(service.pending()[0]?.proposal.text, request.text);
  assert.equal(service.pending()[0]?.client, "editor");
  assert.deepEqual(a("decision.propose", { ...request, id: "hidden-id" }), { error: "not_authorized" });
  assert.deepEqual(a("decision.propose", { ...request, base: "stale" }), { error: "not_authorized" });
  assert.equal(service.pending().length, 1);
  assert.doesNotMatch(JSON.stringify(service.receipts()), /Review the trial|lost edits|hidden-id/);
});

test("each call rechecks current access, only successful disclosures get receipts", () => {
  const { service, book, a, b } = setup();
  const first = a("context.preview", {});
  const access = book.access[0]!;
  access.grant = { ...access.grant, revokedAt: now };
  for (const name of operations) {
    assert.deepEqual(a(name, {}), { error: "not_authorized" });
    assert.deepEqual(a(name, {}), service.bind("missing")(name, {}));
  }
  assert.deepEqual(b("context.preview", {}), first);
  assert.equal(service.receipts().length, 2);
  assert.equal(service.receipts()[0]?.client, "editor");
  assert.equal(service.receipts()[1]?.client, "reader");
  assert.deepEqual(b("grant.inspect", {}), { read: true, propose: false, write: false,
    expiresAt: "2032-01-01T00:00:00Z" });
  assert.deepEqual(b("context.preview", { client: "editor" }), { error: "not_authorized" });
});

test("a CLI query and a callable query yield the same evidence", () => {
  const args = { terms: "sync", language: "en" };
  const result = spawnSync(process.execPath, ["dist/src/decisions/cli.js", "query",
    file, "reader", args.language, args.terms], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), setup().b("memory.query", args));
});

test("a scoped search flags disagreements even when just one claim matches the words", () => {
  const { book, a } = setup();
  const alternative = structuredClone(book.decisions[0]!);
  alternative.record = { ...alternative.record, id: "different", claim: "Experiment.", originalClaim: "Experiment." };
  book.decisions.push(alternative);
  book.access[0]!.selected.push("different");
  const answer = a("memory.query", { terms: "experiment", language: "en" });
  assert.ok("matches" in answer && answer.matches.length === 1);
  assert.equal(answer.matches[0]?.resolution, "unknown");
  alternative.standing = "retired";
  assert.deepEqual(a("memory.query", { terms: "experiment", language: "en" }), { matches: [] });
});

test("malformed input and malformed notebook return no data", () => {
  const { a, book } = setup();
  assert.deepEqual(a("memory.query", { terms: "!!!", language: "en" }), { error: "not_authorized" });
  book.decisions.push(book.decisions[0]!);
  assert.deepEqual(a("context.preview", {}), { error: "not_authorized" });
});

test("grant inspection survives an empty or expired selection but cannot promise a pack", () => {
  const { book, a } = setup();
  const expected = a("grant.inspect", {});
  assert.ok("read" in expected);
  const first = book.decisions[0]!;
  first.record = { ...first.record, expiresAt: now };
  assert.deepEqual(a("grant.inspect", {}), expected);
  book.access[0]!.selected = [];
  assert.deepEqual(a("grant.inspect", {}), expected);
  assert.deepEqual(a("context.preview", {}), { error: "not_authorized" });
});
test("search identifies scope and receipts include every disclosed predecessor", () => {
  const { book, a, service } = setup();
  book.access[0]!.selected.push("abandoned");
  const r = a("memory.query", { terms: "sync", language: "en" });
  assert.ok("matches" in r && r.matches[0]?.supersedes === "abandoned");
  assert.deepEqual(service.receipts()[0]?.ids, ["hold", "abandoned"]);
  assert.match(JSON.stringify(r), /"scope":"kite"/);
});
test("owner receipts retain only the latest 256 deliveries", () => {
  const { a, b, service } = setup();
  a("context.preview", {});
  for (let i = 0; i < 256; i++) b("memory.query", { terms: "sync", language: "en" });
  assert.equal(service.receipts().length, 256);
  assert.ok(service.receipts().every(r => r.client === "reader"));
});
test("search marks disputed conditions even with identical claims", () => {
  const { book, a } = setup();
  const alt = structuredClone(book.decisions[0]!);
  alt.record = { ...alt.record, id: "second" };
  alt.reopenWhen = "One review.";
  book.decisions.push(alt);
  book.access[0]!.selected.push("second");
  const r = a("memory.query", { terms: "sync", language: "en" });
  assert.ok("matches" in r && r.matches.length === 2 && r.matches.every(x => x.resolution === "unknown"));
});
