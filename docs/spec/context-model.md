# Records, sources and grants

The [types](../../src/schema/types.ts) and [validators](../../src/schema/validate.ts) describe local data. The walkthrough below specifies intended policy. It does not demonstrate live access control.

## 1. Epistemic Kinds (Never Collapsed Into a Truth Score)

Every `ContextRecord` belongs to exactly one epistemic kind:

| Kind | Meaning | Extra Contract |
|---|---|---|
| `stated_preference` | Explicit preference declared by the user (e.g. coding style, tool choice, communication language). | Requires `provenance` and non-empty `scopes`. |
| `sourced_fact` | Verifiable fact grounded in a concrete source (e.g. an imported `AGENTS.md`, ADR, config file, or recorded decision). | Links to `sourceRef`, `capturedAt`, and optional `contentSha256`. |
| `uncertain_inference` | Hypothesis inferred by a model or heuristic that the user has not explicitly confirmed. | **Requires a non-empty `uncertaintyNote`.** |

Unexplained numeric fields (`truthScore`, `confidenceScore`, `trustScore`) are rejected by `validateContextRecord`.

## 2. Provenance & Non-Destructive Corrections

- **Provenance** is mandatory on every record: `sourceType`, `sourceRef`, `capturedAt` (ISO-8601), `actor`, and optional 64-hex `contentSha256`.
- **Non-destructive amendments:** `originalClaim` stores the immutable original evidence. When a user amends a record, a `CorrectionEntry` (`previousValue` -> `amendedValue`, `actor`, `correctedAt`, `reason`, `preservesOriginalEvidence: true`) is appended to `corrections`, and `claim` moves to the latest `amendedValue`. A record whose `claim` diverges from `originalClaim` without a valid linked correction chain fails validation.
- **Local tombstones vs. third-party copies:** `deletedLocallyAt` marks local removal so future projections exclude the record, while every `SharingGrant` carries an explicit `thirdPartyCopyNotice` stating that revocation or deletion stops *future* access only and cannot erase data already delivered to another provider.

---

## 3. Two-Assistant Projection Walkthrough

Suppose Alex keeps five synthetic records in a local archive (evaluated at `2026-12-08T15:00:00Z`):

| Record ID | Kind | Scope(s) | Claim / State |
|---|---|---|---|
| `rec_pref_01` | `stated_preference` | `work:coding`, `project:context-harbor` | "Prefer strict TypeScript on Node.js 22 with minimal dependencies." |
| `rec_fact_02` | `sourced_fact` | `project:context-harbor` | Amended to "GitHub Actions uses ubuntu-latest with Node 22." (original evidence preserved in `originalClaim` + `corrections[0]`) |
| `rec_inf_01` | `uncertain_inference` | `work:coding` | "User likely prefers PRs under 600 changed lines." (`uncertaintyNote`: inferred from 3 PRs, unconfirmed) |
| `rec_fact_exp` | `sourced_fact` | `project:context-harbor` | "Release freeze ends 2026-12-01." (`expiresAt: 2026-12-01T23:59:59Z` — expired) |
| `rec_priv_01` | `stated_preference` | `personal:health` | "Schedule workouts before 08:00." (private personal scope) |

Alex creates two scoped grants:

- **Grant A (`grant_claude_01` → `assistant:claude-code`):**
  - `allowedScopes`: `["work:coding", "project:context-harbor"]`
  - `allowedKinds`: `["stated_preference", "sourced_fact"]` (withholds unconfirmed inferences)
  - Active until `2026-12-15T14:20:00Z`
- **Grant B (`grant_codex_01` → `assistant:codex`):**
  - `allowedScopes`: `["work:coding"]`
  - `allowedKinds`: `["stated_preference", "sourced_fact", "uncertain_inference"]`
  - Active until `2026-12-15T14:20:00Z`

### Expected results

This example treats scopes as alternative labels. A matching label makes the record eligible. Restrict outgoing labels to the permitted intersection and check every nested field before delivery. Group disagreements only after filtering. Owner decisions, including the exclusions below, stay local.

| Record ID | Assistant A (`claude-code`) | Why (A) | Assistant B (`codex`) | Why (B) |
|---|---|---|---|---|
| `rec_pref_01` | **Included** | Matches `work:coding` and `stated_preference`. | **Included** | Matches `work:coding` and `stated_preference`. |
| `rec_fact_02` | **Included** (with correction history) | Matches `project:context-harbor` and `sourced_fact`; carries amended `claim` plus original evidence. | **Excluded** (hidden) | `project:context-harbor` is outside Grant B's `allowedScopes`; never enumerated. |
| `rec_inf_01` | **Excluded** (hidden) | `uncertain_inference` is excluded by Grant A's `allowedKinds`. | **Included** (with `uncertaintyNote`) | Matches `work:coding` and `uncertain_inference`; client sees explicit uncertainty note. |
| `rec_fact_exp` | **Excluded** (hidden) | `expiresAt` is in the past relative to `2026-12-08T15:00:00Z`. | **Excluded** (hidden) | Outside scope and expired. |
| `rec_priv_01` | **Excluded** (hidden) | `personal:health` is outside Grant A; zero count or ID leaked. | **Excluded** (hidden) | `personal:health` is outside Grant B; zero count or ID leaked. |

If Alex later revokes `grant_claude_01`, the local owner preview returns `status: "revoked"` with `records: []` and the `thirdPartyCopyNotice` reminding Alex that prior transcripts delivered to that provider are outside Context Harbor's control.

A remote client should receive the same refusal as an unknown client. Keep detailed reasons in the owner view. A tombstone alone does not scrub stored content.
