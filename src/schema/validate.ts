import {
  RECORD_KINDS,
  SOURCE_TYPES,
  type RecordKind,
  type SourceType,
  type ValidationIssue,
  type ValidationResult,
} from "./types.js";

const RECORD_KIND_SET: ReadonlySet<string> = new Set<RecordKind>(RECORD_KINDS);
const SOURCE_TYPE_SET: ReadonlySet<string> = new Set<SourceType>(SOURCE_TYPES);
const FORBIDDEN_SCORE_FIELDS = ["truthScore", "confidenceScore", "trustScore"] as const;
const ISO_8601_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const SHA256_HEX_RE = /^[a-f0-9]{64}$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidIsoTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_8601_RE.test(value)) return false;
  return Number.isFinite(Date.parse(value));
}

function validateNonEmptyStringArray(
  value: unknown,
  path: string,
  issues: ValidationIssue[]
): string[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    issues.push({ path, message: "Must be a non-empty array of non-empty strings." });
    return null;
  }
  const result: string[] = [];
  for (let i = 0; i < value.length; i++) {
    const item = value[i];
    if (!isNonEmptyString(item)) {
      issues.push({ path: `${path}[${i}]`, message: "Must be a non-empty string." });
    } else {
      result.push(item);
    }
  }
  return result;
}

export function validateContextRecord(input: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (!isObject(input)) {
    return { ok: false, issues: [{ path: "$", message: "ContextRecord must be an object." }] };
  }

  for (const forbidden of FORBIDDEN_SCORE_FIELDS) {
    if (forbidden in input && input[forbidden] !== undefined) {
      issues.push({
        path: forbidden,
        message: "Unexplained numeric truth/confidence scores are forbidden; use explicit epistemic kinds and uncertaintyNote.",
      });
    }
  }

  if (!isNonEmptyString(input.id)) {
    issues.push({ path: "id", message: "Must be a non-empty string." });
  }
  if (typeof input.kind !== "string" || !RECORD_KIND_SET.has(input.kind)) {
    issues.push({
      path: "kind",
      message: `Must be one of: ${RECORD_KINDS.join(", ")}.`,
    });
  }
  if (!isNonEmptyString(input.subject)) {
    issues.push({ path: "subject", message: "Must be a non-empty string." });
  }
  if (!isNonEmptyString(input.claim)) {
    issues.push({ path: "claim", message: "Must be a non-empty string." });
  }
  if (!isNonEmptyString(input.originalClaim)) {
    issues.push({ path: "originalClaim", message: "Must be a non-empty string." });
  }

  validateNonEmptyStringArray(input.scopes, "scopes", issues);

  if (!isValidIsoTimestamp(input.createdAt)) {
    issues.push({ path: "createdAt", message: "Must be a valid ISO-8601 timestamp." });
  }

  if (input.expiresAt !== undefined) {
    if (!isValidIsoTimestamp(input.expiresAt)) {
      issues.push({ path: "expiresAt", message: "Must be a valid ISO-8601 timestamp when provided." });
    } else if (
      isValidIsoTimestamp(input.createdAt) &&
      Date.parse(input.expiresAt) < Date.parse(input.createdAt)
    ) {
      issues.push({ path: "expiresAt", message: "Must not precede createdAt." });
    }
  }

  if (input.deletedLocallyAt !== undefined && !isValidIsoTimestamp(input.deletedLocallyAt)) {
    issues.push({
      path: "deletedLocallyAt",
      message: "Must be a valid ISO-8601 timestamp when provided.",
    });
  }

  if (input.kind === "uncertain_inference") {
    if (!isNonEmptyString(input.uncertaintyNote)) {
      issues.push({
        path: "uncertaintyNote",
        message: "Required non-empty string for uncertain_inference records.",
      });
    }
  } else if (input.uncertaintyNote !== undefined && !isNonEmptyString(input.uncertaintyNote)) {
    issues.push({
      path: "uncertaintyNote",
      message: "Must be a non-empty string when provided.",
    });
  }

  // Provenance validation
  if (!isObject(input.provenance)) {
    issues.push({ path: "provenance", message: "Provenance object is required." });
  } else {
    const prov = input.provenance;
    if (typeof prov.sourceType !== "string" || !SOURCE_TYPE_SET.has(prov.sourceType)) {
      issues.push({
        path: "provenance.sourceType",
        message: `Must be one of: ${SOURCE_TYPES.join(", ")}.`,
      });
    }
    if (!isNonEmptyString(prov.sourceRef)) {
      issues.push({ path: "provenance.sourceRef", message: "Must be a non-empty string." });
    }
    if (!isValidIsoTimestamp(prov.capturedAt)) {
      issues.push({ path: "provenance.capturedAt", message: "Must be a valid ISO-8601 timestamp." });
    }
    if (!isNonEmptyString(prov.actor)) {
      issues.push({ path: "provenance.actor", message: "Must be a non-empty string." });
    }
    if (
      prov.contentSha256 !== undefined &&
      (typeof prov.contentSha256 !== "string" || !SHA256_HEX_RE.test(prov.contentSha256))
    ) {
      issues.push({
        path: "provenance.contentSha256",
        message: "Must be a 64-character lowercase hexadecimal SHA-256 digest when provided.",
      });
    }
  }

  // Non-destructive correction chain validation
  if (!Array.isArray(input.corrections)) {
    issues.push({ path: "corrections", message: "Must be an array." });
  } else if (input.corrections.length === 0) {
    if (
      isNonEmptyString(input.claim) &&
      isNonEmptyString(input.originalClaim) &&
      input.claim !== input.originalClaim
    ) {
      issues.push({
        path: "claim",
        message: "Claim cannot diverge from originalClaim without an appended correction entry.",
      });
    }
  } else {
    let expectedPrevious = isNonEmptyString(input.originalClaim) ? input.originalClaim : null;
    for (let i = 0; i < input.corrections.length; i++) {
      const entry = input.corrections[i];
      const basePath = `corrections[${i}]`;
      if (!isObject(entry)) {
        issues.push({ path: basePath, message: "Correction entry must be an object." });
        expectedPrevious = null;
        continue;
      }
      if (!isNonEmptyString(entry.correctionId)) {
        issues.push({ path: `${basePath}.correctionId`, message: "Must be a non-empty string." });
      }
      if (!isValidIsoTimestamp(entry.correctedAt)) {
        issues.push({
          path: `${basePath}.correctedAt`,
          message: "Must be a valid ISO-8601 timestamp.",
        });
      }
      if (!isNonEmptyString(entry.actor)) {
        issues.push({ path: `${basePath}.actor`, message: "Must be a non-empty string." });
      }
      if (!isNonEmptyString(entry.previousValue)) {
        issues.push({ path: `${basePath}.previousValue`, message: "Must be a non-empty string." });
      }
      if (!isNonEmptyString(entry.amendedValue)) {
        issues.push({ path: `${basePath}.amendedValue`, message: "Must be a non-empty string." });
      }
      if (!isNonEmptyString(entry.reason)) {
        issues.push({ path: `${basePath}.reason`, message: "Must be a non-empty string." });
      }
      if (entry.preservesOriginalEvidence !== true) {
        issues.push({
          path: `${basePath}.preservesOriginalEvidence`,
          message: "Must be true to guarantee non-destructive history.",
        });
      }
      if (
        expectedPrevious !== null &&
        isNonEmptyString(entry.previousValue) &&
        entry.previousValue !== expectedPrevious
      ) {
        issues.push({
          path: "corrections",
          message: `Correction chain broken at index ${i}: previousValue does not match prior value.`,
        });
      }
      expectedPrevious = isNonEmptyString(entry.amendedValue) ? entry.amendedValue : null;
    }
    if (
      expectedPrevious !== null &&
      isNonEmptyString(input.claim) &&
      input.claim !== expectedPrevious
    ) {
      issues.push({
        path: "corrections",
        message: "Final correction amendedValue must equal record claim.",
      });
    }
  }

  return { ok: issues.length === 0, issues };
}

export function validateSharingGrant(input: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (!isObject(input)) {
    return { ok: false, issues: [{ path: "$", message: "SharingGrant must be an object." }] };
  }

  if (!isNonEmptyString(input.grantId)) {
    issues.push({ path: "grantId", message: "Must be a non-empty string." });
  }
  if (!isNonEmptyString(input.clientId)) {
    issues.push({ path: "clientId", message: "Must be a non-empty string." });
  }
  if (!isNonEmptyString(input.clientLabel)) {
    issues.push({ path: "clientLabel", message: "Must be a non-empty string." });
  }

  validateNonEmptyStringArray(input.allowedScopes, "allowedScopes", issues);

  if (!Array.isArray(input.allowedKinds) || input.allowedKinds.length === 0) {
    issues.push({ path: "allowedKinds", message: "Must be a non-empty array of RecordKind values." });
  } else {
    for (let i = 0; i < input.allowedKinds.length; i++) {
      const k = input.allowedKinds[i];
      if (typeof k !== "string" || !RECORD_KIND_SET.has(k)) {
        issues.push({
          path: `allowedKinds[${i}]`,
          message: `Must be one of: ${RECORD_KINDS.join(", ")}.`,
        });
      }
    }
  }

  if (!isValidIsoTimestamp(input.createdAt)) {
    issues.push({ path: "createdAt", message: "Must be a valid ISO-8601 timestamp." });
  }
  if (input.expiresAt !== undefined) {
    if (!isValidIsoTimestamp(input.expiresAt)) {
      issues.push({ path: "expiresAt", message: "Must be a valid ISO-8601 timestamp when provided." });
    } else if (
      isValidIsoTimestamp(input.createdAt) &&
      Date.parse(input.expiresAt) < Date.parse(input.createdAt)
    ) {
      issues.push({ path: "expiresAt", message: "Must not precede createdAt." });
    }
  }
  if (input.revokedAt !== undefined && !isValidIsoTimestamp(input.revokedAt)) {
    issues.push({ path: "revokedAt", message: "Must be a valid ISO-8601 timestamp when provided." });
  }
  if (input.revocationReason !== undefined && !isNonEmptyString(input.revocationReason)) {
    issues.push({
      path: "revocationReason",
      message: "Must be a non-empty string when provided.",
    });
  }
  if (!isNonEmptyString(input.thirdPartyCopyNotice)) {
    issues.push({
      path: "thirdPartyCopyNotice",
      message: "Must be a non-empty notice explaining that revocation stops future access only.",
    });
  }

  return { ok: issues.length === 0, issues };
}
