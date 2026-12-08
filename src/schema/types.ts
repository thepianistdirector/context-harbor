export const RECORD_KINDS = [
  "stated_preference",
  "sourced_fact",
  "uncertain_inference",
] as const;

export type RecordKind = (typeof RECORD_KINDS)[number];

export const SOURCE_TYPES = [
  "user_statement",
  "local_file",
  "conversation",
  "model_inference",
  "imported_archive",
] as const;

export type SourceType = (typeof SOURCE_TYPES)[number];

export interface Provenance {
  readonly sourceType: SourceType;
  readonly sourceRef: string;
  readonly capturedAt: string;
  readonly actor: string;
  readonly contentSha256?: string;
}

export interface CorrectionEntry {
  readonly correctionId: string;
  readonly correctedAt: string;
  readonly actor: string;
  readonly previousValue: string;
  readonly amendedValue: string;
  readonly reason: string;
  readonly preservesOriginalEvidence: true;
}

export interface ContextRecord {
  readonly id: string;
  readonly kind: RecordKind;
  readonly subject: string;
  readonly claim: string;
  readonly originalClaim: string;
  readonly scopes: readonly string[];
  readonly provenance: Provenance;
  readonly createdAt: string;
  readonly expiresAt?: string;
  readonly uncertaintyNote?: string;
  readonly corrections: readonly CorrectionEntry[];
  readonly deletedLocallyAt?: string;
}

export interface SharingGrant {
  readonly grantId: string;
  readonly clientId: string;
  readonly clientLabel: string;
  readonly allowedScopes: readonly string[];
  readonly allowedKinds: readonly RecordKind[];
  readonly createdAt: string;
  readonly expiresAt?: string;
  readonly revokedAt?: string;
  readonly revocationReason?: string;
  readonly thirdPartyCopyNotice: string;
}

export interface ProjectionDecision {
  readonly recordId: string;
  readonly included: boolean;
  readonly reason: string;
}

export interface ContextProjection {
  readonly grantId: string;
  readonly clientId: string;
  readonly evaluatedAt: string;
  readonly status: "active" | "expired" | "revoked";
  readonly records: readonly ContextRecord[];
  readonly thirdPartyCopyNotice: string;
}

export interface ValidationIssue {
  readonly path: string;
  readonly message: string;
}

export interface ValidationResult {
  readonly ok: boolean;
  readonly issues: readonly ValidationIssue[];
}
