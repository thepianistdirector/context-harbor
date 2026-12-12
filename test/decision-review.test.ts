import { test } from "node:test";
import * as assert from "node:assert/strict";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { readNotebook, preview, openPack } from "../src/decisions/pack.js";
import { propose, review, approve } from "../src/decisions/review.js";

const bookPath = "fixtures/decisions/kite.json";
const notebook = readFileSync(bookPath, "utf8");
const now = "2031-01-01T00:00:00Z";
const pack = preview(readNotebook(notebook), "editor", now);
const wrong = "Ship after one review.";
const correction = "Require two independent offline trials with no lost edits.";
const suggestion = () => propose(pack.json, pack.digest, "hold", "reopenWhen", wrong, "editor");

test("an untrusted proposal needs explicit review, preserves history and cannot alter another scope", () => {
  const change = suggestion();
  const diff = review(notebook, "editor", change, now, correction);
  assert.equal(diff.proposed, wrong);
  assert.equal(diff.after, correction);
  assert.match(diff.before, /two independent/);
  assert.throws(() => approve(notebook, "editor", change, now, diff.approval));
  const revised = approve(notebook, "editor", change, now, diff.approval, correction);
  const next = readNotebook(revised);
  assert.deepEqual(next.decisions.slice(1), readNotebook(notebook).decisions.slice(1));
  assert.deepEqual(next.access, readNotebook(notebook).access);
  const amended = preview(next, "editor", now);
  assert.ok(amended.json.includes(correction));
  assert.ok(!amended.json.includes(wrong));
  assert.ok(!amended.json.includes("translation"));
  const record = openPack(amended.json, amended.digest).decisions[0]!;
  assert.equal(record.amendment?.at, new Date(now).toISOString());
  assert.equal(JSON.parse(revised).decisions[0].history[0].before, diff.before);
  assert.equal(JSON.parse(revised).decisions[0].history[0].proposed, wrong);
  assert.throws(() => review(revised, "editor", change, now), /Stale/);
});

test("bind the decision, notebook, grant, proposal and owner edit to this approval", () => {
  const change = suggestion();
  const { approval } = review(notebook, "editor", change, now, correction);
  const apply = (body: string) => approve(body, "editor", change, now, approval, correction);
  assert.throws(() => apply(notebook.replace("Owner only.", "Manual private edit.")), /Review/);
  assert.throws(() => apply(notebook.replace("lost edits.", "lost messages.")), /Stale/);
  assert.throws(() => approve(notebook, "reader", change, now, approval, correction));
  assert.throws(() => approve(notebook, "editor", { ...change, text: "tampered" }, now, approval, correction));
  assert.throws(() => review(notebook, "editor", { ...change, id: "hidden-id" }, now));
  assert.throws(() => review(notebook, "editor", { ...change, grant: "anything" }, now));
  assert.throws(() => review(notebook, "editor", { ...change, field: "__proto__" }, now));
  assert.throws(() => review(notebook, "editor", change, "2032-01-01T00:00:00Z"));
});

test("CLI writes only a separate, approved version and the owner can reopen the original", t => {
  const dir = mkdtempSync(join(tmpdir(), "kite-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const request = join(dir, "return.json");
  const out = join(dir, "new.json");
  writeFileSync(request, JSON.stringify(suggestion()));
  const cli = (op: string, ...rest: string[]) => spawnSync(process.execPath, [
    "dist/src/decisions/cli.js", op, bookPath, "editor", request, ...rest,
  ], { encoding: "utf8", env: {} });
  const result = cli("review", correction);
  assert.equal(result.status, 0, result.stderr);
  const { approval } = JSON.parse(result.stdout);
  assert.equal(cli("approve", approval, out, "Different text").status, 1);
  assert.ok(!existsSync(out));
  assert.equal(cli("approve", approval, out, correction).status, 0);
  assert.equal(cli("approve", approval, out, correction).status, 1);
  assert.notEqual(readFileSync(out, "utf8"), notebook);
  assert.equal(readFileSync(bookPath, "utf8"), notebook);
});

test("a client returns a proposal offline and a stale review gives a recovery step", t => {
  const dir = mkdtempSync(join(tmpdir(), "kite-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const json = join(dir, "view.json");
  const returned = join(dir, "proposal.json");
  const manual = join(dir, "manual.json");
  writeFileSync(json, pack.json);
  const cli = (...args: string[]) => spawnSync(process.execPath, [
    "dist/src/decisions/cli.js", ...args,
  ], { encoding: "utf8", env: {} });
  const response = cli("propose", json, "editor", pack.digest, "hold", "reopenWhen", wrong);
  assert.deepEqual(JSON.parse(response.stdout), suggestion());
  writeFileSync(returned, response.stdout);
  writeFileSync(manual, notebook.replace("lost edits.", "dropped edits."));
  const rejected = cli("review", manual, "editor", returned);
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /Stale proposal.*preview/);
  assert.equal(rejected.stdout, "");
});

test("approval cannot be replayed with a new digest after another selection expires", () => {
  const book = readNotebook(notebook);
  const old = book.decisions.find(d => d.record.id === "abandoned")!;
  old.record = { ...old.record, expiresAt: "2031-02-01T00:00:00Z" };
  book.access[0]!.selected.push("abandoned");
  const raw = JSON.stringify(book);
  const later = "2031-03-01T00:00:00Z";
  const first = { ...suggestion(), base: preview(book, "editor", now).digest };
  const approval = review(raw, "editor", first, now).approval;
  assert.notEqual(first.base, suggestion().base);
  assert.throws(() => approve(raw, "editor", suggestion(), later, approval), /Review again/);
});
test("manual changes cannot inherit stale amendment attribution", () => {
  const p = suggestion();
  const raw = approve(notebook, "editor", p, now, review(notebook, "editor", p, now).approval);
  const book = readNotebook(raw);
  const row = book.decisions[0]!;
  row.reopenWhen = "Manual change.";
  const manual = JSON.stringify(book);
  const view = preview(readNotebook(manual), "editor", now);
  assert.doesNotMatch(view.json, /"amendment"|"translation"/);
  assert.match(view.json, /Manual change/);
  const follow = propose(view.json, view.digest, "hold", "reopenWhen", correction, "editor");
  const diff = review(manual, "editor", follow, now);
  const approved = approve(manual, "editor", follow, now, diff.approval);
  const edits = readNotebook(approved).decisions[0]!.history!;
  assert.deepEqual(edits[0], row.history![0]);
  assert.equal(edits[1]?.before, "Manual change.");
  assert.equal(edits[1]?.after, correction);
  row.history!.push({ ...row.history![0]!, before: "unrelated", after: row.reopenWhen });
  assert.throws(() => readNotebook(JSON.stringify(book)));
});
test("review refuses a different client even with identical selection bytes", () => {
  assert.throws(() => review(notebook, "reader", suggestion(), now));
});
