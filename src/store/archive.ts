import {
  closeSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, renameSync,
  unlinkSync, writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { validateContextRecord } from "../schema/validate.js";
import type { ContextRecord } from "../schema/types.js";
import { describeIssues, type RecordIssue } from "../schema/messages.js";
import { withArchiveLock } from "./lock.js";

export const migrations: Record<number, (raw: unknown) => unknown> = {};
const version = 1;

function format(raw: unknown): number {
  const n = (raw as { formatVersion?: unknown } | null)?.formatVersion;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0) {
    throw new Error("archive format is missing or invalid");
  }
  if (n > version) {
    throw new Error(`archive format ${n} is newer than this build supports (${version}); upgrade Context Harbor`);
  }
  return n;
}

function validate(records: unknown): asserts records is ContextRecord[] {
  if (!Array.isArray(records)) throw new Error("Expected an array of records");
  const ids = new Set<string>();
  const issues: RecordIssue[] = [];
  for (const [i, record] of records.entries()) {
    const info = { recordNumber: i + 1 };
    const result = validateContextRecord(record);
    for (const issue of result.issues) issues.push({ ...issue, ...info });
    if (!result.ok) continue;
    if (ids.has(record.id)) issues.push({ ...info, path: "id", message: "is duplicated" });
    ids.add(record.id);
  }
  if (issues.length) {
    throw Object.assign(new Error(describeIssues(issues).join("\n")), { issues });
  }
}

function regular(file: string) {
  const entry = lstatSync(file, { throwIfNoEntry: false });
  if (entry && !entry.isFile()) throw new Error("Expected a regular archive file");
  return !!entry;
}

export function openArchive(directory: string) {
  const dir = resolve(directory);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!lstatSync(dir).isDirectory()) throw new Error("Expected an archive directory");
  const file = join(dir, "archive.json");
  const temp = file + ".tmp";

  function write(records: ContextRecord[]) {
    records.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const bytes = JSON.stringify({ formatVersion: version, records });
    // JSON serialization can transform even an otherwise valid JS object.
    const persisted = JSON.parse(bytes).records;
    validate(persisted);
    if (persisted.some((record, i) => record.id !== records[i]!.id)) {
      throw new Error("Record identity changed during serialization");
    }
    const fd = openSync(temp, "wx", 0o600);
    try {
      writeFileSync(fd, bytes);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(temp, file);
  }

  function load(underLock = false): ContextRecord[] {
    if (!regular(file)) return [];
    let raw = JSON.parse(readFileSync(file, "utf8"));
    const original = format(raw);
    if (original < version && !underLock) {
      return withArchiveLock(dir, () => load(true));
    }
    for (let n = original; n < version; n++) {
      const migrate = migrations[n];
      if (!migrate) throw new Error(`No migration from archive format ${n}`);
      raw = migrate(raw);
      if (format(raw) !== n + 1) throw new Error("Invalid migration step");
    }
    const records: unknown = raw.records;
    validate(records);
    if (original < version) write(records);
    return records;
  }

  function cleanup() {
    if (regular(temp)) unlinkSync(temp);
  }
  if (regular(temp)) withArchiveLock(dir, cleanup);
  load();

  return {
    list: () => load(),
    get: (id: string) => load().find(record => record.id === id),
    putMany(records: readonly ContextRecord[]) {
      withArchiveLock(dir, () => {
        validate(records);
        const batch = structuredClone(records);
        validate(batch);
        cleanup();
        const index = new Map(load(true).map(record => [record.id, record]));
        for (const record of batch) index.set(record.id, record);
        write([...index.values()]);
      });
    },
  };
}
