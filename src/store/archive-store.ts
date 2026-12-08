import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { randomBytes } from "node:crypto";
import type { ContextRecord, SharingGrant } from "../schema/types.js";
import { validateContextRecord, validateSharingGrant } from "../schema/validate.js";

export interface ArchiveData {
  readonly schemaVersion: "1";
  readonly updatedAt: string;
  readonly records: readonly ContextRecord[];
  readonly grants: readonly SharingGrant[];
}

export function createEmptyArchive(nowIso: string = new Date().toISOString()): ArchiveData {
  return {
    schemaVersion: "1",
    updatedAt: nowIso,
    records: [],
    grants: [],
  };
}

export function validateArchiveData(data: unknown): asserts data is ArchiveData {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new Error("Archive file must contain a JSON object.");
  }
  const obj = data as Record<string, unknown>;
  if (obj.schemaVersion !== "1") {
    throw new Error(`Unsupported archive schemaVersion: ${String(obj.schemaVersion)}`);
  }
  if (!Array.isArray(obj.records) || !Array.isArray(obj.grants)) {
    throw new Error("Archive must contain 'records' and 'grants' arrays.");
  }
  for (let i = 0; i < obj.records.length; i++) {
    const res = validateContextRecord(obj.records[i]);
    if (!res.ok) {
      throw new Error(`Invalid record at records[${i}]: ${res.issues[0]?.path} ${res.issues[0]?.message}`);
    }
  }
  for (let i = 0; i < obj.grants.length; i++) {
    const res = validateSharingGrant(obj.grants[i]);
    if (!res.ok) {
      throw new Error(`Invalid grant at grants[${i}]: ${res.issues[0]?.path} ${res.issues[0]?.message}`);
    }
  }
}

export function loadArchive(archivePath: string): ArchiveData {
  const fullPath = resolve(archivePath);
  if (!existsSync(fullPath)) {
    return createEmptyArchive();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(fullPath, "utf8"));
  } catch (err) {
    throw new Error(
      `Failed to parse archive at ${fullPath}: ${err instanceof Error ? err.message : String(err)}`
    );
  }
  validateArchiveData(parsed);
  return parsed;
}

export function saveArchiveAtomic(archivePath: string, data: ArchiveData): void {
  validateArchiveData(data);
  const fullPath = resolve(archivePath);
  const dir = dirname(fullPath);
  mkdirSync(dir, { recursive: true });
  const tmpPath = `${fullPath}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
  const serialized = `${JSON.stringify(data, null, 2)}\n`;
  try {
    writeFileSync(tmpPath, serialized, "utf8");
    renameSync(tmpPath, fullPath);
  } catch (err) {
    if (existsSync(tmpPath)) {
      rmSync(tmpPath, { force: true });
    }
    throw err;
  }
}
