import * as assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrations, openArchive } from "../src/index.js";

test("reject unknown formats unchanged and persist an injected migration once", t => {
  const dir = mkdtempSync(join(tmpdir(), "harbor-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const file = join(dir, "archive.json");
  for (const formatVersion of [undefined, 1.5, 99]) {
    const raw = JSON.stringify({ formatVersion, records: [] });
    writeFileSync(file, raw);
    assert.throws(() => openArchive(dir), { message: formatVersion === 99
      ? "archive format 99 is newer than this build supports (1); upgrade Context Harbor"
      : "archive format is missing or invalid" });
    assert.equal(readFileSync(file, "utf8"), raw);
  }
  writeFileSync(file, '{"formatVersion":0,"records":[]}');
  assert.throws(() => openArchive(dir));
  let calls = 0;
  migrations[0] = () => {
    calls++;
    return { formatVersion: 1, records: [] };
  };
  t.after(() => { delete migrations[0]; });
  assert.deepEqual(openArchive(dir).list(), []);
  assert.deepEqual(openArchive(dir).list(), []);
  assert.equal(calls, 1);
});
