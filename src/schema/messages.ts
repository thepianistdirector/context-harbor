import type { ValidationIssue } from "./types.js";

export type RecordIssue = ValidationIssue & { recordId?: string; recordNumber?: number };

// Only the validator's fixed diagnostics belong here, never the input object or its values.
export function describeIssues(issues: readonly RecordIssue[]): string[] {
  return issues.map(({ recordId, recordNumber, path, message }, i) =>
    `${recordId ?? `record ${recordNumber ?? i + 1}`}: ${path} ${message}`);
}
