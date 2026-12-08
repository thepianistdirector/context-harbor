import { describe, it } from "node:test";
import * as assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { importApprovedFiles, loadArchive } from "../src/index.js";
import { runCli } from "../src/cli.js";

function withTempDir(fn: (dir: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), "context-harbor-t4-"));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("importApprovedFiles (W2-T1)", () => {
  it("imports approved Markdown and JSON files with source path, SHA-256, and import timestamp", () => {
    withTempDir((dir) => {
      const archivePath = join(dir, "archive.json");
      const mdPath = join(dir, "notes.md");
      const jsonPath = join(dir, "facts.json");

      const mdContent = [
        "# Stack Notes",
        "- Preference: Use strict TypeScript on Node 22.",
        "- CI runs on GitHub ubuntu-latest.",
      ].join("\n");
      writeFileSync(mdPath, mdContent, "utf8");

      const jsonContent = JSON.stringify({
        records: [
          {
            subject: "project.license",
            claim: "Repository is licensed under AGPL-3.0.",
            kind: "sourced_fact",
          },
        ],
      });
      writeFileSync(jsonPath, jsonContent, "utf8");

      const importedAt = "2026-12-08T16:00:00Z";
      const result = importApprovedFiles(archivePath, [mdPath, jsonPath], {
        scopes: ["project:context-harbor"],
        actor: "user:alex",
        importedAt,
      });

      assert.equal(result.importedCount, 3);
      assert.equal(result.totalRecords, 3);

      const mdHash = createHash("sha256").update(mdContent).digest("hex");
      const jsonHash = createHash("sha256").update(jsonContent).digest("hex");

      const archive = loadArchive(archivePath);
      assert.equal(archive.records.length, 3);

      const pref = archive.records.find((r) => r.kind === "stated_preference");
      assert.ok(pref);
      assert.equal(pref.provenance.sourceRef, mdPath);
      assert.equal(pref.provenance.contentSha256, mdHash);
      assert.equal(pref.provenance.capturedAt, importedAt);

      const licenseFact = archive.records.find((r) => r.subject === "project.license");
      assert.ok(licenseFact);
      assert.equal(licenseFact.provenance.sourceRef, jsonPath);
      assert.equal(licenseFact.provenance.contentSha256, jsonHash);
      assert.equal(licenseFact.provenance.capturedAt, importedAt);
    });
  });

  it("rejects directories and glob patterns so automatic device discovery is impossible", () => {
    withTempDir((dir) => {
      const archivePath = join(dir, "archive.json");
      assert.throws(
        () =>
          importApprovedFiles(archivePath, [dir], {
            scopes: ["work:coding"],
            actor: "user:alex",
          }),
        /directory/i
      );
      assert.throws(
        () =>
          importApprovedFiles(archivePath, [join(dir, "*.md")], {
            scopes: ["work:coding"],
            actor: "user:alex",
          }),
        /glob|wildcard/i
      );
    });
  });

  it("leaves existing records intact when importing unsupported or malformed files", () => {
    withTempDir((dir) => {
      const archivePath = join(dir, "archive.json");
      const validFile = join(dir, "valid.txt");
      const badJson = join(dir, "broken.json");
      const unsupportedBin = join(dir, "image.png");

      writeFileSync(validFile, "Keep local archives atomic.\n", "utf8");
      writeFileSync(badJson, "{ not valid json", "utf8");
      writeFileSync(unsupportedBin, Buffer.from([0x89, 0x50, 0x4e, 0x47]));

      const first = importApprovedFiles(archivePath, [validFile], {
        scopes: ["work:coding"],
        actor: "user:alex",
        importedAt: "2026-12-08T16:00:00Z",
      });
      assert.equal(first.importedCount, 1);

      assert.throws(
        () =>
          importApprovedFiles(archivePath, [badJson], {
            scopes: ["work:coding"],
            actor: "user:alex",
          }),
        /JSON/i
      );

      assert.throws(
        () =>
          importApprovedFiles(archivePath, [unsupportedBin], {
            scopes: ["work:coding"],
            actor: "user:alex",
          }),
        /unsupported/i
      );

      // Multi-file atomic batch: valid file + malformed file must NOT partially commit
      const secondValid = join(dir, "second.txt");
      writeFileSync(secondValid, "Should not commit when batch fails.\n", "utf8");
      assert.throws(
        () =>
          importApprovedFiles(archivePath, [secondValid, badJson], {
            scopes: ["work:coding"],
            actor: "user:alex",
          }),
        /JSON/i
      );

      const archive = loadArchive(archivePath);
      assert.equal(archive.records.length, 1);
      assert.equal(archive.records[0]?.claim, "Keep local archives atomic.");
    });
  });

  it("runs `harbor import` via CLI and reports actionable errors on failure", () => {
    withTempDir((dir) => {
      const archivePath = join(dir, "archive.json");
      const notePath = join(dir, "cli-note.txt");
      writeFileSync(notePath, "CLI imported fact.\n", "utf8");

      const ok = runCli(["import", "--archive", archivePath, "--scope", "work:coding", notePath]);
      assert.equal(ok.exitCode, 0);
      assert.match(ok.stdout, /Imported 1 record/);

      const bad = runCli(["import", "--archive", archivePath, "--scope", "work:coding", dir]);
      assert.equal(bad.exitCode, 1);
      assert.match(bad.stderr, /directory/i);
    });
  });
});
