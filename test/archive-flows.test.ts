import { describe, it } from "node:test";
import * as assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  correctRecord,
  createGrant,
  deleteRecordLocally,
  evaluateProjection,
  exportOpenArchive,
  importApprovedFiles,
  inspectArchive,
  loadArchive,
  reopenOpenArchive,
  revokeGrant,
} from "../src/index.js";
import { runCli } from "../src/cli.js";

function withTempDir(fn: (dir: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), "context-harbor-t5-"));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("inspect, correct, grant/revoke, and export/reopen flows (W2-T2)", () => {
  it("preserves original evidence when a user amends a record", () => {
    withTempDir((dir) => {
      const archivePath = join(dir, "archive.json");
      const notePath = join(dir, "stack.md");
      writeFileSync(notePath, "- CI runs on Node 20.\n", "utf8");

      const imported = importApprovedFiles(archivePath, [notePath], {
        scopes: ["project:context-harbor"],
        actor: "user:alex",
        importedAt: "2026-12-08T16:00:00Z",
      });
      const recId = imported.records[0]!.id;

      const updated = correctRecord(archivePath, recId, {
        amendedValue: "CI runs on Node 22.",
        reason: "Upgraded to Node 22 LTS.",
        actor: "user:alex",
        correctedAt: "2026-12-08T16:05:00Z",
      });

      assert.equal(updated.claim, "CI runs on Node 22.");
      assert.equal(updated.originalClaim, "CI runs on Node 20.");
      assert.equal(updated.corrections.length, 1);
      assert.equal(updated.corrections[0]?.preservesOriginalEvidence, true);

      const inspected = inspectArchive(archivePath);
      assert.equal(inspected.length, 1);
      assert.equal(inspected[0]?.effectiveClaim, "CI runs on Node 22.");
      assert.equal(inspected[0]?.originalEvidence, "CI runs on Node 20.");
      assert.equal(inspected[0]?.amended, true);
    });
  });

  it("exports an open-format archive and reopens it losslessly in a clean workspace", () => {
    withTempDir((dir) => {
      const srcArchive = join(dir, "ws1/archive.json");
      const exportPath = join(dir, "export/harbor-bundle.json");
      const dstArchive = join(dir, "ws2/archive.json");
      const fileA = join(dir, "adr-a.md");
      const fileB = join(dir, "adr-b.md");
      writeFileSync(fileA, "- Archive uses JSON.\n", "utf8");
      writeFileSync(fileB, "- Archive uses SQLite.\n", "utf8");

      const imported = importApprovedFiles(srcArchive, [fileA, fileB], {
        scopes: ["project:context-harbor"],
        actor: "user:alex",
        importedAt: "2026-12-08T16:00:00Z",
      });
      correctRecord(srcArchive, imported.records[0]!.id, {
        amendedValue: "Archive uses atomic JSON files.",
        reason: "Clarified atomic write semantics.",
        actor: "user:alex",
        correctedAt: "2026-12-08T16:10:00Z",
      });
      const grant = createGrant(srcArchive, {
        grantId: "grant_claude",
        clientId: "assistant:claude-code",
        clientLabel: "Claude Code",
        allowedScopes: ["project:context-harbor"],
        allowedKinds: ["stated_preference", "sourced_fact"],
        createdAt: "2026-12-08T16:15:00Z",
        expiresAt: "2026-12-15T16:15:00Z",
      });

      const bundle = exportOpenArchive(srcArchive, exportPath, "2026-12-08T16:20:00Z");
      assert.equal(bundle.format, "context-harbor-open-archive");

      const reopened = reopenOpenArchive(exportPath, dstArchive);
      const original = loadArchive(srcArchive);
      assert.deepEqual(reopened, original);

      // Verify grant and projection still work identically in clean workspace
      const evalRes = evaluateProjection(reopened.records, grant, "2026-12-08T16:30:00Z");
      assert.equal(evalRes.projection.status, "active");
      assert.equal(evalRes.projection.records.length, 2);
    });
  });

  it("rejects corrupted export bundles without overwriting an existing workspace", () => {
    withTempDir((dir) => {
      const existingArchive = join(dir, "existing/archive.json");
      const notePath = join(dir, "keep.txt");
      writeFileSync(notePath, "Must survive corrupted reopen.\n", "utf8");
      importApprovedFiles(existingArchive, [notePath], {
        scopes: ["work:coding"],
        actor: "user:alex",
        importedAt: "2026-12-08T16:00:00Z",
      });

      const exportPath = join(dir, "bundle.json");
      exportOpenArchive(existingArchive, exportPath, "2026-12-08T16:05:00Z");

      // Tamper with exported payload so SHA-256 integrity check fails
      const tampered = readFileSync(exportPath, "utf8").replace(
        "Must survive corrupted reopen.",
        "Tampered claim."
      );
      writeFileSync(exportPath, tampered, "utf8");

      assert.throws(() => reopenOpenArchive(exportPath, existingArchive), /integrity|payloadSha256/i);

      const after = loadArchive(existingArchive);
      assert.equal(after.records.length, 1);
      assert.equal(after.records[0]?.claim, "Must survive corrupted reopen.");
    });
  });

  it("revokes grants and tombstones local records with explicit third-party copy notices", () => {
    withTempDir((dir) => {
      const archivePath = join(dir, "archive.json");
      const notePath = join(dir, "fact.txt");
      writeFileSync(notePath, "Private project detail.\n", "utf8");
      const imported = importApprovedFiles(archivePath, [notePath], {
        scopes: ["work:coding"],
        actor: "user:alex",
        importedAt: "2026-12-08T16:00:00Z",
      });
      const grant = createGrant(archivePath, {
        grantId: "grant_temp",
        clientId: "assistant:temp",
        clientLabel: "Temp Assistant",
        allowedScopes: ["work:coding"],
        allowedKinds: ["sourced_fact"],
        createdAt: "2026-12-08T16:01:00Z",
      });

      const revoked = revokeGrant(archivePath, grant.grantId, "Done with assistant", "2026-12-08T16:05:00Z");
      assert.match(revoked.thirdPartyCopyNotice, /future access only/i);
      const evalAfterRevoke = evaluateProjection(
        loadArchive(archivePath).records,
        revoked.grant,
        "2026-12-08T16:06:00Z"
      );
      assert.equal(evalAfterRevoke.projection.status, "revoked");
      assert.equal(evalAfterRevoke.projection.records.length, 0);

      const del = deleteRecordLocally(archivePath, imported.records[0]!.id, "2026-12-08T16:07:00Z");
      assert.match(del.thirdPartyCopyNotice, /future access only/i);
      assert.equal(del.record.deletedLocallyAt, "2026-12-08T16:07:00Z");
    });
  });

  it("exercises inspect, correct, grant, revoke, export, and reopen via CLI", () => {
    withTempDir((dir) => {
      const archivePath = join(dir, "archive.json");
      const bundlePath = join(dir, "bundle.json");
      const reopenPath = join(dir, "clean/archive.json");
      const notePath = join(dir, "note.txt");
      writeFileSync(notePath, "Original fact.\n", "utf8");

      assert.equal(
        runCli(["import", "--archive", archivePath, "--scope", "work:coding", notePath]).exitCode,
        0
      );
      const inspectRes = runCli(["inspect", "--archive", archivePath]);
      assert.equal(inspectRes.exitCode, 0);
      const views = JSON.parse(inspectRes.stdout) as Array<{ id: string }>;
      const id = views[0]!.id;

      const corrRes = runCli([
        "correct",
        "--archive",
        archivePath,
        "--id",
        id,
        "--claim",
        "Amended fact.",
        "--reason",
        "Updated detail.",
      ]);
      assert.equal(corrRes.exitCode, 0);

      const grantRes = runCli([
        "grant",
        "--archive",
        archivePath,
        "--client",
        "assistant:claude-code",
        "--scope",
        "work:coding",
      ]);
      assert.equal(grantRes.exitCode, 0);
      const grantId = grantRes.stdout.match(/grant_[a-f0-9]+/)?.[0] ?? "";
      assert.ok(grantId.length > 0);

      assert.equal(
        runCli(["revoke", "--archive", archivePath, "--grant", grantId, "--reason", "Test"]).exitCode,
        0
      );
      assert.equal(runCli(["export", "--archive", archivePath, "--out", bundlePath]).exitCode, 0);
      assert.equal(runCli(["reopen", "--bundle", bundlePath, "--archive", reopenPath]).exitCode, 0);

      const reopened = loadArchive(reopenPath);
      assert.equal(reopened.records[0]?.claim, "Amended fact.");
      assert.equal(reopened.records[0]?.originalClaim, "Original fact.");
      assert.equal(reopened.grants[0]?.revokedAt !== undefined, true);
    });
  });
});
