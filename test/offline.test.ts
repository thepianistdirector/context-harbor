import { test } from "node:test";
import * as assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { digest } from "../src/decisions/pack.js";

const book = "fixtures/decisions/kite.json";
const run = (...args: string[]) => spawnSync(process.execPath, ["dist/src/decisions/cli.js", ...args],
  { encoding: "utf8", env: {} });

test("preview and export exactly one format, refuse changes and preserve earlier files", t => {
  const dir = mkdtempSync(join(tmpdir(), "kite-"));
  t.after(() => rmSync(dir, { recursive: true }));
  for (const format of ["json", "md"]) {
    const file = join(dir, "view." + format);
    const view = run("preview", book, "reader", format);
    assert.equal(view.status, 0, view.stderr);
    const hash = digest(view.stdout);
    assert.equal(view.stderr.trim(), hash);
    assert.doesNotMatch(view.stdout, /hidden-id|private-marker|abandoned|original-marker/);
    const changed = join(dir, "changed");
    writeFileSync(changed, readFileSync(book, "utf8").replace("The merge trial lost edits.", "Other text."));
    assert.equal(run("preview", changed, "reader", format).status, 0);
    assert.equal(run("export", changed, "reader", format, hash, file).status, 1);
    assert.equal(run("export", book, "reader", format, hash, file).status, 0);
    assert.equal(run("export", book, "reader", format, hash, file).status, 1);
    assert.equal(readFileSync(file, "utf8"), view.stdout);
    if (format === "json") {
      const result = run("reopen", file, hash);
      assert.equal(result.stdout, view.stdout);
      assert.equal(run("reopen", file, "bad").status, 1);
    }
  }
});

test("the offline reader in a separate runtime can answer from the pack alone", t => {
  const dir = mkdtempSync(join(tmpdir(), "kite-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const json = run("preview", book, "editor", "json").stdout;
  const read = (input: string, hash: string, lang: string) => spawnSync("python3",
    [join(process.cwd(), "examples/read_decision.py"), hash, lang],
    { cwd: dir, env: { PATH: process.env.PATH, PYTHONIOENCODING: "ascii" }, input, encoding: "utf8" });
  const result = read(json, digest(json), "es");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, json);
  assert.match(result.stderr, /dos revisores/);
  assert.match(result.stderr, /kite.md#L7/);
  assert.equal(read(json + " ", digest(json), "es").status, 1);
  assert.equal(read(json, digest(json), "de").status, 1);
});

test("malformed, linked and unknown inputs never produce a partial disclosure", t => {
  const dir = mkdtempSync(join(tmpdir(), "kite-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const link = join(dir, "link");
  symlinkSync(join(process.cwd(), book), link);
  const broken = join(dir, "bad.json");
  writeFileSync(broken, "{private-marker");
  for (const input of [broken, dir, link, "missing"]) {
    const result = run("preview", input, "editor", "json");
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.doesNotMatch(result.stderr, /private-marker/);
  }
  assert.equal(run("preview", book, "editor", "zip").status, 1);
});

test("the owner can identify the selected correction that version one cannot export", t => {
  const dir = mkdtempSync(join(tmpdir(), "kite-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, "corrected.json");
  const fixture = JSON.parse(readFileSync(book, "utf8"));
  const row = fixture.decisions[0].record;
  row.originalClaim = "original private claim";
  row.corrections = [{ correctionId: "change", correctedAt: row.createdAt, actor: "owner",
    previousValue: row.originalClaim, amendedValue: row.claim, reason: "private-marker", preservesOriginalEvidence: true }];
  writeFileSync(path, JSON.stringify(fixture));
  const result = run("preview", path, "editor", "json");
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /hold.*corrected claim/i);
  assert.doesNotMatch(result.stderr, /private-marker|original private claim/);
});
