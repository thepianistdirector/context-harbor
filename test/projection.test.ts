import { test } from "node:test";
import * as assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  projectContext, auditProjection, type ContextRecord, type SharingGrant,
} from "../src/index.js";

const createdAt = "2026-12-11T10:00:00Z";
const now = "2026-12-11T12:00:00Z";
const grant: SharingGrant = {
  grantId: "one", clientId: "a", clientLabel: "editor", createdAt,
  allowedKinds: ["stated_preference", "sourced_fact"], allowedScopes: ["kite"],
  thirdPartyCopyNotice: "Previously delivered copies may remain.",
};
function rule(id: string, claim: string): ContextRecord {
  return {
    id, subject: "indent", kind: "stated_preference", scopes: ["kite"],
    claim, originalClaim: claim, createdAt, corrections: [],
    provenance: { sourceRef: id + ".md#L3", sourceType: "local_file",
      actor: "demo", capturedAt: createdAt },
  };
}
const two = rule("two", "Use two spaces");
const four = rule("four", "Use four spaces");
const records: Record<string, ContextRecord> = {
  two, four,
  private: { ...rule("private", "Secret marker"), scopes: ["hidden"] },
  old: { ...rule("old", "Old fact"), kind: "sourced_fact", expiresAt: now },
  gone: { ...rule("gone", "Removed marker"), deletedLocallyAt: now },
  guess: { ...rule("guess", "Tabs"), kind: "uncertain_inference", uncertaintyNote: "unconfirmed" },
};
interface Scenario {
  name: string; ids: string[]; status: string; visible: string[]; conflicts: string[][];
  delivered?: string[]; expiresAt?: string; revokedAt?: string;
}
const cases: Scenario[] = JSON.parse(readFileSync(
  "fixtures/conflicts-and-deletion/scenarios.json", "utf8",
));
for (const fixture of cases) {
  test(fixture.name, () => {
    const input = fixture.ids.map(id => records[id]!);
    const access = { ...grant, ...fixture };
    const result = projectContext(input, access, now);
    assert.equal(result.status, fixture.status);
    assert.deepEqual(result.records.map(r => r.id), fixture.visible);
    assert.deepEqual(result.conflicts, fixture.conflicts.map(group => ({
      subject: "indent", resolution: "unknown",
      claims: group.map(id => ({ id, claim: records[id]!.claim })),
    })));
    const audit = auditProjection(input, access, now);
    assert.deepEqual(audit.filter(d => d.included).map(d => d.recordId), fixture.visible);
    if (fixture.delivered) {
      assert.deepEqual(audit[0]?.deletion, {
        localRemoval: fixture.ids.includes("gone"), futureAccessBlocked: true,
        thirdPartyCopies: "unknown_cannot_erase",
      });
    }
    const visibleOnly = input.filter(r => fixture.visible.includes(r.id));
    assert.equal(JSON.stringify(result), JSON.stringify(projectContext(visibleOnly, access, now)));
    assert.equal("decisions" in result, false);
  });
}
test("no hidden scope, record extension, nested extension or audit crosses the boundary", () => {
  const mixed = { ...two, scopes: ["kite", "hidden"], internal: "hidden",
    provenance: { ...two.provenance, secret: "hidden" } };
  const view = projectContext([mixed, records.private!], grant, now);
  assert.deepEqual(view.records, [two]);
  assert.doesNotMatch(JSON.stringify(view), /hidden|private|Secret marker|deletion/);
});
test("one subject with identical claims is not a conflict", () => {
  assert.deepEqual(projectContext([two, { ...two, id: "also" }], grant, now).conflicts, []);
});
test("invalid clocks and malformed grants fail closed", () => {
  assert.throws(() => projectContext([two], grant, "bad"));
  assert.throws(() => projectContext([two], { ...grant, expiresAt: "bad" }, now));
  assert.throws(() => projectContext([two], grant, "2026-12-10T00:00:00Z"));
});
test("a timezone-free local time cannot decide expiry", () => {
  assert.throws(() => projectContext([two], grant, "2026-12-11T12:00:00"));
});
test("an approved inference retains its uncertainty and source", () => {
  const view = projectContext([records.guess!], { ...grant, allowedKinds: ["uncertain_inference"] }, now);
  assert.deepEqual(view.records, [records.guess]);
});
