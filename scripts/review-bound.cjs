"use strict";

// Both this module and the policy come from the immutable default-branch checkout.
const { createHash } = require("node:crypto");
const { grouped } = require("./grouped-review.cjs");
const bodyHash = body => createHash("sha256").update((body || "").trim()).digest("hex");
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

const ownerComment = (c, owner) => c?.user?.id === owner.id && c.user.login === owner.login &&
  c.user.type === "User" && !c.performed_via_github_app;
const marked = body => typeof body === "string" && body.trimStart().startsWith("<!-- review-bound");

// The event can still contain a receipt that is absent from listComments.
// A new head is required if a marked owner comment was removed or rewritten.
function eventReceipt(context, owner) {
  if (context.eventName !== "issue_comment") return;
  const { action, comment, changes } = context.payload;
  if (!comment?.user?.id || !["created", "deleted", "edited"].includes(action))
    throw Error("Incomplete event");
  if (!ownerComment(comment, owner)) return;
  if (!text(comment.body)) throw Error("Missing comment");
  if (action === "created") return marked(comment.body) ? comment : undefined;
  const before = changes?.body?.from;
  if (marked(comment.body) || (action === "edited" && (typeof before !== "string" || marked(before))))
    throw Error("Receipt withdrawn");
}

// Status history can veto only. A status cannot contribute evidence, identify
// a reviewer or establish a pass. Check every prior prefix, even after a new
// receipt is appended or another workflow posts a newer status on this SHA.
function checkpoints(comments) {
  const hash = createHash("sha256");
  return comments.map(c => {
    hash.update(JSON.stringify([c.id, c.created_at, c.updated_at, c.body]));
    return hash.copy().digest("hex");
  });
}

function intact(statuses, prefix, hashes) {
  if (!Array.isArray(statuses)) return false;
  return statuses.every(s => {
    if (s.context !== "review-bound" || !s.description?.startsWith(prefix)) return true;
    const match = s.description.slice(prefix.length).match(/^([1-9]\d*):([0-9a-f]{64}) /);
    return match && hashes[Number(match[1]) - 1] === match[2];
  });
}

function parseRecords(comments) {
  const records = [];
  for (const c of comments) {
    const body = c.body.trim();
    const match = body.match(/^<!-- review-bound v([12]) -->\s*\x60{3}json\s*([\s\S]*?)\x60{3}$/);
    if (!match || !Number.isSafeInteger(c.id) || c.id <= (records.at(-1)?.id ?? 0) ||
        !text(c.created_at) || c.created_at !== c.updated_at) throw Error("Invalid owner comment");
    const data = JSON.parse(match[2]);
    if (!data || !sha(data.head_sha)) throw Error("Invalid receipt");
    records.push({ id: c.id, version: match[1], data });
  }
  return records;
}

const missing = ["failure", "Missing independent approvals."];
const failure = ["failure", "Invalid or incomplete independent review evidence."];
async function decide(pr, binding, entries, mergeBase) {
  const approved = new Map();
  let author, effort, corrected = false, lastRound = 0;
  for (const { data: r } of entries) {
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
  return corrected ? ["pending", "BUILDER_FIXED. Independent approvals still required."] : missing;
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
  const owner = repository.owner;
  if (!sha(context.sha) || !Number.isSafeInteger(owner.id) || owner.login !== repo.owner)
    throw Error("Missing repository identity");
  const open = async head => (await github.paginate(pulls.list, { ...repo, state: "open", per_page: 100 }))
    .filter(p => p.head.sha === head);
  let n;
  if (context.eventName === "issue_comment" && issue?.pull_request) n = issue.number;
  else if (context.eventName === "workflow_run" && run.event === "pull_request" &&
           [".github/workflows/ci.yml", ".github/workflows/review-metadata.yml"].includes(run.path) &&
           sha(run.head_sha)) {
    // A notification can wake the reader, never select its policy or attest a verdict.
    n = (await open(run.head_sha))[0]?.number;
  }
  if (!Number.isSafeInteger(n) || n <= 0) return;
  const read = async () => (await pulls.get({ ...repo, pull_number: n })).data;
  const readComments = async () => (await github.paginate(issues.listComments,
    { ...repo, issue_number: n, per_page: 100 })).filter(c => ownerComment(c, owner) && marked(c.body));
  const pr = await read();
  const head = pr.head.sha;
  if (pr.state !== "open" || pr.merged || pr.number !== n || !sha(head) ||
      (context.eventName === "workflow_run" && head !== run.head_sha)) return;

  const prefix = "rb:" + n + ":";
  // Preserve a withdrawal even when the comment API is unavailable. For a
  // creation, require that the triggering receipt is still present verbatim.
  let result = failure, checkpoint = prefix + "withdrawn ";
  try {
    const expected = eventReceipt(context, owner);
    if (!expected) checkpoint = "";
    const comments = await readComments();
    if (expected && !comments.some(c => c.id === expected.id && c.body === expected.body))
      throw Error("Missing receipt");
    const hashes = checkpoints(comments);
    if (hashes.length) checkpoint = prefix + hashes.length + ":" + hashes.at(-1) + " ";
    const entries = parseRecords(comments);
    const target = await branch(pr.base.ref);
    if (pr.base.repo?.full_name !== repo.owner + "/" + repo.repo || !sha(target)) throw Error("Invalid target");
    const base = await mergeBase(target, head);
    if (!sha(base)) throw Error("Invalid merge base");
    const binding = { pr_number: n, head_sha: head, target_sha: target, merge_base_sha: base,
      pr_body_sha256: bodyHash(pr.body) };
    if (entries.every(e => e.version === "2" || e.data.head_sha !== head)) {
      result = await decide(pr, binding, entries, mergeBase);
    } else if (entries.every(e => e.version === "1") &&
        await grouped(entries, { github, repo, owner, pr, binding, eligible, disclosed, mergeBase })) {
      result = ["success", "Archived outage. Opus approval and supplementary Astra."];
    }
    if (result[0] === "success" || result === missing) {
      const history = await github.paginate(repos.listCommitStatusesForRef,
        { ...repo, ref: head, per_page: 100 });
      if (!intact(history, prefix, hashes)) result = failure;
    }
    if (result[0] === "success") {
      const same = await open(head);
      if (same.length !== 1 || same[0].number !== n ||
          checkpoints(await readComments()).at(-1) !== hashes.at(-1)) result = failure;
    }
    if (await branch(pr.base.ref) !== target || await branch(repository.default_branch) !== context.sha)
      result = failure;
  } catch {
    result = ["failure", "Unable to verify trusted review inputs."];
  }
  const live = await read();
  if (live.state !== "open" || live.merged || live.head.sha !== head) return;
  if (live.number !== n || live.body !== pr.body || live.base.ref !== pr.base.ref ||
      live.base.repo?.full_name !== pr.base.repo?.full_name || live.user?.id !== pr.user?.id ||
      live.head.repo?.full_name !== pr.head.repo?.full_name) result = failure;
  const [state, message] = result;
  const description = result === missing ? message : (checkpoint + message).slice(0, 140);
  await repos.createCommitStatus({ ...repo, sha: head, state, description, context: "review-bound",
    target_url: "https://github.com/" + repo.owner + "/" + repo.repo + "/actions/runs/" + context.runId });
}

module.exports = { evaluate, familyOf, eligible, disclosed, marker, bodyHash, missing };
