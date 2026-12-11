import * as assert from "node:assert/strict";
import { test } from "node:test";
import { hostname, tmpdir } from "node:os";
import { join } from "node:path";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { ArchiveLockedError, openArchive } from "../src/index.js";

test("preserve live and foreign locks and recover only a dead local writer", t => {
  const dir = mkdtempSync(join(tmpdir(), "harbor-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const archive = openArchive(dir);
  archive.putMany([]);
  const file = join(dir, "archive.json");
  const before = readFileSync(file);
  const lock = join(dir, "archive.lock");
  const dead = spawnSync(process.execPath, ["-e", ""], { cwd: dir }).pid;
  const local = { hostname: hostname(), pid: process.pid, timestamp: "2001-01-01T00:00:00Z" };
  for (const owner of [local, { ...local, hostname: "foreign.invalid", pid: dead }, {}]) {
    const contents = JSON.stringify(owner);
    writeFileSync(lock, contents);
    assert.throws(() => archive.putMany([]), ArchiveLockedError);
    assert.equal(readFileSync(lock, "utf8"), contents);
    assert.deepEqual(readFileSync(file), before);
  }
  writeFileSync(lock, JSON.stringify({ ...local, pid: dead }));
  archive.putMany([]);
  assert.ok(!existsSync(lock));
});
test("a competing process cannot take the lock or remove an active temp file", t => {
  const dir = mkdtempSync(join(tmpdir(), "harbor-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const archive = openArchive(dir);
  archive.putMany([]);
  const lock = join(dir, "archive.lock");
  const temp = join(dir, "archive.json.tmp");
  writeFileSync(lock, JSON.stringify({ hostname: hostname(), pid: process.pid }));
  writeFileSync(temp, "in progress");
  const url = new URL("../src/index.js", import.meta.url);
  const child = spawnSync(process.execPath, ["--input-type=module", "-e", `
    import { openArchive } from ${JSON.stringify(url.href)};
    openArchive(".").putMany([]);
  `], { cwd: dir, encoding: "utf8" });
  assert.equal(child.status, 1);
  assert.match(child.stderr, /ArchiveLockedError/);
  assert.equal(readFileSync(temp, "utf8"), "in progress");
});
