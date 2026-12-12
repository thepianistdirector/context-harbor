import { test } from "node:test";
import * as assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { preview, readNotebook, openPack } from "../src/decisions/pack.js";
import { compareChoices, resolveConflict } from "../src/decisions/resolve.js";
import { decisionService } from "../src/decisions/service.js";

const now = "2031-01-01T00:00:00Z";
function conflict() {
  return readNotebook(readFileSync("fixtures/decisions/contested.json", "utf8"));
}
const choice = { scope: "kite", subject: "offline sync", keep: "hold",
  reason: "The pilot did not meet the two-reviewer condition." };

test("resolve only one context and keep the rejected source available to the owner", () => {
  const book = conflict();
  const raw = JSON.stringify(book);
  const before = preview(book, "editor", now);
  assert.equal(openPack(before.json, before.digest).conflicts.length, 1);
  const diff = compareChoices(raw, choice, now);
  assert.deepEqual(diff.retire, ["restart"]);
  assert.equal(diff.options[1]?.source.sourceRef, "lab.md#L6");
  const updated = resolveConflict(raw, choice, now, diff.approval);
  const next = readNotebook(updated);
  const after = preview(next, "editor", now);
  assert.equal(openPack(after.json, after.digest).conflicts.length, 0);
  assert.equal(next.decisions.at(-1)?.standing, "retired");
  assert.equal(next.decisions.at(-1)?.record.claim, "Restart sync.");
  assert.deepEqual(next.decisions[2], book.decisions[2]);
  assert.deepEqual(next.access, book.access);
  assert.deepEqual(preview(next, "reader", now), preview(book, "reader", now));
  assert.doesNotMatch(after.json, /pilot did not meet/);
  assert.equal(JSON.parse(updated).resolutions[0].reason, choice.reason);
  const service = decisionService(() => updated, () => now);
  assert.deepEqual(service.bind("editor")("conflict.resolve", choice), { error: "not_authorized" });
  const answer = service.bind("editor")("decision.ask", { language: "en", question: "What did we decide about offline sync?" });
  assert.ok("answers" in answer);
  assert.equal(answer.answers[0]?.id, "hold");
});

test("changing the evidence or winner invalidates confirmation and cross-scope resolution fails", () => {
  const raw = JSON.stringify(conflict());
  const { approval } = compareChoices(raw, choice, now);
  assert.throws(() => resolveConflict(raw.replace("lab.md", "changed.md"), choice, now, approval));
  assert.throws(() => resolveConflict(raw, { ...choice, keep: "restart" }, now, approval));
  assert.throws(() => compareChoices(raw, { ...choice, keep: "hidden-id" }, now));
  assert.throws(() => compareChoices(raw, { ...choice, reason: "" }, now));
  assert.throws(() => compareChoices(raw, { ...choice, scope: "private" }, now));
});

test("an expired conflicting source cannot force a resolution", () => {
  const book = conflict();
  const alternative = book.decisions.at(-1)!;
  alternative.record = { ...alternative.record, expiresAt: now };
  assert.throws(() => compareChoices(JSON.stringify(book), choice, now));
});

test("keeping the other source cannot widen a narrow client selection", () => {
  const raw = JSON.stringify(conflict());
  const other = { ...choice, keep: "restart", reason: "Use the newer pilot." };
  const diff = compareChoices(raw, other, now);
  const revised = resolveConflict(raw, other, now, diff.approval);
  const reader = preview(readNotebook(revised), "reader", now);
  assert.doesNotMatch(reader.json, /restart|lab.md|newer pilot/i);
  assert.equal(openPack(reader.json, reader.digest).decisions[0]?.standing, "retired");
  assert.deepEqual(decisionService(() => revised, () => now).bind("reader")("decision.ask", {
    question: "What did we decide about offline sync?", language: "en",
  }), { status: "insufficient_evidence" });
});

test("resolve a disputed trigger without retiring agreeing or unrelated evidence", () => {
  const book = conflict();
  const hold = book.decisions[0]!;
  const other = book.decisions.at(-1)!;
  other.record = { ...other.record, claim: hold.record.claim, originalClaim: hold.record.claim };
  other.reason = hold.reason;
  other.reopenWhen = "One review.";
  const same = structuredClone(hold);
  same.record = { ...same.record, id: "same" };
  book.decisions.push(same);
  const raw = JSON.stringify(book);
  const diff = compareChoices(raw, choice, now);
  assert.deepEqual(diff.retire, ["restart"]);
  const resolved = readNotebook(resolveConflict(raw, choice, now, diff.approval));
  assert.equal(resolved.decisions.at(-1)?.standing, "current");
  assert.equal(resolved.decisions.find(d => d.record.id === "restart")?.reopenWhen, "One review.");
  assert.deepEqual(resolved.decisions[2], book.decisions[2]);
  const v = preview(resolved, "editor", now);
  assert.deepEqual(openPack(v.json, v.digest).conflicts, []);
});

test("comparison refuses corrected claims without attributing them to the old source", () => {
  const book = conflict();
  const row = book.decisions[0]!;
  row.record = { ...row.record, originalClaim: "Enable sync.", corrections: [{
    correctionId: "c1", correctedAt: now, actor: "owner", previousValue: "Enable sync.",
    amendedValue: row.record.claim, reason: "private reason", preservesOriginalEvidence: true,
  }] };
  assert.throws(() => compareChoices(JSON.stringify(book), choice, now), /corrected claim/i);
});

test("resolution events reference distinct retained evidence in one scope and subject", () => {
  const raw = JSON.stringify(conflict());
  const chosen = resolveConflict(raw, choice, now, compareChoices(raw, choice, now).approval);
  for (const edit of [{ keep: "unknown" }, { retire: ["unknown"] }, { retire: ["hold"] },
    { retire: ["restart", "restart"] }, { scope: "other" }, { subject: "other" }, { keep: "hidden-id" }]) {
    const book = readNotebook(chosen);
    Object.assign(book.resolutions![0]!, edit);
    assert.throws(() => readNotebook(JSON.stringify(book)));
  }
  const book = readNotebook(chosen);
  const next = structuredClone(book.decisions[0]!);
  next.record = { ...next.record, id: "later", claim: "Reconsider.", originalClaim: "Reconsider." };
  next.supersedes = "hold";
  book.decisions[0]!.standing = "retired";
  book.decisions.push(next);
  assert.equal(readNotebook(JSON.stringify(book)).resolutions![0]?.keep, "hold");
});
