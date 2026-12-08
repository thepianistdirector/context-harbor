#!/usr/bin/env node
import { importApprovedFiles } from "./importer/file-importer.js";

export interface CliResult {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
}

export function runCli(argv: readonly string[]): CliResult {
  const [command, ...rest] = argv;
  if (!command || command === "--help" || command === "-h") {
    return {
      exitCode: 0,
      stdout:
        "Usage:\n  harbor import --archive <path> --scope <scope> [--actor <actor>] <file> [file...]\n",
      stderr: "",
    };
  }

  if (command === "import") {
    let archivePath = "";
    const scopes: string[] = [];
    let actor = "user:local";
    const files: string[] = [];

    for (let i = 0; i < rest.length; i++) {
      const arg = rest[i]!;
      if (arg === "--archive") {
        archivePath = rest[++i] ?? "";
      } else if (arg === "--scope") {
        const s = rest[++i] ?? "";
        if (s) scopes.push(s);
      } else if (arg === "--actor") {
        actor = rest[++i] ?? "";
      } else if (arg.startsWith("--")) {
        return { exitCode: 2, stdout: "", stderr: `Unknown option: ${arg}\n` };
      } else {
        files.push(arg);
      }
    }

    if (!archivePath) {
      return { exitCode: 2, stdout: "", stderr: "Missing required --archive <path>.\n" };
    }
    try {
      const result = importApprovedFiles(archivePath, files, { scopes, actor });
      return {
        exitCode: 0,
        stdout: `Imported ${result.importedCount} record(s) into ${archivePath} (total: ${result.totalRecords}).\n`,
        stderr: "",
      };
    } catch (err) {
      return {
        exitCode: 1,
        stdout: "",
        stderr: `${err instanceof Error ? err.message : String(err)}\n`,
      };
    }
  }

  return { exitCode: 2, stdout: "", stderr: `Unknown command: ${command}\n` };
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
