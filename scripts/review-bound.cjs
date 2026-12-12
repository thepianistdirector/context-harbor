"use strict";

// Both this module and the policy come from the immutable default-branch checkout.
const { models } = require("../.github/review-models.json");
const families = new Map([
  ["gpt-6.3-astra", "openai"], ["claude-opus-5-5", "anthropic"],
  ["gemini-4-neon", "google"], ["gemini-4-neon-high", "google"],
]);
const familyOf = (slug, policy = models) =>
  families.has(slug) && Object.hasOwn(policy, slug) && policy[slug] === families.get(slug)
    ? families.get(slug) : undefined;
const eligible = (slug, effort) => familyOf(slug) &&
  (effort === "high" || (slug === "gpt-6.3-astra" && effort === "xhigh"));
const sha = s => typeof s === "string" && /^[0-9a-f]{40}$/.test(s);
const text = s => typeof s === "string" && s.trim().length > 0;
const round = n => Number.isInteger(n) && n >= 1 && n <= 3;
const adverse = v => ["CHANGES", "NEEDS_EVIDENCE", "FINDINGS"].includes(v);
const validFindings = r => Array.isArray(r.findings) && r.findings.every(text) &&
  (!adverse(r.verdict) || r.findings.length > 0);
const marker = "<!-- review-bound v2 -->";

// The body may veto a mismatched attribution. It can never supply an identity.
function disclosed(body, author, effort) {
  const lines = (body || "").split(/\r?\n/);
  const names = lines.filter(s => /^\s*Built-by\s*:/i.test(s));
  const levels = lines.filter(s => /^\s*Built-by-effort\s*:/i.test(s));
  return names.length === 1 && names[0].match(/^Built-by:[ \t]*([\w.-]+)[ \t]*$/)?.[1] === author &&
    (levels.length === 0 ? familyOf(author) !== "openai" :
      levels.length === 1 && levels[0].match(/^Built-by-effort:[ \t]*(high|xhigh)[ \t]*$/)?.[1] === effort);
}

async function terminal(r, mergeBase) {
  const { rounds, before, after } = r;
  if (r.round !== 3 || !text(r.correction) || !Array.isArray(rounds) || rounds.length !== 3) return false;
  const log = t => t && text(t.command) && typeof t.evidence_sha256 === "string" &&
    /^[0-9a-f]{64}$/.test(t.evidence_sha256);
  if (!log(before) || !log(after) || before.command !== after.command ||
      before.result !== "FAIL" || after.result !== "PASS" || before.head_sha !== rounds[2]?.head_sha ||
      after.head_sha !== r.head_sha || before.head_sha === after.head_sha ||
      before.evidence_sha256 === after.evidence_sha256) return false;

  let finding = false;
  for (const [i, item] of rounds.entries()) {
    if (item?.round !== i + 1 || ![item.head_sha, item.target_sha, item.merge_base_sha].every(sha) ||
        !Array.isArray(item.reviews) || item.reviews.length !== 2 ||
        typeof item.evidence_id !== "string" || !/^[0-9a-f]{16,64}$/.test(item.evidence_id)) return false;
    const seen = new Set();
    let independent = false;
    for (const v of item.reviews) {
      if (!v || !eligible(v.reviewer_model, v.reviewer_effort) || !validFindings(v)) return false;
      const family = familyOf(v.reviewer_model);
      if (seen.has(family)) return false;
      seen.add(family);
      if (["APPROVE", "CHANGES", "NEEDS_EVIDENCE"].includes(v.verdict)) {
        if (family === familyOf(r.author_model)) return false;
        independent = true;
      } else if (!["CLEAR", "FINDINGS"].includes(v.verdict)) return false;
      finding ||= v.findings.length > 0;
    }
    const next = rounds[i + 1]?.head_sha ?? r.head_sha;
    if (!independent || !sha(next) || await mergeBase(item.target_sha, item.head_sha) !== item.merge_base_sha ||
        (next !== item.head_sha && await mergeBase(item.head_sha, next) !== item.head_sha)) return false;
  }
  return finding;
}

const failure = ["failure", "Missing, invalid or incomplete independent review evidence."];
async function decide(pr, binding, entries, mergeBase) {
  const approved = new Map();
  let author, effort, corrected = false, lastRound = 0;
  for (const body of entries) {
    const match = body.slice(marker.length).trim().match(/^\x60{3}json\s*([\s\S]*?)\x60{3}$/);
    if (!match) return failure;
    let r;
    try { r = JSON.parse(match[1]); } catch { return failure; }
    if (!r || !sha(r.head_sha)) return failure;
    if (r.head_sha !== binding.head_sha) continue;
    if (!round(r.round) || r.round < lastRound ||
        !Object.entries(binding).every(([k, v]) => r[k] === v) ||
        !eligible(r.author_model, r.author_effort) || !disclosed(pr.body, r.author_model, r.author_effort) ||
        (author && (author !== r.author_model || effort !== r.author_effort))) return failure;
    author = r.author_model;
    effort = r.author_effort;
    lastRound = r.round;
    if (r.kind === "BUILDER_FIXED") {
      if (corrected || !(await terminal(r, mergeBase))) return failure;
      corrected = true;
      approved.clear();
      continue;
    }
    const family = familyOf(r.reviewer_model);
    if (r.kind !== "REVIEW" || !eligible(r.reviewer_model, r.reviewer_effort) ||
        family === familyOf(author) || !validFindings(r) ||
        !["APPROVE", "CHANGES", "NEEDS_EVIDENCE"].includes(r.verdict)) return failure;
    approved.set(family, r.verdict);
  }
  if ([...approved.values()].some(v => v !== "APPROVE")) return failure;
  if (approved.size === 2) return ["success", "Two independent families approved this head and merge base."];
  return corrected ? ["pending", "BUILDER_FIXED recorded. Independent current-head approvals still required."] : failure;
}

async function evaluate({ github, context }) {
  const repo = context.repo;
  const { repository, issue, workflow_run: run } = context.payload;
  const { pulls, repos, issues } = github.rest;
  const branch = async name => (await repos.getBranch({ ...repo, branch: name })).data.commit.sha;
  if (await branch(repository.default_branch) !== context.sha) throw Error("Default policy changed");
  const mergeBase = async (a, b) => (await repos.compareCommitsWithBasehead({
    ...repo, basehead: a + "..." + b, per_page: 1,
  })).data.merge_base_commit.sha;
  let numbers;
  if (context.eventName === "issue_comment" && issue?.pull_request) numbers = [issue.number];
  else if (context.eventName === "workflow_run" && run.event === "pull_request" &&
           run.path === ".github/workflows/ci.yml" && sha(run.head_sha)) {
    // A fork's workflow_run can omit pull_requests. Resolve by current head.
    numbers = run.pull_requests?.length ? run.pull_requests.map(p => p.number) :
      (await github.paginate(pulls.list, { ...repo, state: "open", per_page: 100 }))
        .filter(p => p.head.sha === run.head_sha).map(p => p.number);
  } else return;
  for (const n of numbers) {
    const read = async () => (await pulls.get({ ...repo, pull_number: n })).data;
    const pr = await read();
    if (pr.state !== "open" || (run && pr.head.sha !== run.head_sha)) continue;
    const head = pr.head.sha;
    const target = await branch(pr.base.ref);
    const base = await mergeBase(target, head);
    if (![head, target, base].every(sha)) throw Error("Cannot verify live refs");
    const comments = await github.paginate(issues.listComments, { ...repo, issue_number: n, per_page: 100 });
    const entries = comments.filter(c => c.user?.type === "User" && c.user.id === repository.owner.id &&
      c.user.login === repo.owner && !c.performed_via_github_app).map(c => (c.body || "").trim())
      .filter(b => b.startsWith(marker));
    const binding = { pr_number: n, head_sha: head, target_sha: target, merge_base_sha: base };
    const [state, description] = await decide(pr, binding, entries, mergeBase);
    const live = await read();
    if (live.state !== "open" || live.head.sha !== head || live.body !== pr.body ||
        live.base.ref !== pr.base.ref || await branch(live.base.ref) !== target ||
        await branch(repository.default_branch) !== context.sha) continue;
    await repos.createCommitStatus({ ...repo, sha: head, state, description, context: "review-bound",
      target_url: "https://github.com/" + repo.owner + "/" + repo.repo + "/actions/runs/" + context.runId });
  }
}

module.exports = { evaluate, familyOf, eligible, disclosed, marker };
