"use strict";

// A historical receipt is scoped to this repository. Neither PR contents nor
// workflow inputs can nominate candidates or supply the registry.
const { groupedReviews: archive } = require("../.github/review-models.json");
const project = "thepianistdirector/context-harbor";
const opus = "claude-opus-5-5", astra = "gpt-6.3-astra";
const digest = s => typeof s === "string" && /^[0-9a-f]{64}$/.test(s);
const sha = s => typeof s === "string" && /^[0-9a-f]{40}$/.test(s);
const text = s => typeof s === "string" && s.trim().length > 0;

function completeFixes(fixes, findings) {
  if (!Array.isArray(fixes) || !fixes.length) return false;
  for (const fix of fixes) {
    if (!findings.delete(fix?.id) ||
        ![fix.finding, fix.correction, fix.test, fix.before, fix.after].every(text) ||
        fix.before.trim() === fix.after.trim()) return false;
  }
  return findings.size === 0;
}

async function checkedChild({ github, repo }, r) {
  if (!text(r.checks) || !Number.isSafeInteger(r.check_run_id) || r.check_run_id <= 0) return false;
  const { data: commit } = await github.rest.repos.getCommit({ ...repo, ref: r.head_sha });
  if (commit.sha !== r.head_sha || commit.parents.length !== 1 ||
      commit.parents[0].sha !== r.reviewed_parent) return false;
  const { data: run } = await github.rest.actions.getWorkflowRun({ ...repo, run_id: r.check_run_id });
  return run.id === r.check_run_id && run.event === "pull_request" &&
    run.path === ".github/workflows/ci.yml" && run.head_repository?.full_name === project &&
    run.head_sha === r.head_sha && run.status === "completed" && run.conclusion === "success" &&
    run.pull_requests.some(p => p.number === r.pull_number);
}

async function grouped(records, scope) {
  const { pr, repo, owner, binding, eligible, disclosed, mergeBase } = scope;
  const { pr_number: number, head_sha: head, target_sha: target, merge_base_sha: base } = binding;
  const pin = archive?.pulls?.[number];
  const r = records.at(-1).data;
  if (archive?.repository !== project || repo.owner + "/" + repo.repo !== project ||
      pr.head.repo?.full_name !== project || pr.user?.id !== owner.id || pr.user.login !== owner.login ||
      pr.user.type !== "User" || number === 33 || !pin || pin.candidate !== head ||
      pin.base !== base || r.repo !== project || r.pull_number !== number || r.mode !== "neon-quota-outage" ||
      r.round !== 3 || pin.round !== r.round || r.reviewer_model !== undefined ||
      r.head_sha !== head || r.target_sha !== target || r.base_sha !== base ||
      r.pr_body_sha256 !== binding.pr_body_sha256 || r.author_model !== astra ||
      !eligible(astra, r.author_effort) || !disclosed(pr.body, astra, r.author_effort) ||
      !digest(r.evidence_sha256) || pin.digest !== r.evidence_sha256 ||
      !digest(r.quota_evidence_sha256) || archive.quotaEvidence !== r.quota_evidence_sha256 ||
      r.evidence_sha256 === r.quota_evidence_sha256) return false;

  const corrected = r.kind === "builder_correction" && r.verdict === "BUILDER_FIXED";
  if (!corrected && (r.kind !== "grouped_review" || r.verdict !== "RECORDED")) return false;
  const steps = corrected ? r.rounds : [r];
  if (!Array.isArray(steps) || steps.length !== (corrected ? 3 : 1) ||
      steps.at(-1)?.head_sha !== pin.reviewed || steps.at(-1)?.base_sha !== pin.base ||
      records.length !== steps.length * 2 + 1) return false;

  // Consume the complete ordered transcript. No skipped objection, duplicate
  // reference, synthetic summary or extra attestation can replace either row.
  const sources = new Set(), findings = new Set();
  let prior;
  for (const [index, step] of steps.entries()) {
    if (step?.round !== (corrected ? index + 1 : 3) || !sha(step.head_sha) || !sha(step.base_sha)) return false;
    const tech = records[2 * index], extra = records[2 * index + 1];
    if (tech.id !== step.technical || extra.id !== step.supplementary ||
        tech.data.pr_body_sha256 !== extra.data.pr_body_sha256 ||
        !["APPROVE", "CHANGES", "NEEDS_EVIDENCE"].includes(tech.data.verdict) ||
        !["CLEAR", "FINDINGS", "UNVERIFIED"].includes(extra.data.verdict)) return false;
    for (const [row, model, key] of [[tech.data, opus, "opus"], [extra.data, astra, "astra"]]) {
      if (row.reviewer_model !== model || !eligible(model, row.effort) ||
          !digest(row.review_id) || row.review_id !== archive.sources?.[step.round]?.[key] ||
          sources.has(row.review_id) || row.author_model !== astra || row.author_effort !== r.author_effort ||
          row.round !== step.round || row.head_sha !== step.head_sha || row.base_sha !== step.base_sha ||
          row.evidence_sha256 !== pin.digest ||
          !digest(row.pr_body_sha256) || !Array.isArray(row.findings) || !row.findings.every(text) ||
          (["CHANGES", "NEEDS_EVIDENCE", "FINDINGS"].includes(row.verdict) && !row.findings.length)) return false;
      if (!corrected && (row.pr_body_sha256 !== r.pr_body_sha256 ||
          row.findings.length || row.verdict !== (model === opus ? "APPROVE" : "CLEAR"))) return false;
      sources.add(row.review_id);
      for (const id of row.findings) findings.add(id);
    }
    if (step.round === 3 && (tech.data.verdict !== pin.opus || pin.opus !== "APPROVE" ||
        tech.data.findings.length || extra.data.verdict !== pin.astra ||
        pin.astra !== (corrected ? "FINDINGS" : "CLEAR"))) return false;
    if (corrected && (await mergeBase(target, step.head_sha) !== step.base_sha ||
        (prior && prior !== step.head_sha && await mergeBase(prior, step.head_sha) !== prior))) return false;
    prior = step.head_sha;
  }
  if (!corrected) return true;
  return prior !== head && r.reviewed_parent === prior && completeFixes(r.fixes, findings) &&
    await mergeBase(prior, head) === prior && await checkedChild(scope, r);
}

module.exports = { grouped };
