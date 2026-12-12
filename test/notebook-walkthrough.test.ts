import * as assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

function tour(input: string) {
  return spawnSync(process.execPath, ["dist/src/decisions/walkthrough.js"], {
    encoding: "utf8", input, env: {}, timeout: 10000,
  });
}
test("decline the preview or end input without any transfer", () => {
  for (const input of ["", "hold\n", "hold\nno\n"]) {
    const result = tour(input);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /No delivery/);
    assert.doesNotMatch(result.stdout, /Round trip verified|private-marker/);
  }
});
test("rehearse a bilingual switch, correct a proposal, refuse a stale edit and retry a revoked read", () => {
  const edit = "Require two independent trials and no losses.";
  const result = tour("hold\nsend\n" + edit + "\naccept\n");
  assert.equal(result.status, 0, result.stderr);
  for (const text of ["2026", "2031", "kite.md#L7", "Round trip verified", "dos revisores",
    "One review is enough.", edit, "Stale proposal refused", "Earlier copy still readable",
    "Editor denied", "Reader allowed", "Original notebook unchanged"]) {
    assert.ok(result.stdout.includes(text), text);
  }
  assert.doesNotMatch(result.stdout, /private-marker|original-marker|hidden-id/);
});
test("rejecting a proposed edit still permits a switch without changing the decision", () => {
  const result = tour("hold\nsend\nreject\n");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Suggestion discarded/);
  assert.match(result.stdout, /Reader allowed/);
  assert.doesNotMatch(result.stdout, /Stale proposal refused/);
});
