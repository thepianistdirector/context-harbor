import type {
  ContextProjection, ContextRecord, ProjectionDecision, SharingGrant,
} from "../schema/types.js";
import { validateContextRecord, validateSharingGrant } from "../schema/validate.js";

interface Conflict {
  scope: string;
  subject: string;
  claims: { id: string; claim: string }[];
  resolution: "unknown";
}

interface OwnerDecision extends ProjectionDecision {
  deletion: {
    deletionMarked: boolean;
    futureAccessBlocked: boolean;
    thirdPartyCopies: "unknown_cannot_erase";
  };
}

// Check the written calendar day before applying an offset. Date.parse alone
// normalizes impossible days and accepts 24:00 as the following morning.
export function validInstant(value: string): boolean {
  if (typeof value !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) ||
      !Number.isFinite(Date.parse(value))) return false;
  const day = value.slice(0, 10);
  return new Date(day + "T00:00:00Z").toISOString().slice(0, 10) === day;
}

function policy(grant: SharingGrant, evaluatedAt: string) {
  if (!validateSharingGrant(grant).ok || !validInstant(evaluatedAt) ||
      !validInstant(grant.createdAt) || (grant.expiresAt && !validInstant(grant.expiresAt)) ||
      (grant.revokedAt && !validInstant(grant.revokedAt)) || Date.parse(evaluatedAt) < Date.parse(grant.createdAt)) {
    throw new Error("Invalid grant or evaluation time");
  }
  const now = Date.parse(evaluatedAt);
  // Revocation is a recorded event, never a scheduled reactivation under clock skew.
  const status: ContextProjection["status"] = grant.revokedAt ? "revoked"
    : grant.expiresAt && Date.parse(grant.expiresAt) <= now ? "expired" : "active";
  const scopes = new Set(grant.allowedScopes);

  function reason(record: ContextRecord) {
    if (status !== "active") return status;
    if (!validateContextRecord(record).ok || !validInstant(record.createdAt) ||
        (record.expiresAt && !validInstant(record.expiresAt)) ||
        (record.deletedLocallyAt && !validInstant(record.deletedLocallyAt)) ||
        !validInstant(record.provenance.capturedAt) ||
        record.corrections.some(c => !validInstant(c.correctedAt))) return "invalid";
    if (record.deletedLocallyAt) return "forgotten";
    if (!record.scopes.some(scope => scopes.has(scope))) return "scope";
    if (!grant.allowedKinds.includes(record.kind)) return "kind";
    if (record.expiresAt && Date.parse(record.expiresAt) <= now) return "expired";
    if (Date.parse(record.createdAt) > now) return "future";
    return "visible";
  }
  return { status, scopes, reason };
}

// Owner-only. A deletion marker says nothing about physical erasure or remote copies.
export function auditProjection(
  records: readonly ContextRecord[], grant: SharingGrant, evaluatedAt: string,
): OwnerDecision[] {
  const access = policy(grant, evaluatedAt);
  return records.map(record => {
    const reason = access.reason(record);
    return {
      recordId: record?.id ?? "", reason, included: reason === "visible",
      deletion: {
        deletionMarked: !!record?.deletedLocallyAt,
        futureAccessBlocked: reason !== "visible",
        thirdPartyCopies: "unknown_cannot_erase",
      },
    };
  });
}

// Construct the wire shape positively. Even valid objects can have private extra keys.
function toClient(r: ContextRecord, allowed: ReadonlySet<string>): ContextRecord {
  const { id, subject, claim, originalClaim, createdAt, expiresAt } = r;
  const { sourceType, sourceRef, capturedAt, actor, contentSha256 } = r.provenance;
  const base = {
    id, subject, claim, originalClaim, createdAt, ...(expiresAt && { expiresAt }),
    scopes: r.scopes.filter(s => allowed.has(s)),
    provenance: { sourceType, sourceRef, capturedAt, actor, ...(contentSha256 && { contentSha256 }) },
    corrections: r.corrections.map(({
      correctionId, correctedAt, actor, previousValue, amendedValue, reason, preservesOriginalEvidence,
    }) => ({ correctionId, correctedAt, actor, previousValue, amendedValue, reason, preservesOriginalEvidence })),
  };
  if (r.kind === "uncertain_inference") {
    return { ...base, kind: r.kind, uncertaintyNote: r.uncertaintyNote };
  }
  return { ...base, kind: r.kind, ...(r.uncertaintyNote && { uncertaintyNote: r.uncertaintyNote }) };
}

// Group only permitted evidence. No inferred winner or hidden conflict count.
function conflicts(records: ContextRecord[]): Conflict[] {
  const groups = new Map<string, Conflict>();
  for (const { subject, scopes, id, claim } of records) {
    for (const scope of new Set(scopes)) {
      const key = JSON.stringify([scope, subject]);
      const group: Conflict = groups.get(key) ?? { subject, scope, claims: [], resolution: "unknown" };
      group.claims.push({ id, claim });
      groups.set(key, group);
    }
  }
  return [...groups.values()].filter(g => g.claims.some(c => c.claim !== g.claims[0]!.claim));
}

export function projectContext(
  input: readonly ContextRecord[], grant: SharingGrant, evaluatedAt: string,
): ContextProjection & { conflicts: Conflict[] } {
  const { status, reason, scopes } = policy(grant, evaluatedAt);
  const records = input.filter(r => reason(r) === "visible").map(r => toClient(r, scopes));
  return {
    grantId: grant.grantId, clientId: grant.clientId, evaluatedAt, status,
    records, conflicts: conflicts(records), thirdPartyCopyNotice: grant.thirdPartyCopyNotice,
  };
}
