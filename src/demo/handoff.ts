import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { projectContext, type ContextRecord, type SharingGrant } from "../index.js";

const createdAt = "2026-12-11T10:00:00Z";
const now = "2026-12-11T11:00:00Z";
const expiry = "2026-12-11T12:00:00Z";
const notice = "Revocation blocks future reads. Exported copies can remain.";
function rule(id: string, line: number, claim: string, scope: string): ContextRecord {
  return {
    id, createdAt, subject: "indentation", claim, originalClaim: claim,
    kind: "stated_preference", scopes: [scope], corrections: [],
    provenance: { sourceType: "local_file", sourceRef: `kite.md#L${line}`,
      actor: "demo-author", capturedAt: createdAt },
  };
}
const candidates = [
  rule("two", 3, "Use two spaces for indentation.", "project:kite"),
  rule("four", 7, "Use four spaces for indentation.", "project:kite"),
  rule("unselected", 9, "private-marker", "other"),
];

function grant(clientId: string): SharingGrant {
  return {
    grantId: "grant-" + clientId, clientId, clientLabel: clientId, createdAt,
    allowedScopes: ["project:kite"], allowedKinds: ["stated_preference"],
    expiresAt: expiry, thirdPartyCopyNotice: notice,
  };
}

function main([choice, action, confirmation, ...extra]: string[]) {
  if (choice !== "two" && choice !== "four") throw new Error("Choose two or four");
  const a = grant("a");
  const b = grant("b");
  const owned = projectContext(candidates, a, now);
  console.error("Local comparison", JSON.stringify(owned.conflicts));
  for (const r of owned.records) console.error(r.id, r.claim, r.provenance.sourceRef);

  // Selection narrows the view further than scope. Neither grant travels with it.
  const selected = candidates.filter(r => r.id === choice);
  const grants = new Map([["a", a], ["b", b]]);
  function request(client: string, time: string) {
    const current = grants.get(client);
    if (!current) return "denied";
    const view = projectContext(selected, current, time);
    if (view.status !== "active" || view.records.length !== 1) return "denied";
    return JSON.stringify({ version: 1, records: view.records, notice }) + "\n";
  }

  const preview = request("a", now);
  if (preview === "denied") throw new Error("Cannot preview");
  const digest = createHash("sha256").update(preview).digest("hex");
  if (action === undefined) {
    process.stdout.write(preview);
    console.error("To deliver this exact preview, run");
    console.error(`node dist/src/demo/handoff.js ${choice} --send ${digest}`);
    return;
  }
  if (action !== "--send" || confirmation !== digest || extra.length) {
    throw new Error("Review the current preview before sending");
  }
  const exported = request("a", now);
  if (exported !== preview || request("b", now) !== preview) throw new Error("View changed");
  const dir = mkdtempSync(join(tmpdir(), "kite-"));
  try {
    const file = join(dir, "view.json");
    writeFileSync(file, exported, { flag: "wx", mode: 0o600 });
    // Client A formats from the selected record. B reads the portable bytes independently.
    const claim = JSON.parse(exported).records[0].claim;
    const match = /^Use (two|four) spaces for indentation\.$/.exec(claim);
    if (!match) throw new Error("Unsupported convention");
    const width = match[1] === "two" ? 2 : 4;
    const firstClient = "return kite".padStart("return kite".length + width);
    const input = readFileSync(file);
    if (!input.equals(Buffer.from(preview))) throw new Error("Export changed");
    const client = fileURLToPath(new URL("./client.js", import.meta.url));
    const result = spawnSync(process.execPath, [client], {
      input, cwd: dir, env: {}, encoding: "utf8",
    });
    if (result.status !== 0) throw new Error("Second client refused the view");
    const { returned, formatted } = JSON.parse(result.stdout);
    if (returned !== preview || firstClient !== formatted) throw new Error("Round trip changed the view");
    grants.set("a", { ...a, revokedAt: now });
    console.log(JSON.stringify({
      exported, returned, firstClient, formatted,
      afterRevoke: { a: request("a", now), b: request("b", now) },
      afterExpiry: request("b", expiry), retained: readFileSync(file, "utf8"),
    }, null, 2));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : "Handoff failed");
  process.exitCode = 1;
}
