import { describe, it } from "node:test";
import * as assert from "node:assert/strict";
import {
  validateContextRecord,
  validateSharingGrant,
  type ContextRecord,
  type SharingGrant,
} from "../src/index.js";

const validPreference: ContextRecord = {
  id: "rec_pref_01",
  kind: "stated_preference",
  subject: "coding.language_stack",
  claim: "Prefer strict TypeScript on Node.js 22 with minimal dependencies.",
  originalClaim: "Prefer strict TypeScript on Node.js 22 with minimal dependencies.",
  scopes: ["work:coding", "project:context-harbor"],
  provenance: {
    sourceType: "user_statement",
    sourceRef: "cli:interactive-setup",
    capturedAt: "2026-12-08T14:00:00Z",
    actor: "user:alex",
  },
  createdAt: "2026-12-08T14:00:00Z",
  corrections: [],
};

const validSourcedFact: ContextRecord = {
  id: "rec_fact_01",
  kind: "sourced_fact",
  subject: "project.context-harbor.ci_runner",
  claim: "GitHub Actions uses ubuntu-latest for public repository CI.",
  originalClaim: "GitHub Actions uses ubuntu-latest for public repository CI.",
  scopes: ["project:context-harbor"],
  provenance: {
    sourceType: "local_file",
    sourceRef: "AGENTS.md",
    capturedAt: "2026-12-08T14:10:00Z",
    actor: "importer:local-file",
    contentSha256: "a".repeat(64),
  },
  createdAt: "2026-12-08T14:10:00Z",
  expiresAt: "2027-06-01T00:00:00Z",
  corrections: [],
};

const validInference: ContextRecord = {
  id: "rec_inf_01",
  kind: "uncertain_inference",
  subject: "coding.review_cadence",
  claim: "User likely prefers PRs under 600 changed lines.",
  originalClaim: "User likely prefers PRs under 600 changed lines.",
  scopes: ["work:coding"],
  provenance: {
    sourceType: "model_inference",
    sourceRef: "session:2026-12-08-review",
    capturedAt: "2026-12-08T14:15:00Z",
    actor: "model:assistant-a",
  },
  createdAt: "2026-12-08T14:15:00Z",
  uncertaintyNote: "Inferred from three recent PR summaries; not explicitly confirmed by user.",
  corrections: [],
};

const validCorrectedRecord: ContextRecord = {
  ...validSourcedFact,
  id: "rec_fact_02",
  claim: "GitHub Actions uses ubuntu-latest with Node 22.",
  corrections: [
    {
      correctionId: "corr_01",
      correctedAt: "2026-12-08T14:30:00Z",
      actor: "user:alex",
      previousValue: "GitHub Actions uses ubuntu-latest for public repository CI.",
      amendedValue: "GitHub Actions uses ubuntu-latest with Node 22.",
      reason: "Clarified required Node version after workflow update.",
      preservesOriginalEvidence: true,
    },
  ],
};

const validGrant: SharingGrant = {
  grantId: "grant_claude_01",
  clientId: "assistant:claude-code",
  clientLabel: "Claude Code (local MCP)",
  allowedScopes: ["work:coding", "project:context-harbor"],
  allowedKinds: ["stated_preference", "sourced_fact"],
  createdAt: "2026-12-08T14:20:00Z",
  expiresAt: "2026-12-15T14:20:00Z",
  thirdPartyCopyNotice:
    "Revoking or expiring this grant blocks future access only; data already delivered to this client may remain with its provider.",
};

describe("validateContextRecord", () => {
  it("accepts valid stated_preference, sourced_fact, uncertain_inference, and corrected records", () => {
    for (const rec of [validPreference, validSourcedFact, validInference, validCorrectedRecord]) {
      const res = validateContextRecord(rec);
      assert.equal(res.ok, true, `Expected ${rec.id} to be valid, got: ${JSON.stringify(res.issues)}`);
      assert.equal(res.issues.length, 0);
    }
  });

  it("rejects unexplained truthScore or confidenceScore fields", () => {
    const withTruthScore = { ...validSourcedFact, truthScore: 0.92 };
    const res = validateContextRecord(withTruthScore);
    assert.equal(res.ok, false);
    assert.ok(res.issues.some((i) => i.path === "truthScore"));
  });

  it("requires uncertaintyNote for uncertain_inference records", () => {
    const missingNote = { ...validInference, uncertaintyNote: undefined };
    const res = validateContextRecord(missingNote);
    assert.equal(res.ok, false);
    assert.ok(res.issues.some((i) => i.path === "uncertaintyNote"));
  });

  it("requires provenance with valid sourceRef, actor, and ISO-8601 timestamp", () => {
    const badProv = {
      ...validSourcedFact,
      provenance: {
        sourceType: "local_file",
        sourceRef: "",
        capturedAt: "not-a-date",
        actor: "",
      },
    };
    const res = validateContextRecord(badProv);
    assert.equal(res.ok, false);
    assert.ok(res.issues.some((i) => i.path === "provenance.sourceRef"));
    assert.ok(res.issues.some((i) => i.path === "provenance.capturedAt"));
    assert.ok(res.issues.some((i) => i.path === "provenance.actor"));
  });

  it("rejects silent overwrites where claim diverges from originalClaim without correction history", () => {
    const overwritten = {
      ...validSourcedFact,
      claim: "Silently changed claim",
      corrections: [],
    };
    const res = validateContextRecord(overwritten);
    assert.equal(res.ok, false);
    assert.ok(res.issues.some((i) => i.path === "claim"));
  });

  it("rejects broken correction chains where chain does not link originalClaim to claim", () => {
    const brokenChain = {
      ...validCorrectedRecord,
      claim: "Different final claim",
    };
    const res = validateContextRecord(brokenChain);
    assert.equal(res.ok, false);
    assert.ok(res.issues.some((i) => i.path === "corrections"));
  });

  it("rejects invalid contentSha256 format when provided", () => {
    const badHash = {
      ...validSourcedFact,
      provenance: { ...validSourcedFact.provenance, contentSha256: "not-hex" },
    };
    const res = validateContextRecord(badHash);
    assert.equal(res.ok, false);
    assert.ok(res.issues.some((i) => i.path === "provenance.contentSha256"));
  });
});

describe("validateSharingGrant", () => {
  it("accepts a valid sharing grant", () => {
    const res = validateSharingGrant(validGrant);
    assert.equal(res.ok, true, JSON.stringify(res.issues));
  });

  it("rejects grants missing allowedScopes, allowedKinds, or thirdPartyCopyNotice", () => {
    const badGrant = {
      ...validGrant,
      allowedScopes: [],
      allowedKinds: [],
      thirdPartyCopyNotice: "",
    };
    const res = validateSharingGrant(badGrant);
    assert.equal(res.ok, false);
    assert.ok(res.issues.some((i) => i.path === "allowedScopes"));
    assert.ok(res.issues.some((i) => i.path === "allowedKinds"));
    assert.ok(res.issues.some((i) => i.path === "thirdPartyCopyNotice"));
  });

  it("rejects grants where expiresAt precedes createdAt", () => {
    const expiredBeforeCreate = {
      ...validGrant,
      createdAt: "2026-12-08T15:00:00Z",
      expiresAt: "2026-12-08T14:00:00Z",
    };
    const res = validateSharingGrant(expiredBeforeCreate);
    assert.equal(res.ok, false);
    assert.ok(res.issues.some((i) => i.path === "expiresAt"));
  });
});
