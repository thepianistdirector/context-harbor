import type {
  ContextProjection,
  ContextRecord,
  ProjectionDecision,
  SharingGrant,
} from "../schema/types.js";

const ISO_8601_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

export interface ConflictGroup {
  readonly subject: string;
  readonly recordIds: readonly string[];
  readonly claims: readonly string[];
  readonly resolution: "unknown";
  readonly note: string;
}

export interface ClientProjection extends ContextProjection {
  readonly conflicts: readonly ConflictGroup[];
}

export interface DeletionContractSummary {
  readonly localRemovedCount: number;
  readonly futureAccessBlocked: boolean;
  readonly thirdPartyCopiesStatus: "unknown_cannot_erase";
  readonly notice: string;
}

export interface EvaluatedProjection {
  readonly projection: ClientProjection;
  readonly ownerAudit: {
    readonly decisions: readonly ProjectionDecision[];
    readonly deletionContract: DeletionContractSummary;
  };
}

function parseIsoTimestamp(value: string, label: string): number {
  if (!ISO_8601_RE.test(value)) {
    throw new RangeError(`${label} must be a valid ISO-8601 timestamp with timezone offset.`);
  }
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) {
    throw new RangeError(`${label} must be a valid ISO-8601 timestamp.`);
  }
  return ms;
}

function detectConflicts(visibleRecords: readonly ContextRecord[]): ConflictGroup[] {
  const bySubject = new Map<string, ContextRecord[]>();
  for (const record of visibleRecords) {
    const list = bySubject.get(record.subject);
    if (list) {
      list.push(record);
    } else {
      bySubject.set(record.subject, [record]);
    }
  }

  const conflicts: ConflictGroup[] = [];
  const subjects = [...bySubject.keys()].sort();
  for (const subject of subjects) {
    const group = bySubject.get(subject)!;
    const distinctClaims = [...new Set(group.map((r) => r.claim.trim()))];
    if (distinctClaims.length > 1) {
      conflicts.push({
        subject,
        recordIds: group.map((r) => r.id),
        claims: distinctClaims,
        resolution: "unknown",
        note: "Conflicting claims from multiple sources; explicit user resolution required.",
      });
    }
  }
  return conflicts;
}

export function evaluateProjection(
  records: readonly ContextRecord[],
  grant: SharingGrant,
  evaluatedAt: string
): EvaluatedProjection {
  const nowMs = parseIsoTimestamp(evaluatedAt, "evaluatedAt");
  const sortedRecords = [...records].sort((a, b) => a.id.localeCompare(b.id));
  const localRemovedCount = sortedRecords.filter(
    (r) => r.deletedLocallyAt !== undefined && parseIsoTimestamp(r.deletedLocallyAt, "deletedLocallyAt") <= nowMs
  ).length;

  // Check grant revocation first (revocation takes precedence over expiry)
  if (grant.revokedAt !== undefined && parseIsoTimestamp(grant.revokedAt, "grant.revokedAt") <= nowMs) {
    return {
      projection: {
        grantId: grant.grantId,
        clientId: grant.clientId,
        evaluatedAt,
        status: "revoked",
        records: [],
        conflicts: [],
        thirdPartyCopyNotice: grant.thirdPartyCopyNotice,
      },
      ownerAudit: {
        decisions: sortedRecords.map((r) => ({
          recordId: r.id,
          included: false,
          reason: "grant_revoked",
        })),
        deletionContract: {
          localRemovedCount,
          futureAccessBlocked: true,
          thirdPartyCopiesStatus: "unknown_cannot_erase",
          notice: grant.thirdPartyCopyNotice,
        },
      },
    };
  }

  // Check grant expiry
  if (grant.expiresAt !== undefined && parseIsoTimestamp(grant.expiresAt, "grant.expiresAt") <= nowMs) {
    return {
      projection: {
        grantId: grant.grantId,
        clientId: grant.clientId,
        evaluatedAt,
        status: "expired",
        records: [],
        conflicts: [],
        thirdPartyCopyNotice: grant.thirdPartyCopyNotice,
      },
      ownerAudit: {
        decisions: sortedRecords.map((r) => ({
          recordId: r.id,
          included: false,
          reason: "grant_expired",
        })),
        deletionContract: {
          localRemovedCount,
          futureAccessBlocked: true,
          thirdPartyCopiesStatus: "unknown_cannot_erase",
          notice: grant.thirdPartyCopyNotice,
        },
      },
    };
  }

  const allowedScopes = new Set(grant.allowedScopes);
  const allowedKinds = new Set(grant.allowedKinds);
  const visibleRecords: ContextRecord[] = [];
  const decisions: ProjectionDecision[] = [];

  for (const record of sortedRecords) {
    if (
      record.deletedLocallyAt !== undefined &&
      parseIsoTimestamp(record.deletedLocallyAt, "record.deletedLocallyAt") <= nowMs
    ) {
      decisions.push({ recordId: record.id, included: false, reason: "excluded_deleted_locally" });
      continue;
    }
    if (
      record.expiresAt !== undefined &&
      parseIsoTimestamp(record.expiresAt, "record.expiresAt") <= nowMs
    ) {
      decisions.push({ recordId: record.id, included: false, reason: "excluded_expired" });
      continue;
    }
    if (!record.scopes.some((scope) => allowedScopes.has(scope))) {
      decisions.push({ recordId: record.id, included: false, reason: "excluded_out_of_scope" });
      continue;
    }
    if (!allowedKinds.has(record.kind)) {
      decisions.push({ recordId: record.id, included: false, reason: "excluded_disallowed_kind" });
      continue;
    }
    visibleRecords.push(record);
    decisions.push({ recordId: record.id, included: true, reason: "included" });
  }

  const conflicts = detectConflicts(visibleRecords);

  return {
    projection: {
      grantId: grant.grantId,
      clientId: grant.clientId,
      evaluatedAt,
      status: "active",
      records: visibleRecords,
      conflicts,
      thirdPartyCopyNotice: grant.thirdPartyCopyNotice,
    },
    ownerAudit: {
      decisions,
      deletionContract: {
        localRemovedCount,
        futureAccessBlocked: localRemovedCount > 0,
        thirdPartyCopiesStatus: "unknown_cannot_erase",
        notice: grant.thirdPartyCopyNotice,
      },
    },
  };
}
