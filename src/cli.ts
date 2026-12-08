#!/usr/bin/env node
import {
  correctRecord,
  createGrant,
  exportOpenArchive,
  inspectArchive,
  reopenOpenArchive,
  revokeGrant,
} from "./archive/flows.js";
import { importApprovedFiles } from "./importer/file-importer.js";
import type { RecordKind } from "./schema/types.js";

export interface CliResult {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
}

function parseFlags(args: readonly string[]): {
  flags: Map<string, string[]>;
  positionals: string[];
} {
  const flags = new Map<string, string[]>();
  const positionals: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const token = args[i]!;
    if (token.startsWith("--")) {
      const value = args[i + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new Error(`Missing value for option ${token}`);
      }
      i++;
      const list = flags.get(token);
      if (list) list.push(value);
      else flags.set(token, [value]);
    } else {
      positionals.push(token);
    }
  }
  return { flags, positionals };
}

function firstFlag(flags: Map<string, string[]>, name: string): string | undefined {
  return flags.get(name)?.[0];
}

export function runCli(argv: readonly string[]): CliResult {
  const [command, ...rest] = argv;
  if (!command || command === "--help" || command === "-h") {
    return {
      exitCode: 0,
      stdout: [
        "Usage:",
        "  harbor import  --archive <path> --scope <scope> [--actor <actor>] <file> [file...]",
        "  harbor inspect --archive <path>",
        "  harbor correct --archive <path> --id <recordId> --claim <text> --reason <text> [--actor <actor>]",
        "  harbor grant   --archive <path> --client <clientId> --label <label> --scope <scope> --kind <kind> [--expires <iso>]",
        "  harbor revoke  --archive <path> --grant <grantId> --reason <text>",
        "  harbor export  --archive <path> --out <bundlePath>",
        "  harbor reopen  --bundle <bundlePath> --archive <targetPath>",
        "",
      ].join("\n"),
      stderr: "",
    };
  }

  try {
    const { flags, positionals } = parseFlags(rest);

    if (command === "import") {
      const archivePath = firstFlag(flags, "--archive") ?? "";
      const scopes = flags.get("--scope") ?? [];
      const actor = firstFlag(flags, "--actor") ?? "user:local";
      if (!archivePath) return { exitCode: 2, stdout: "", stderr: "Missing required --archive <path>.\n" };
      const result = importApprovedFiles(archivePath, positionals, { scopes, actor });
      return {
        exitCode: 0,
        stdout: `Imported ${result.importedCount} record(s) into ${archivePath} (total: ${result.totalRecords}).\n`,
        stderr: "",
      };
    }

    if (command === "inspect") {
      const archivePath = firstFlag(flags, "--archive") ?? "";
      if (!archivePath) return { exitCode: 2, stdout: "", stderr: "Missing required --archive <path>.\n" };
      const views = inspectArchive(archivePath);
      return { exitCode: 0, stdout: `${JSON.stringify(views, null, 2)}\n`, stderr: "" };
    }

    if (command === "correct") {
      const archivePath = firstFlag(flags, "--archive") ?? "";
      const id = firstFlag(flags, "--id") ?? "";
      const amendedValue = firstFlag(flags, "--claim") ?? "";
      const reason = firstFlag(flags, "--reason") ?? "";
      const actor = firstFlag(flags, "--actor") ?? "user:local";
      if (!archivePath || !id || !amendedValue || !reason) {
        return {
          exitCode: 2,
          stdout: "",
          stderr: "Required: --archive, --id, --claim, --reason.\n",
        };
      }
      const updated = correctRecord(archivePath, id, { amendedValue, reason, actor });
      return {
        exitCode: 0,
        stdout: `Amended ${updated.id} (corrections: ${updated.corrections.length}; original evidence preserved).\n`,
        stderr: "",
      };
    }

    if (command === "grant") {
      const archivePath = firstFlag(flags, "--archive") ?? "";
      const clientId = firstFlag(flags, "--client") ?? "";
      const clientLabel = firstFlag(flags, "--label") ?? clientId;
      const allowedScopes = flags.get("--scope") ?? [];
      const allowedKinds = (flags.get("--kind") ?? ["stated_preference", "sourced_fact"]) as RecordKind[];
      const expiresAt = firstFlag(flags, "--expires");
      if (!archivePath || !clientId || allowedScopes.length === 0) {
        return { exitCode: 2, stdout: "", stderr: "Required: --archive, --client, --scope.\n" };
      }
      const grant = createGrant(archivePath, {
        clientId,
        clientLabel,
        allowedScopes,
        allowedKinds,
        ...(expiresAt !== undefined ? { expiresAt } : {}),
      });
      return {
        exitCode: 0,
        stdout: `Created grant ${grant.grantId} for ${grant.clientId}.\n${grant.thirdPartyCopyNotice}\n`,
        stderr: "",
      };
    }

    if (command === "revoke") {
      const archivePath = firstFlag(flags, "--archive") ?? "";
      const grantId = firstFlag(flags, "--grant") ?? "";
      const reason = firstFlag(flags, "--reason") ?? "Revoked by owner";
      if (!archivePath || !grantId) {
        return { exitCode: 2, stdout: "", stderr: "Required: --archive, --grant.\n" };
      }
      const res = revokeGrant(archivePath, grantId, reason);
      return {
        exitCode: 0,
        stdout: `Revoked grant ${res.grant.grantId}.\n${res.thirdPartyCopyNotice}\n`,
        stderr: "",
      };
    }

    if (command === "export") {
      const archivePath = firstFlag(flags, "--archive") ?? "";
      const outPath = firstFlag(flags, "--out") ?? "";
      if (!archivePath || !outPath) {
        return { exitCode: 2, stdout: "", stderr: "Required: --archive, --out.\n" };
      }
      const bundle = exportOpenArchive(archivePath, outPath);
      return {
        exitCode: 0,
        stdout: `Exported ${bundle.archive.records.length} record(s) to ${outPath} (sha256: ${bundle.payloadSha256}).\n`,
        stderr: "",
      };
    }

    if (command === "reopen") {
      const bundlePath = firstFlag(flags, "--bundle") ?? "";
      const archivePath = firstFlag(flags, "--archive") ?? "";
      if (!bundlePath || !archivePath) {
        return { exitCode: 2, stdout: "", stderr: "Required: --bundle, --archive.\n" };
      }
      const restored = reopenOpenArchive(bundlePath, archivePath);
      return {
        exitCode: 0,
        stdout: `Reopened ${restored.records.length} record(s) and ${restored.grants.length} grant(s) into ${archivePath}.\n`,
        stderr: "",
      };
    }

    return { exitCode: 2, stdout: "", stderr: `Unknown command: ${command}\n` };
  } catch (err) {
    return {
      exitCode: 1,
      stdout: "",
      stderr: `${err instanceof Error ? err.message : String(err)}\n`,
    };
  }
}

const isMain =
  typeof process !== "undefined" &&
  process.argv[1] !== undefined &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));

if (isMain) {
  const res = runCli(process.argv.slice(2));
  if (res.stdout) process.stdout.write(res.stdout);
  if (res.stderr) process.stderr.write(res.stderr);
  process.exit(res.exitCode);
}
