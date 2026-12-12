"use strict";

// Run from a trusted default-branch checkout before assigning any reviewer.
// All GitHub operations are GET requests. No audits or comments are created.
const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { familyOf, eligible, disclosed, bodyHash, missing } = require("./review-bound.cjs");
const slug = "thepianistdirector/context-harbor";
const workflow = ".github/workflows/review-bound.yml";
const files = [workflow, ".github/review-models.json", "scripts/review-bound.cjs",
  "scripts/grouped-review.cjs", ".github/workflows/review-metadata.yml", "scripts/review-preflight.cjs"];
const check = (condition, message) => { if (!condition) throw Error(message); };
const isSha = value => typeof value === "string" && /^[0-9a-f]{40}$/.test(value);

function preflight(args, get) {
  const [number, author, effort, first, firstEffort, second, secondEffort] = args;
  check(args.length === 7 && /^[1-9]\d*$/.test(number) && Number.isSafeInteger(Number(number)),
    "Supply a PR number and the actual model and effort for the author and both reviewers.");
  check(eligible(author, effort) && eligible(first, firstEffort) && eligible(second, secondEffort) &&
    new Set([author, first, second].map(s => familyOf(s))).size === 3, "Unsupported identity, effort or family.");
  const repo = get("");
  check(repo.full_name === slug && repo.permissions?.push === true && !repo.archived && !repo.disabled &&
    Number.isSafeInteger(repo.owner.id) && get("user").id === repo.owner.id,
    "The authenticated repository owner must be able to record the evidence.");
  const tip = ref => get("branches/" + encodeURIComponent(ref)).commit.sha;
  const trusted = tip(repo.default_branch);
  check(isSha(trusted), "No default policy revision.");
  for (const file of files) {
    const live = get("contents/" + file + "?ref=" + trusted);
    check(Buffer.from(live.content, "base64").equals(readFileSync(resolve(__dirname, "..", file))),
      "Local reader or policy differs from the deployed version.");
  }
  const flow = get("actions/workflows/review-bound.yml");
  check(flow.state === "active" && flow.path === workflow && Number.isInteger(flow.id), "Inactive consumer.");
  const pr = get("pulls/" + number);
  check(pr.number === Number(number) && pr.base.repo?.full_name === slug && pr.state === "open" &&
    !pr.locked && disclosed(pr.body, author, effort) &&
    Array.isArray(get("issues/" + number + "/comments")), "No usable owner receipt path or conflicting disclosure.");
  const head = pr.head.sha;
  const target = tip(pr.base.ref);
  check(isSha(head) && isSha(target), "Invalid refs.");
  const base = get("compare/" + target + "..." + head).merge_base_commit.sha;
  check(isSha(base), "No comparison base.");
  // A failure status for missing reviews still proves that the consumer ran.
  const status = get("commits/" + head + "/statuses").find(s => s.context === "review-bound");
  const prefix = "https://github.com/" + slug + "/actions/runs/";
  const id = status?.target_url?.startsWith(prefix) && status.target_url.slice(prefix.length);
  check(status?.state === "success" || (status?.state === "failure" && status.description === missing[1]),
    "The consumer reported an error or unresolved evidence.");
  check(status?.creator?.login === "github-actions[bot]" && /^[1-9]\d*$/.test(id),
    "No consumer receipt on this head.");
  const run = get("actions/runs/" + id);
  check(run.path === workflow && run.status === "completed" &&
    run.workflow_id === flow.id && run.head_sha === trusted && run.conclusion === "success" &&
    ["workflow_run", "issue_comment"].includes(run.event), "No successful trusted evaluation.");
  const fresh = get("pulls/" + number);
  check(fresh.number === pr.number && fresh.base.repo?.full_name === slug && fresh.head.sha === head &&
    fresh.base.ref === pr.base.ref && fresh.state === "open" && !fresh.locked &&
    fresh.body === pr.body && tip(pr.base.ref) === target && tip(repo.default_branch) === trusted,
    "Review inputs moved.");
  return { pr_body_sha256: bodyHash(pr.body), pr_number: pr.number, head_sha: head,
    target_sha: target, merge_base_sha: base };
}

function read(path) {
  const url = path === "user" ? "user" : "repos/" + slug + (path ? "/" + path : "");
  return JSON.parse(execFileSync("gh", ["api", "--hostname", "github.com", "--method", "GET", url],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
}

if (require.main === module) {
  try {
    console.log(JSON.stringify(preflight(process.argv.slice(2), read)));
  } catch {
    console.error("Audit blocked. Verify the deployed consumer, model support, receipt path and live refs.");
    process.exitCode = 1;
  }
}
module.exports = { preflight, files };
