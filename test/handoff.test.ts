import { test } from "node:test";
import * as assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

function run(...args: string[]) {
  const script = fileURLToPath(new URL("../src/demo/handoff.js", import.meta.url));
  return spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
}
for (const choice of ["two", "four"]) {
  test(`exact preview, fresh client and revocation for ${choice}`, () => {
    const preview = run(choice);
    assert.equal(preview.status, 0, preview.stderr);
    const payload = JSON.parse(preview.stdout);
    assert.equal(payload.records.length, 1);
    assert.equal(payload.records[0].id, choice);
    assert.equal(payload.records[0].provenance.sourceRef, "kite.md#L" + (choice === "two" ? 3 : 7));
    assert.doesNotMatch(preview.stdout, /unselected|private-marker|allowedScopes|clientId/);
    assert.ok(preview.stderr.includes("unknown"));
    const digest = createHash("sha256").update(preview.stdout).digest("hex");
    const sent = run(choice, "--send", digest);
    assert.equal(sent.status, 0, sent.stderr);
    const proof = JSON.parse(sent.stdout);
    assert.equal(proof.exported, preview.stdout);
    assert.equal(proof.returned, preview.stdout);
    assert.equal(proof.afterRevoke.a, "denied");
    assert.equal(proof.afterRevoke.b, preview.stdout);
    assert.equal(proof.afterExpiry, "denied");
    assert.equal(proof.retained, preview.stdout);
    assert.equal(proof.firstClient, proof.formatted);
    assert.equal(proof.formatted, " ".repeat(choice === "two" ? 2 : 4) + "return kite");
  });
}
test("changing the choice invalidates consent and emits no delivery", () => {
  const first = run("two");
  const digest = createHash("sha256").update(first.stdout).digest("hex");
  for (const args of [["four", "--send", digest], ["two", "--send"], ["../kite"]]) {
    const rejected = run(...args);
    assert.equal(rejected.status, 1);
    assert.equal(rejected.stdout, "");
    assert.match(rejected.stderr, /preview|Choose/);
  }
});

test("a changed file between export and delivery stops the handoff", () => {
  const preview = run("two");
  const digest = createHash("sha256").update(preview.stdout).digest("hex");
  const script = fileURLToPath(new URL("../src/demo/handoff.js", import.meta.url));
  const change = `
    import fs from "node:fs";
    import { syncBuiltinESMExports } from "node:module";
    const write = fs.writeFileSync;
    fs.writeFileSync = (file, bytes, options) => write(file, bytes + " ", options);
    syncBuiltinESMExports();
  `;
  const result = spawnSync(process.execPath, ["--import", "data:text/javascript," + encodeURIComponent(change),
    script, "two", "--send", digest], { encoding: "utf8", env: {} });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Export changed/);
  assert.equal(result.stdout, "");
});
