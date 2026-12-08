import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type {
  ContextRecord,
  CorrectionEntry,
  RecordKind,
  SharingGrant,
} from "../schema/types.js";
import { validateContextRecord, validateSharingGrant } from "../schema/validate.js";
import { loadArchive, saveArchiveAtomic, type ArchiveData } from "../store/archive-store.js";

export const DEFAULT_THIRD_PARTY_COPY_NOTICE =
  "Revoking or expiring a grant blocks future access only; Context Harbor cannot erase information already delivered to a third-party provider.";

export interface InspectRecordView {
  readonly id: string;
  readonly kind: RecordKind;
  readonly subject: string;
  readonly effectiveClaim: string;
  readonly originalEvidence: string;
  readonly amended: boolean;
  readonly scopes: readonly string[];
  readonly provenance: ContextRecord["provenance"];
  readonly corrections: readonly CorrectionEntry[];
  readonly deletedLocallyAt?: string;
}

export interface CorrectRecordOptions {
  readonly amendedValue: string;
  readonly reason: string;
  readonly actor: string;
  readonly correctedAt?: string;
}

export interface CreateGrantOptions {
  readonly grantId?: string;
  readonly clientId: string;
  readonly clientLabel: string;
  readonly allowedScopes: readonly string[];
  readonly allowedKinds: readonly RecordKind[];
  readonly createdAt?: string;
  readonly expiresAt?: string;
  readonly thirdPartyCopyNotice?: string;
}

export interface OpenArchiveBundle {
  readonly format: "context-harbor-open-archive";
  readonly schemaVersion: "1";
  readonly exportedAt: string;
  readonly payloadSha256: string;
  readonly archive: ArchiveData;
}

export function inspectArchive(archivePath: string): readonly InspectRecordView[] {
  const archive = loadArchive(archivePath);
  return archive.records.map((r) => ({
    id: r.id,
    kind: r.kind,
    subject: r.subject,
    effectiveClaim: r.claim,
    originalEvidence: r.originalClaim,
    amended: r.corrections.length > 0,
    scopes: r.scopes,
    provenance: r.provenance,
    corrections: r.corrections,
    ...(r.deletedLocallyAt !== undefined ? { deletedLocallyAt: r.deletedLocallyAt } : {}),
  }));
}

export function correctRecord(
  archivePath: string,
  recordId: string,
  options: CorrectRecordOptions
): ContextRecord {
  const archive = loadArchive(archivePath);
  const idx = archive.records.findIndex((r) => r.id === recordId);
  if (idx === -1) {
    throw new Error(`Record not found: ${recordId}`);
  }
  const current = archive.records[idx]!;
  const correctedAt = options.correctedAt ?? new Date().toISOString();
  const entry: CorrectionEntry = {
    correctionId: `corr_${randomBytes(6).toString("hex")}`,
    correctedAt,
    actor: options.actor.trim(),
    previousValue: current.claim,
    amendedValue: options.amendedValue.trim(),
    reason: options.reason.trim(),
    preservesOriginalEvidence: true,
  };
  const updated: ContextRecord = {
    ...current,
    claim: entry.amendedValue,
    corrections: [...current.corrections, entry],
  };
  const check = validateContextRecord(updated);
  if (!check.ok) {
    throw new Error(`Invalid correction: ${check.issues[0]?.path} ${check.issues[0]?.message}`);
  }
  const records = [...archive.records];
  records[idx] = updated;
  saveArchiveAtomic(archivePath, {
    ...archive,
    updatedAt: correctedAt,
    records,
  });
  return updated;
}

export function deleteRecordLocally(
  archivePath: string,
  recordId: string,
  deletedAt: string = new Date().toISOString()
): { record: ContextRecord; thirdPartyCopyNotice: string } {
  const archive = loadArchive(archivePath);
  const idx = archive.records.findIndex((r) => r.id === recordId);
  if (idx === -1) {
    throw new Error(`Record not found: ${recordId}`);
  }
  const updated: ContextRecord = {
    ...archive.records[idx]!,
    deletedLocallyAt: deletedAt,
  };
  const check = validateContextRecord(updated);
  if (!check.ok) {
    throw new Error(`Invalid local deletion: ${check.issues[0]?.path} ${check.issues[0]?.message}`);
  }
  const records = [...archive.records];
  records[idx] = updated;
  saveArchiveAtomic(archivePath, {
    ...archive,
    updatedAt: deletedAt,
    records,
  });
  return { record: updated, thirdPartyCopyNotice: DEFAULT_THIRD_PARTY_COPY_NOTICE };
}

export function createGrant(archivePath: string, options: CreateGrantOptions): SharingGrant {
  const archive = loadArchive(archivePath);
  const createdAt = options.createdAt ?? new Date().toISOString();
  const grantId = options.grantId ?? `grant_${randomBytes(6).toString("hex")}`;
  if (archive.grants.some((g) => g.grantId === grantId)) {
    throw new Error(`Grant already exists: ${grantId}`);
  }
  const grant: SharingGrant = {
    grantId,
    clientId: options.clientId.trim(),
    clientLabel: options.clientLabel.trim(),
    allowedScopes: [...options.allowedScopes],
    allowedKinds: [...options.allowedKinds],
    createdAt,
    ...(options.expiresAt !== undefined ? { expiresAt: options.expiresAt } : {}),
    thirdPartyCopyNotice: options.thirdPartyCopyNotice ?? DEFAULT_THIRD_PARTY_COPY_NOTICE,
  };
  const check = validateSharingGrant(grant);
  if (!check.ok) {
    throw new Error(`Invalid grant: ${check.issues[0]?.path} ${check.issues[0]?.message}`);
  }
  saveArchiveAtomic(archivePath, {
    ...archive,
    updatedAt: createdAt,
    grants: [...archive.grants, grant],
  });
  return grant;
}

export function revokeGrant(
  archivePath: string,
  grantId: string,
  reason: string,
  revokedAt: string = new Date().toISOString()
): { grant: SharingGrant; thirdPartyCopyNotice: string } {
  const archive = loadArchive(archivePath);
  const idx = archive.grants.findIndex((g) => g.grantId === grantId);
  if (idx === -1) {
    throw new Error(`Grant not found: ${grantId}`);
  }
  const current = archive.grants[idx]!;
  const updated: SharingGrant = {
    ...current,
    revokedAt,
    revocationReason: reason.trim(),
  };
  const check = validateSharingGrant(updated);
  if (!check.ok) {
    throw new Error(`Invalid revocation: ${check.issues[0]?.path} ${check.issues[0]?.message}`);
  }
  const grants = [...archive.grants];
  grants[idx] = updated;
  saveArchiveAtomic(archivePath, {
    ...archive,
    updatedAt: revokedAt,
    grants,
  });
  return { grant: updated, thirdPartyCopyNotice: updated.thirdPartyCopyNotice };
}

export function exportOpenArchive(
  archivePath: string,
  exportPath: string,
  exportedAt: string = new Date().toISOString()
): OpenArchiveBundle {
  const archive = loadArchive(archivePath);
  const payloadSha256 = createHash("sha256").update(JSON.stringify(archive)).digest("hex");
  const bundle: OpenArchiveBundle = {
    format: "context-harbor-open-archive",
    schemaVersion: "1",
    exportedAt,
    payloadSha256,
    archive,
  };
  const fullOut = resolve(exportPath);
  mkdirSync(dirname(fullOut), { recursive: true });
  writeFileSync(fullOut, `${JSON.stringify(bundle, null, 2)}\n`, "utf8");
  return bundle;
}

export function reopenOpenArchive(exportPath: string, targetArchivePath: string): ArchiveData {
  const fullIn = resolve(exportPath);
  if (!existsSync(fullIn)) {
    throw new Error(`Export bundle not found: ${fullIn}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(fullIn, "utf8"));
  } catch (err) {
    throw new Error(
      `Corrupted export bundle JSON (${fullIn}): ${err instanceof Error ? err.message : String(err)}`
    );
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Export bundle must be a JSON object.");
  }
  const bundle = parsed as Partial<OpenArchiveBundle>;
  if (bundle.format !== "context-harbor-open-archive" || bundle.schemaVersion !== "1") {
    throw new Error(`Unsupported export bundle format: ${String(bundle.format)} / ${String(bundle.schemaVersion)}`);
  }
  if (!bundle.archive || typeof bundle.payloadSha256 !== "string") {
    throw new Error("Export bundle missing archive payload or payloadSha256.");
  }
  const computed = createHash("sha256").update(JSON.stringify(bundle.archive)).digest("hex");
  if (computed !== bundle.payloadSha256) {
    throw new Error("Export bundle integrity check failed: payloadSha256 mismatch.");
  }
  // saveArchiveAtomic validates all records & grants before touching targetArchivePath
  saveArchiveAtomic(targetArchivePath, bundle.archive);
  return loadArchive(targetArchivePath);
}
