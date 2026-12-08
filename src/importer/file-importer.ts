import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, extname, resolve } from "node:path";
import type { ContextRecord, RecordKind } from "../schema/types.js";
import { validateContextRecord } from "../schema/validate.js";
import { loadArchive, saveArchiveAtomic } from "../store/archive-store.js";

const SUPPORTED_EXTENSIONS = new Set([".md", ".markdown", ".txt", ".json"]);
const GLOB_CHAR_RE = /[*?[\]]/;

export interface ImportOptions {
  readonly scopes: readonly string[];
  readonly actor: string;
  readonly importedAt?: string;
}

export interface ImportResult {
  readonly importedCount: number;
  readonly totalRecords: number;
  readonly records: readonly ContextRecord[];
}

interface RawJsonRecordInput {
  subject?: unknown;
  claim?: unknown;
  kind?: unknown;
  scopes?: unknown;
  uncertaintyNote?: unknown;
  expiresAt?: unknown;
}

function makeRecordId(sourceRef: string, contentSha256: string, index: number): string {
  const hash = createHash("sha256")
    .update(`${sourceRef}:${contentSha256}:${index}`)
    .digest("hex")
    .slice(0, 12);
  return `rec_imp_${hash}`;
}

function slugify(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned.length > 0 ? cleaned.slice(0, 48) : "note";
}

function extractTextOrMarkdownRecords(
  resolvedPath: string,
  content: string,
  contentSha256: string,
  options: Required<ImportOptions>
): ContextRecord[] {
  const fileStem = slugify(basename(resolvedPath, extname(resolvedPath)));
  let currentHeading = fileStem;
  const extracted: ContextRecord[] = [];
  const lines = content.split(/\r?\n/);

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.length === 0) continue;

    const headingMatch = trimmed.match(/^#{1,6}\s+(.+)$/);
    if (headingMatch && headingMatch[1]) {
      currentHeading = slugify(headingMatch[1]);
      continue;
    }

    const bulletCleaned = trimmed.replace(/^[-*+]\s+/, "").trim();
    if (bulletCleaned.length === 0) continue;

    let kind: "sourced_fact" | "stated_preference" = "sourced_fact";
    let claim = bulletCleaned;
    const prefMatch = bulletCleaned.match(/^preference\s*:\s*(.+)$/i);
    if (prefMatch && prefMatch[1]) {
      kind = "stated_preference";
      claim = prefMatch[1].trim();
    }

    const record: ContextRecord = {
      id: makeRecordId(resolvedPath, contentSha256, extracted.length),
      kind,
      subject: `file.${fileStem}.${currentHeading}`,
      claim,
      originalClaim: claim,
      scopes: [...options.scopes],
      provenance: {
        sourceType: "local_file",
        sourceRef: resolvedPath,
        capturedAt: options.importedAt,
        actor: options.actor,
        contentSha256,
      },
      createdAt: options.importedAt,
      corrections: [],
    };
    extracted.push(record);
  }

  return extracted;
}

function extractJsonRecords(
  resolvedPath: string,
  content: string,
  contentSha256: string,
  options: Required<ImportOptions>
): ContextRecord[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (err) {
    throw new Error(
      `Malformed JSON in ${resolvedPath}: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  let items: unknown[];
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (
    typeof parsed === "object" &&
    parsed !== null &&
    Array.isArray((parsed as { records?: unknown }).records)
  ) {
    items = (parsed as { records: unknown[] }).records;
  } else {
    throw new Error(
      `Invalid JSON structure in ${resolvedPath}: expected an array or an object with a 'records' array.`
    );
  }

  const extracted: ContextRecord[] = [];
  for (let i = 0; i < items.length; i++) {
    const raw = items[i];
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      throw new Error(`Invalid JSON record entry at ${resolvedPath}[${i}]: expected an object.`);
    }
    const item = raw as RawJsonRecordInput;
    const kind = (item.kind ?? "sourced_fact") as RecordKind;
    const claim = typeof item.claim === "string" ? item.claim.trim() : "";
    const subject = typeof item.subject === "string" ? item.subject.trim() : "";
    const scopes = Array.isArray(item.scopes)
      ? (item.scopes as string[])
      : [...options.scopes];

    // Built from untrusted JSON, so it is typed only after validation passes.
    const record = {
      id: makeRecordId(resolvedPath, contentSha256, i),
      kind,
      subject,
      claim,
      originalClaim: claim,
      scopes,
      provenance: {
        sourceType: "local_file",
        sourceRef: resolvedPath,
        capturedAt: options.importedAt,
        actor: options.actor,
        contentSha256,
      },
      createdAt: options.importedAt,
      ...(typeof item.uncertaintyNote === "string" ? { uncertaintyNote: item.uncertaintyNote } : {}),
      ...(typeof item.expiresAt === "string" ? { expiresAt: item.expiresAt } : {}),
      corrections: [],
    };

    const validation = validateContextRecord(record);
    if (!validation.ok) {
      const firstIssue = validation.issues[0];
      throw new Error(
        `Invalid JSON record at ${resolvedPath}[${i}]: ${firstIssue?.path} ${firstIssue?.message}`
      );
    }
    extracted.push(record as ContextRecord);
  }

  return extracted;
}

export function importApprovedFiles(
  archivePath: string,
  filePaths: readonly string[],
  options: ImportOptions
): ImportResult {
  if (!Array.isArray(filePaths) || filePaths.length === 0) {
    throw new Error("At least one explicit file path is required.");
  }
  if (!Array.isArray(options.scopes) || options.scopes.length === 0) {
    throw new Error("At least one scope is required for import.");
  }
  if (typeof options.actor !== "string" || options.actor.trim().length === 0) {
    throw new Error("A non-empty actor is required for import.");
  }

  const resolvedOptions: Required<ImportOptions> = {
    scopes: options.scopes,
    actor: options.actor.trim(),
    importedAt: options.importedAt ?? new Date().toISOString(),
  };

  // Load existing archive first to verify it is intact before staging imports
  const existing = loadArchive(archivePath);
  const staged: ContextRecord[] = [];

  for (const rawPath of filePaths) {
    if (typeof rawPath !== "string" || rawPath.trim().length === 0) {
      throw new Error("File path must be a non-empty string.");
    }
    if (GLOB_CHAR_RE.test(rawPath)) {
      throw new Error(
        `Glob/wildcard paths are forbidden ('${rawPath}'); pass explicit approved file paths only.`
      );
    }
    const resolvedPath = resolve(rawPath);
    if (!existsSync(resolvedPath)) {
      throw new Error(`Approved file not found: ${resolvedPath}`);
    }
    const stat = statSync(resolvedPath);
    if (stat.isDirectory()) {
      throw new Error(
        `Refusing directory import ('${resolvedPath}'): automatic directory discovery is forbidden; pass explicit file paths.`
      );
    }
    if (!stat.isFile()) {
      throw new Error(`Unsupported non-regular file: ${resolvedPath}`);
    }

    const ext = extname(resolvedPath).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.has(ext)) {
      throw new Error(
        `Unsupported file extension '${ext || "(none)"}' for ${resolvedPath}. Supported formats: .md, .markdown, .txt, .json.`
      );
    }

    const rawBytes = readFileSync(resolvedPath);
    const contentSha256 = createHash("sha256").update(rawBytes).digest("hex");
    const content = rawBytes.toString("utf8");

    const extracted =
      ext === ".json"
        ? extractJsonRecords(resolvedPath, content, contentSha256, resolvedOptions)
        : extractTextOrMarkdownRecords(resolvedPath, content, contentSha256, resolvedOptions);

    for (const rec of extracted) {
      const check = validateContextRecord(rec);
      if (!check.ok) {
        throw new Error(
          `Extracted record failed validation (${resolvedPath}): ${check.issues[0]?.path} ${check.issues[0]?.message}`
        );
      }
      staged.push(rec);
    }
  }

  // Deduplicate by ID (re-importing identical content replaces matching ID idempotently)
  const byId = new Map<string, ContextRecord>();
  for (const rec of existing.records) {
    byId.set(rec.id, rec);
  }
  for (const rec of staged) {
    byId.set(rec.id, rec);
  }

  const mergedRecords = [...byId.values()];
  saveArchiveAtomic(archivePath, {
    schemaVersion: "1",
    updatedAt: resolvedOptions.importedAt,
    records: mergedRecords,
    grants: existing.grants,
  });

  return {
    importedCount: staged.length,
    totalRecords: mergedRecords.length,
    records: staged,
  };
}
