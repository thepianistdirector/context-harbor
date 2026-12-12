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
      scope: "kite", subject: "indent", resolution: "unknown",
      claims: group.map(id => ({ id, claim: records[id]!.claim })),
    })));
    const audit = auditProjection(input, access, now);
    assert.deepEqual(audit.filter(d => d.included).map(d => d.recordId), fixture.visible);
    if (fixture.delivered) {
      assert.deepEqual(audit[0]?.deletion, {
        deletionMarked: fixture.ids.includes("gone"), futureAccessBlocked: true,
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

test("malformed neighbours stay in the owner audit and cannot interrupt valid reads", () => {
  for (const scopes of [undefined, "kite", null]) {
    const input = [{ ...four, scopes } as unknown as ContextRecord, two];
    assert.deepEqual(projectContext(input, grant, now).records, [two]);
    assert.deepEqual(auditProjection(input, grant, now).map(d => d.reason), ["invalid", "visible"]);
  }
});
test("a conflict requires a common visible scope", () => {
  const access = { ...grant, allowedScopes: ["kite", "lab"] };
  const other = { ...four, scopes: ["lab"] };
  assert.deepEqual(projectContext([two, other], access, now).conflicts, []);
  const mixed = { ...two, scopes: ["kite", "lab", "lab"] };
  const groups = projectContext([mixed, other], access, now).conflicts;
  assert.equal(groups.length, 1);
  assert.equal(groups[0]!.claims.length, 2);
});
test("clock skew cannot undo an explicit revocation", () => {
  const access = { ...grant, revokedAt: "2026-12-11T12:01:00Z" };
  assert.equal(projectContext([two], access, now).status, "revoked");
  assert.deepEqual(projectContext([two], access, now).records, []);
});

test("calendar-invalid dates cannot grant a read or keep an expired record visible", () => {
  const impossible = "2031-02-29T12:00:00Z";
  const march = "2031-03-01T10:00:00Z";
  assert.throws(() => projectContext([two], { ...grant, expiresAt: impossible }, march));
  assert.throws(() => projectContext([two], grant, impossible));
  assert.throws(() => projectContext([two], { ...grant, createdAt: "2026-04-31T00:00:00Z" }, now));
  assert.throws(() => projectContext([two], grant, "2032-02-29T24:00:00Z"));
  const input = [{ ...two, expiresAt: impossible }, { ...four, createdAt: impossible }];
  assert.deepEqual(projectContext(input, grant, march).records, []);
  assert.deepEqual(auditProjection(input, grant, march).map(x => x.reason), ["invalid", "invalid"]);
  const expiry = "2032-02-29T00:30:00+02:00";
  assert.equal(projectContext([two], { ...grant, expiresAt: expiry }, "2032-02-28T22:29:59Z").status, "active");
  assert.equal(projectContext([two], { ...grant, expiresAt: expiry }, "2032-02-28T22:30:00Z").status, "expired");
  assert.equal(projectContext([two], grant, "2032-02-29T23:30:00-03:00").status, "active");
});
