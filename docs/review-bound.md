# Review evidence and audit preflight

The default branch evaluates evidence when PR CI finishes, a permissionless edit notification completes or a PR comment changes. The job checks out only the default-branch event SHA. It reads GitHub metadata, the trusted model map and owner comments. It never runs a PR checkout or downloads an artifact. Ordinary CI remains a separate requirement.

## Before assigning a reviewer

From an up-to-date, trusted default-branch checkout, the repository owner runs the following with an existing authenticated GitHub CLI. Replace each argument with the exact PR number and actual model and effort for that role.

```sh
node scripts/review-preflight.cjs PR AUTHOR EFFORT REVIEWER_A EFFORT_A REVIEWER_B EFFORT_B
```

Stop if it exits nonzero. It makes GET requests only. It checks the deployed workflow and reader files, a successful evaluation run linked from the head's status, the comment path, attribution and three distinct eligible families. A successful workflow run can report a failing `review-bound` status for missing approvals. Other failures stop preflight. A successful preflight grants no approval. Retain the returned PR number, head, target tip and comparison base with the evidence. Repeat after any change.

The active default policy must recognize each exact identity. The proposed reader accepts `gpt-6.3-astra` at `high` or `xhigh`, and `claude-opus-5-5`, `gemini-4-neon` or `gemini-4-neon-high` at `high`. Older declarations stay historical. Never infer a version from a family name. A model listed for a quest still needs to meet that quest's own contract.

## Recording evidence

The owner verifies the underlying evidence privately. Each authenticated owner comment starts with `<!-- review-bound v2 -->` and contains one fenced JSON object. Use only non-sensitive findings and evidence digests. A description or grouped history table cannot supply a receipt. Never edit or delete a receipt. Append a new decision to resolve an objection. The reader requires increasing comment IDs and matching creation and update times. Only the narrowly scoped archive below uses v1.

Every record includes the preflight fields `pr_number`, `head_sha`, `target_sha`, `merge_base_sha` and `pr_body_sha256` (lowercase SHA-256 over the trimmed UTF-8 description), plus `author_model`, `author_effort`, integer `round` from 1 to 3, and `kind`. Use complete commit SHAs. The public author disclosure can block a discrepancy. Only the authenticated owner record can attest the identity.

- **REVIEW** includes `reviewer_model`, `reviewer_effort`, `verdict` and a `findings` array of short strings. Use the actual APPROVE, CHANGES or NEEDS_EVIDENCE verdict. Adverse records require findings. Two distinct families outside the author's family must approve the same head and base. Later adverse records block earlier approval.
- **BUILDER_FIXED** records a correction after round 3. Include a nonempty `correction`, plus `before` and `after` objects with the same `command`, the respective `head_sha`, FAIL or PASS `result` and different `evidence_sha256` log digests. The failed check must refer to the third reviewed head and the passing check to the corrected head.
- Include three ordered `rounds` in a builder record. Each carries its `round`, `head_sha`, `target_sha`, `merge_base_sha`, `evidence_id` (16–64 lowercase hex characters) and two actual `reviews`. Each review has the four fields of a REVIEW. A supplementary inspection may use CLEAR or FINDINGS. It cannot approve. At least one technical verdict per round must be independent. The reader checks Git ancestry, merge bases and record structure. The owner must verify that the actual logs and findings match the digests.

A complete correction clears earlier approval counts and remains pending until two independent current-head approvals are present. Do not invent missing evidence or initiate a fourth round. A policy change still needs the active base gates and independent review. Inspect the owner records and CI directly before integration, as described in [the known status limitation](../BLOCKERS.md).

### Detecting withdrawn evidence

The reader checks the owner comment event and records a count and SHA-256 digest of the ordered evidence in the existing `review-bound` status description. It checks earlier digests for this PR and head against the corresponding prefixes of the live comments. A new decision can extend that history. Deleting a receipt, editing away its marker or replacing it invalidates the history. A withdrawal event blocks that head even if the comment list was unavailable. Preserve the evidence and use a new head if the history is broken.

These checks can only block a pass. A status cannot supply a vote. Missing access to status history blocks verification. The reader cannot reconstruct a comment that disappeared before it observed either the record or its event. Keep the independent owner check before integration.

## Archived Neon outage

This draft implements the [Build Commons evidence format](https://github.com/thepianistdirector/build-commons/blob/83ac4e327a241276479d77bacda5b25272d54f85/.github/review-bound.md) with Context Harbor's own [registry](../.github/review-models.json). The only candidates are the unchanged round-three revisions of #21, #22, #24, #26 and #27. The policy draft #33 is excluded. The registry contains receipt hashes. It supplies no verdict by itself. Never relabel a generic author disclosure or infer a quota outage from a missing reviewer.

The owner must first verify the actual authorship, private provider reports, PR row and contemporaneous quota observation. Keep reports, identities and session links private. A qualifying PR belongs to the repository owner, originates here and has an unambiguous open head. Preserve the original records. Use distinct unedited owner comments in chronological order, each beginning with `<!-- review-bound v1 -->` followed by one fenced JSON object.

1. Each record binds `head_sha`, `base_sha` (the actual merge base), `pr_body_sha256`, `author_model` (`gpt-6.3-astra`), `author_effort`, `round` and the full per-PR `evidence_sha256`. The author declaration must match. The live target branch tip can differ from the cached PR base.
2. The first two comments use `reviewer_model`, `effort`, `verdict`, `review_id` (the full corresponding provider digest in `sources`) and empty `findings`. Opus 5.5 APPROVE comes first. Astra 6.3 CLEAR is supplementary and supplies no independent vote. The same effort rules apply as above.
3. The final comment uses `kind` of `grouped_review`, `verdict` of `RECORDED`, `mode` of `neon-quota-outage`, `repo`, `pull_number`, `target_sha`, `quota_evidence_sha256` and the two numeric comment IDs in `technical` and `supplementary`. Omit `reviewer_model`. An extra objection, edited record, changed body, different target or unpinned candidate blocks the grouped result.

### Corrected revisions

No corrected child is registered here. The format requires a separately pinned candidate. The last record would use `builder_correction` and `BUILDER_FIXED` with three chronological `rounds`, each containing `round`, `head_sha`, `base_sha`, `technical` and `supplementary`. Reference all six original owner comments, preserving each pair's body digest, provider hashes, findings and actual verdicts. All six review comments must carry the full pinned per-PR `evidence_sha256`. The final Opus review must be APPROVE with no findings. The final Astra review must be FINDINGS with at least one finding. CLEAR in round three cannot authorize a corrected child for earlier findings.

Supply one entry in `fixes` per distinct finding with `id`, `finding`, `correction`, `test`, `before` and `after`. The owner must verify the command and different observed outcomes. The reader checks ancestry, the sole `reviewed_parent`, nonempty `checks` and the GitHub Actions CI workflow run ID in `check_run_id` for the corrected head and PR. It never executes evidence.

A grouped status cannot supply a missing independent approval. Before integration, verify the owner records, independent reviews, actual target, integration CI, Gauntlet and branch protections separately. Rerun the read-only checks after any change. A target branch move alone may leave a stale status visible until the next event.
