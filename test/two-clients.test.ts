import { after, before, describe, it } from "node:test";
import * as assert from "node:assert/strict";
import { request } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  createEmptyArchive,
  revokeGrant,
  saveArchiveAtomic,
  startHttpServer,
  fetchContextOverHttp,
  McpStdioClient,
  type ClientContextResponse,
  type ContextRecord,
  type SharingGrant,
} from "../src/index.js";

const NOTICE =
  "Revoking or expiring a grant blocks future access only; Context Harbor cannot erase information already delivered to a third-party provider.";

function record(
  id: string,
  kind: "stated_preference" | "sourced_fact",
  claim: string,
  scopes: string[]
): ContextRecord {
  return {
    id,
    kind,
    subject: `subject.${id}`,
    claim,
    originalClaim: claim,
    scopes,
    provenance: {
      sourceType: "local_file",
      sourceRef: `notes/${id}.md`,
      capturedAt: "2026-12-01T10:00:00Z",
      actor: "user:alex",
    },
    createdAt: "2026-12-01T10:00:00Z",
    corrections: [],
  };
}

function grant(grantId: string, clientId: string, extra: Partial<SharingGrant> = {}): SharingGrant {
  return {
    grantId,
    clientId,
    clientLabel: clientId,
    allowedScopes: ["project:harbor"],
    allowedKinds: ["stated_preference", "sourced_fact"],
    createdAt: "2026-12-01T00:00:00Z",
    thirdPartyCopyNotice: NOTICE,
    ...extra,
  };
}

const HIDDEN_MARKERS = ["rec_secret", "rec_inference", "personal:health", "SECRET-CLAIM", "INFERENCE-CLAIM"];

function assertNoHiddenData(response: ClientContextResponse): void {
  const serialized = JSON.stringify(response);
  for (const marker of HIDDEN_MARKERS) {
    assert.equal(serialized.includes(marker), false, `hidden marker ${marker} leaked: ${serialized}`);
  }
  assert.deepEqual(
    Object.keys(response).sort(),
    ["clientId", "conflicts", "evaluatedAt", "notice", "records", "status"],
    "response must not carry counts or other archive metadata"
  );
}

function permittedFacts(response: ClientContextResponse): unknown {
  return { records: response.records, conflicts: response.conflicts };
}

describe("two assistants, one scoped context (W3)", () => {
  let dir: string;
  let archivePath: string;
  let http: { url: string; port: number; address: string; close(): Promise<void> };
  const cliPath = resolve(process.cwd(), "dist/src/cli.js");

  before(async () => {
    dir = mkdtempSync(join(tmpdir(), "context-harbor-w3-"));
    archivePath = join(dir, "archive.json");
    const inference: ContextRecord = {
      ...record("rec_inference", "sourced_fact", "INFERENCE-CLAIM likely prefers tabs.", ["project:harbor"]),
      kind: "uncertain_inference",
      uncertaintyNote: "Guessed from one file.",
    };
    saveArchiveAtomic(archivePath, {
      ...createEmptyArchive("2026-12-01T00:00:00Z"),
      records: [
        record("rec_pref", "stated_preference", "Prefer strict TypeScript.", ["project:harbor"]),
        record("rec_shared", "sourced_fact", "CI runs on ubuntu-latest.", ["project:harbor", "personal:health"]),
        record("rec_secret", "sourced_fact", "SECRET-CLAIM private medical note.", ["personal:health"]),
        inference,
      ],
      grants: [
        grant("grant_claude", "assistant:claude-code"),
        grant("grant_codex", "assistant:codex"),
        grant("grant_cursor", "assistant:cursor", {
          createdAt: "2026-01-01T00:00:00Z",
          expiresAt: "2026-01-02T00:00:00Z",
        }),
      ],
    });
    http = await startHttpServer({ archivePath, port: 0 });
  });

  after(async () => {
    await http.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it("binds the HTTP server to 127.0.0.1 only", () => {
    assert.equal(http.address, "127.0.0.1");
  });

  it("serves equivalent permitted facts to an MCP stdio client and an HTTP client", async () => {
    const overHttp = await fetchContextOverHttp(http.url, "assistant:codex");
    assert.equal(overHttp.httpStatus, 200);
    assert.equal(overHttp.body.status, "active");
    assert.deepEqual(
      overHttp.body.records.map((r) => r.id),
      ["rec_pref", "rec_shared"]
    );
    assert.deepEqual(overHttp.body.records[1]!.scopes, ["project:harbor"]);
    assertNoHiddenData(overHttp.body);

    const mcp = McpStdioClient.spawn(process.execPath, [
      cliPath,
      "serve-mcp",
      "--archive",
      archivePath,
      "--client",
      "assistant:claude-code",
    ]);
    try {
      await mcp.initialize();
      const tools = await mcp.listTools();
      assert.deepEqual(tools, ["get_context"]);
      const overMcp = await mcp.getContext();
      assert.equal(overMcp.status, "active");
      assertNoHiddenData(overMcp);
      assert.deepEqual(permittedFacts(overMcp), permittedFacts(overHttp.body));

      // The same grant over the other transport yields the same facts too.
      const claudeOverHttp = await fetchContextOverHttp(http.url, "assistant:claude-code");
      assert.deepEqual(permittedFacts(claudeOverHttp.body), permittedFacts(overMcp));

      // Revocation applies to the live MCP session at once, without a restart.
      revokeGrant(archivePath, "grant_claude", "Switching assistants");
      const afterRevoke = await mcp.getContext();
      assert.equal(afterRevoke.status, "revoked");
      assert.deepEqual(afterRevoke.records, []);
      assert.match(afterRevoke.notice, /future access only/);
      assertNoHiddenData(afterRevoke);
    } finally {
      await mcp.close();
    }
  });

  it("refuses a revoked grant over HTTP immediately, with the honest notice", async () => {
    const before = await fetchContextOverHttp(http.url, "assistant:codex");
    assert.equal(before.body.status, "active");
    revokeGrant(archivePath, "grant_codex", "Done with this tool");
    const res = await fetchContextOverHttp(http.url, "assistant:codex");
    assert.equal(res.httpStatus, 403);
    assert.equal(res.body.status, "revoked");
    assert.deepEqual(res.body.records, []);
    assert.deepEqual(res.body.conflicts, []);
    assert.match(res.body.notice, /cannot erase information already delivered/);
  });

  it("refuses an expired grant and an unknown client without revealing records", async () => {
    const expired = await fetchContextOverHttp(http.url, "assistant:cursor");
    assert.equal(expired.httpStatus, 403);
    assert.equal(expired.body.status, "expired");
    assert.deepEqual(expired.body.records, []);
    assertNoHiddenData(expired.body);

    const unknown = await fetchContextOverHttp(http.url, "assistant:unknown");
    assert.equal(unknown.httpStatus, 403);
    assert.equal(unknown.body.status, "unknown_client");
    assert.deepEqual(unknown.body.records, []);
    assertNoHiddenData(unknown.body);
  });

  it("rejects requests whose Host header is not localhost (DNS rebinding)", async () => {
    const status = await new Promise<number>((resolveStatus, reject) => {
      const req = request(
        {
          host: "127.0.0.1",
          port: http.port,
          path: "/v1/context",
          headers: { host: "attacker.example", "x-harbor-client": "assistant:claude-code" },
        },
        (res) => {
          res.resume();
          resolveStatus(res.statusCode ?? 0);
        }
      );
      req.on("error", reject);
      req.end();
    });
    assert.equal(status, 421);
  });
});
