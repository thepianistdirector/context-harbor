import * as assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { describeIssues } from "../src/schema/messages.js";

test("render ordered validator issues without echoing a record claim", () => {
  const sample = { recordId: "kite", claim: "private-marker", path: "subject", message: "is required" };
  const lines = describeIssues([sample,
    { path: "provenance.actor", message: "is required" },
    { path: "scopes", message: "must contain a scope" }]);
  assert.equal(lines.join("\n") + "\n", readFileSync("fixtures/messages/issues.txt", "utf8"));
  assert.doesNotMatch(lines.join(""), /private-marker/);
  assert.deepEqual(describeIssues([]), []);
});
