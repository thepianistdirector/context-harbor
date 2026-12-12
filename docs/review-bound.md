# Review evidence and audit preflight

The default branch evaluates evidence when the CI workflow finishes for a pull request or a PR comment changes. The job checks out only the default-branch event SHA. It reads GitHub metadata, the trusted model map and owner comments. It never runs a PR checkout or downloads an artifact. Ordinary CI remains a separate requirement.

## Before assigning a reviewer

From an up-to-date, trusted default-branch checkout, the repository owner runs the following with an existing authenticated GitHub CLI. Replace each argument with the exact PR number and actual model and effort for that role.

```sh
node scripts/review-preflight.cjs PR AUTHOR EFFORT REVIEWER_A EFFORT_A REVIEWER_B EFFORT_B
```

Stop if it exits nonzero. It makes GET requests only. It checks the deployed workflow and reader files, a successful evaluation run linked from the head's status, the comment path, attribution and three distinct eligible families. A failed review status can demonstrate a functioning reader when approvals are missing. A successful preflight grants no approval. Retain the returned PR number, head, target tip and comparison base with the evidence. Repeat after any change.

The active default policy must recognize each exact identity. The proposed reader accepts `gpt-6.3-astra` at `high` or `xhigh`, and `claude-opus-5-5`, `gemini-4-neon` or `gemini-4-neon-high` at `high`. Older declarations stay historical. Never infer a version from a family name. A model listed for a quest still needs to meet that quest's own contract.

## Recording evidence

The owner verifies the underlying evidence privately. Each authenticated owner comment starts with `<!-- review-bound v2 -->` and contains one fenced JSON object. Use only non-sensitive findings and evidence digests. A description or grouped history table cannot supply a receipt. Earlier v1 comments remain historical because they lack the complete binding.

Every record includes the preflight fields `pr_number`, `head_sha`, `target_sha` and `merge_base_sha`, plus `author_model`, `author_effort`, integer `round` from 1 to 3, and `kind`. Use complete commit SHAs. The public author disclosure can block a discrepancy. Only the authenticated owner record can attest the identity.

- **REVIEW** includes `reviewer_model`, `reviewer_effort`, `verdict` and a `findings` array of short strings. Use the actual APPROVE, CHANGES or NEEDS_EVIDENCE verdict. Adverse records require findings. Two distinct families outside the author's family must approve the same head and base. Later adverse records block earlier approval.
- **BUILDER_FIXED** records a correction after round 3. Include a nonempty `correction`, plus `before` and `after` objects with the same `command`, the respective `head_sha`, FAIL or PASS `result` and different `evidence_sha256` log digests. The failed check must refer to the third reviewed head and the passing check to the corrected head.
- Include three ordered `rounds` in a builder record. Each carries its `round`, `head_sha`, `target_sha`, `merge_base_sha`, `evidence_id` (16–64 lowercase hex characters) and two actual `reviews`. Each review has the four fields of a REVIEW. A supplementary inspection may use CLEAR or FINDINGS. It cannot approve. At least one technical verdict per round must be independent. The reader checks Git ancestry, merge bases and record structure. The owner must verify that the actual logs and findings match the digests.

A complete correction clears earlier approval counts and remains pending until two independent current-head approvals are present. Do not invent missing evidence or initiate a fourth round. A policy change still needs the active base gates and independent review. Inspect the owner records and CI directly before integration, as described in [the known status limitation](../BLOCKERS.md).
