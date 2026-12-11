import * as assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openArchive, type ContextRecord } from "../src/index.js";

const createdAt = "2026-12-11T10:00:00Z";
const rule: ContextRecord = {
  id: "kite", kind: "stated_preference", subject: "indentation",
  claim: "two spaces", originalClaim: "two spaces", createdAt, scopes: ["kite"],
  corrections: [], provenance: { actor: "demo", sourceType: "local_file",
    sourceRef: "kite.md#L3", capturedAt: createdAt },
};
test("independent handles merge sorted writes and never commit a bad batch", t => {
  const dir = mkdtempSync(join(tmpdir(), "harbor-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const file = join(dir, "archive.json");
  const digest = () => createHash("sha256").update(readFileSync(file)).digest("hex");
  const a = openArchive(dir);
  const b = openArchive(dir);
  const other = { ...rule, id: "delta" };
  a.putMany([rule]);
  b.putMany([other]);
  assert.deepEqual(openArchive(dir).list(), [other, rule]);
  assert.deepEqual(b.get(rule.id), rule);
  const hash = digest();
  assert.throws(() => a.putMany([rule, { ...other, scopes: [] }]), (e: any) =>
    e.issues[0].path === "scopes" && !e.message.includes(rule.claim));
  assert.equal(digest(), hash);
  assert.ok(!existsSync(join(dir, "archive.lock")));
  const temp = file + ".tmp";
  writeFileSync(temp, "{");
  assert.deepEqual(openArchive(dir).list(), [other, rule]);
  assert.ok(!existsSync(temp));
  assert.equal(digest(), hash);
});
test("an archive symlink cannot select another file", t => {
  const dir = mkdtempSync(join(tmpdir(), "harbor-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const target = join(dir, "other");
  writeFileSync(target, '{"formatVersion":1,"records":[]}');
  symlinkSync(target, join(dir, "archive.json"));
  assert.throws(() => openArchive(dir));
});
test("a record that serializes to an invalid shape cannot corrupt the archive", t => {
  const dir = mkdtempSync(join(tmpdir(), "harbor-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const archive = openArchive(dir);
  archive.putMany([rule]);
  const broken = { ...rule, toJSON: () => ({ id: rule.id }) };
  assert.throws(() => archive.putMany([broken]));
  assert.deepEqual(archive.list(), [rule]);
});
