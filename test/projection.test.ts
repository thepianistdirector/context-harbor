import { describe, it } from "node:test";
import * as assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  evaluateProjection,
  validateContextRecord,
  validateSharingGrant,
  type ContextRecord,
  type SharingGrant,
} from "../src/index.js";

interface ScenarioFixture {
  id: string;
  evaluatedAt: string;
  grant: SharingGrant;
  records: ContextRecord[];
  expected: {
    status: "active" | "expired" | "revoked";
    visibleRecordIds: string[];
    conflictSubjects: string[];
    conflictResolution?: "unknown";
    thirdPartyCopiesStatus: "unknown_cannot_erase";
    futureAccessBlocked: boolean;
    localRemovedCount: number;
  };
}

const fixturePath = resolve(process.cwd(), "fixtures/conflicts-and-deletion/scenarios.json");
const fixtureBundle = JSON.parse(readFileSync(fixturePath, "utf8")) as {
  scenarios: ScenarioFixture[];
};

describe("conflict, staleness, revocation, and deletion fixtures", () => {
  it("validates every record and grant inside scenarios.json", () => {
    assert.ok(fixtureBundle.scenarios.length >= 5);
    for (const scenario of fixtureBundle.scenarios) {
      const gRes = validateSharingGrant(scenario.grant);
      assert.equal(gRes.ok, true, `Grant invalid in ${scenario.id}: ${JSON.stringify(gRes.issues)}`);
      for (const rec of scenario.records) {
        const rRes = validateContextRecord(rec);
        assert.equal(rRes.ok, true, `Record ${rec.id} invalid in ${scenario.id}: ${JSON.stringify(rRes.issues)}`);
      }
    }
  });

  for (const scenario of fixtureBundle.scenarios) {
    it(`evaluates scenario: ${scenario.id}`, () => {
      const result = evaluateProjection(scenario.records, scenario.grant, scenario.evaluatedAt);

      assert.equal(result.projection.status, scenario.expected.status);
      assert.deepEqual(
        result.projection.records.map((r) => r.id),
        scenario.expected.visibleRecordIds
      );
      assert.deepEqual(
        result.projection.conflicts.map((c) => c.subject),
        scenario.expected.conflictSubjects
      );
      if (scenario.expected.conflictResolution) {
        for (const conflict of result.projection.conflicts) {
          assert.equal(conflict.resolution, scenario.expected.conflictResolution);
        }
      }

      // Non-enumeration: serialized client projection must not contain hidden record IDs
      const serializedProjection = JSON.stringify(result.projection);
      const visibleSet = new Set(scenario.expected.visibleRecordIds);
      for (const rec of scenario.records) {
        if (!visibleSet.has(rec.id)) {
          assert.equal(
            serializedProjection.includes(rec.id),
            false,
            `Hidden record ID ${rec.id} leaked into client projection in ${scenario.id}`
          );
        }
      }

      // Deletion contract distinguishes local removal, future access denial, and third-party copies
      assert.equal(
        result.ownerAudit.deletionContract.thirdPartyCopiesStatus,
        scenario.expected.thirdPartyCopiesStatus
      );
      assert.equal(
        result.ownerAudit.deletionContract.futureAccessBlocked,
        scenario.expected.futureAccessBlocked
      );
      assert.equal(
        result.ownerAudit.deletionContract.localRemovedCount,
        scenario.expected.localRemovedCount
      );
      assert.ok(result.projection.thirdPartyCopyNotice.length > 0);
    });
  }

  it("rejects invalid evaluatedAt timestamp", () => {
    const first = fixtureBundle.scenarios[0]!;
    assert.throws(
      () => evaluateProjection(first.records, first.grant, "not-a-timestamp"),
      /ISO-8601/
    );
  });
});
