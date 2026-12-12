import * as assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";

const trusted = createRequire(resolve("package.json"));
const { evaluate } = trusted("./scripts/review-bound.cjs");
const { groupedReviews: archive } = trusted("./.github/review-models.json");
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const project = "thepianistdirector/context-harbor";
const owner = { id: 5, type: "User", login: "thepianistdirector" };
const astra = "gpt-6.3-astra", opus = "claude-opus-5-5";
const body = "Built-by: " + astra + "\nBuilt-by-effort: high";
const target = "a".repeat(40), trustedSha = "b".repeat(40);
const repo = { full_name: project };
const created = "2026-01-01T00:00:00Z";
const fence = "\x60\x60\x60";
type Row = Record<string, unknown>;
type Status = { description: string; state: string; context: string };
function fixture(number = 21, corrected = false, prior: Status[] = []) {
  const pin = archive.pulls[number];
  const head = corrected ? "c".repeat(40) : pin.candidate;
  const pr = { number, body, state: "open", user: { ...owner }, head: { sha: head, repo: { ...repo } },
    base: { ref: "stack", repo, sha: pin.base } };
  const common = { author_model: astra, author_effort: "high", pr_body_sha256: hash(body),
    evidence_sha256: pin.digest, base_sha: pin.base };
  const rows: Row[] = [];
  const rounds = (corrected ? [1, 2, 3] : [3]).map(round => {
    const step = { round, head_sha: round === 3 ? pin.reviewed : String(round).repeat(40), base_sha: pin.base,
      technical: rows.length + 1, supplementary: rows.length + 2 };
    const shared = { ...common, round, head_sha: step.head_sha, effort: "high" };
    rows.push({ ...shared, reviewer_model: opus, review_id: archive.sources[round].opus,
      verdict: round === 1 ? "CHANGES" : "APPROVE", findings: round === 1 ? ["F1"] : [] },
    { ...shared, reviewer_model: astra, review_id: archive.sources[round].astra, verdict: "CLEAR", findings: [] });
    return step;
  });
  const final = { ...common, mode: "neon-quota-outage", repo: project, pull_number: number,
    quota_evidence_sha256: archive.quotaEvidence, round: 3, head_sha: head, target_sha: target };
  const fix = { id: "F1", finding: "Missing check", correction: "Add the check",
    test: "npm test", before: "FAIL", after: "PASS" };
  rows.push(corrected ? { ...final, kind: "builder_correction", verdict: "BUILDER_FIXED", rounds,
    fixes: [fix], checks: "npm test passed", check_run_id: 45, reviewed_parent: pin.reviewed }
    : { ...final, kind: "grouped_review", verdict: "RECORDED", technical: 1, supplementary: 2 });
  const run = { id: 45, event: "pull_request", status: "completed", conclusion: "success",
    path: ".github/workflows/ci.yml", head_sha: head, head_repository: repo, pull_requests: [{ number }] };
  const commit = { sha: head, parents: [{ sha: pin.reviewed }] };
  const flags = { duplicate: false, changed: false, divergent: false, moved: false };
  const statuses: string[] = [];
  let reads = 0;
  const overrides: Row[] = [];
  const listComments = () => {
    reads++;
    return rows.map((r, i) => ({ id: i + 1, user: owner, created_at: created, updated_at: created,
      body: "<!-- review-bound v1 -->\n" + fence + "json\n" + JSON.stringify(r) + "\n" + fence,
      ...overrides[i], ...(flags.changed && reads > 1 ? { updated_at: "later" } : {}) }));
  };
  const github = { paginate: (fn: () => unknown) => fn(), rest: {
    pulls: { get: () => ({ data: pr }), list: () => flags.duplicate ? [pr, { ...pr, number: 90 }] : [pr] },
    issues: { listComments }, actions: { getWorkflowRun: () => ({ data: run }) },
    repos: { listCommitStatusesForRef: () => prior, getCommit: () => ({ data: commit }),
      getBranch: ({ branch }: { branch: string }) => ({ data: { commit: {
        sha: branch === "main" ? trustedSha : flags.moved ? trustedSha : target } } }),
      compareCommitsWithBasehead: ({ basehead }: { basehead: string }) => ({ data: { merge_base_commit: {
        sha: basehead.startsWith(target) || flags.divergent ? pin.base : basehead.slice(0, 40) } } }),
      createCommitStatus: (s: Status) => { statuses.push(s.state); prior.unshift(s); } },
  } };
  const context = { repo: { owner: owner.login, repo: "context-harbor" }, sha: trustedSha, runId: 22,
    eventName: "issue_comment", payload: { repository: { default_branch: "main", owner },
      action: "created", comment: { user: owner, body: "Unrelated comment" },
      issue: { number, pull_request: {} } } };
  return { pr, rows, rounds, fix, commit, run, overrides, flags, context, check: async () => {
    await evaluate({ context, github });
    assert.equal(statuses.length, 1);
    return statuses[0];
  } };
}

test("only the five unchanged candidates have pins, each requires three real owner records", async () => {
  assert.equal(hash(JSON.stringify(archive)), "373ff28539cccf88cc57368602cb1cbb255d196d315ed93e5ebcaa675dd9a3a6");
  for (const number of [21, 22, 24, 26, 27]) {
    assert.equal(await fixture(number).check(), "success");
    const missing = fixture(number);
    missing.rows.splice(0, 2);
    assert.equal(await missing.check(), "failure");
  }
});

test("reject wrong provenance, stale bindings, objections, edits, forks and ambiguous heads", async () => {
  for (const [index, patch] of [
    [0, { effort: "medium" }], [0, { reviewer_model: astra }], [0, { verdict: "CHANGES" }],
    [1, { review_id: archive.sources[3].opus }], [1, { findings: ["F1"] }], [1, { verdict: "APPROVE" }],
    [1, { pr_body_sha256: hash("old") }], [0, { evidence_sha256: hash("wrong") }],
    [2, { repo: "wrong" }], [2, { pull_number: 33 }], [2, { round: 2 }], [2, { technical: 2 }],
    [2, { quota_evidence_sha256: hash("wrong") }], [2, { target_sha: trustedSha }],
    [2, { evidence_sha256: archive.pulls[22].digest }], [2, { reviewer_model: opus }],
    [2, { mode: "ordinary" }], [2, { base_sha: target }], [2, { author_effort: "xhigh" }],
  ] as const) {
    const f = fixture();
    Object.assign(f.rows[index]!, patch);
    assert.equal(await f.check(), "failure", JSON.stringify(patch));
  }
  for (const change of [{ id: 2 }, { updated_at: "later" }, { user: { ...owner, id: 6 } },
    { performed_via_github_app: {} }, { body: "<!-- review-bound v1 --> invalid" }]) {
    const f = fixture();
    f.overrides[0] = change;
    assert.equal(await f.check(), "failure");
  }
  for (const mutate of [
    f => f.rows.push({ verdict: "REVOKED" }), f => f.rows.splice(1, 0, { verdict: "CHANGES" }),
    f => f.pr.user.id++, f => f.pr.head.repo.full_name = "fork/example", f => f.pr.body += "\nchange",
    f => f.pr.body = body.replace(astra, "gpt-6"), f => f.flags.changed = true,
    f => f.flags.moved = true, f => f.flags.duplicate = true, f => f.pr.head.sha = target,
    f => { f.pr.number = f.context.payload.issue.number = 33; f.rows[2]!.pull_number = 33; },
  ] as ((f: ReturnType<typeof fixture>) => unknown)[]) {
    const f = fixture();
    mutate(f);
    assert.equal(await f.check(), "failure", String(mutate));
  }
});

test("later objections in either format invalidate the grouped result", async () => {
  for (const version of [1, 2]) {
    const f = fixture();
    f.rows.push({ head_sha: f.pr.head.sha, verdict: "CHANGES" });
    f.overrides[3] = { body: "<!-- review-bound v" + version + " -->\n" +
      fence + "json\n" + JSON.stringify(f.rows[3]) + "\n" + fence };
    assert.equal(await f.check(), "failure");
  }
});

test("a vanished objection cannot restore a grouped result", async () => {
  const prior: Status[] = [];
  const f = fixture(21, false, prior);
  f.rows.push({ head_sha: f.pr.head.sha, verdict: "CHANGES" });
  assert.equal(await f.check(), "failure");
  assert.equal(await fixture(21, false, prior).check(), "failure");
});

function correctedFixture() {
  const f = fixture(21, true);
  Object.assign(f.rows[5]!, { verdict: "FINDINGS", findings: ["F3"] });
  f.rows[6]!.fixes = [f.fix, { ...f.fix, id: "F3" }];
  return f;
}

test("R3 CLEAR cannot authorize a child for earlier findings", async () => {
  const original = archive.pulls[21];
  try {
    archive.pulls[21] = { ...original, candidate: "c".repeat(40) };
    assert.equal(await fixture(21, true).check(), "failure");
  } finally { archive.pulls[21] = original; }
});

test("all six corrected reviews require the pinned evidence digest", async () => {
  const original = archive.pulls[21];
  try {
    archive.pulls[21] = { ...original, candidate: "c".repeat(40), astra: "FINDINGS" };
    assert.equal(await correctedFixture().check(), "success");
    for (let i = 0; i < 6; i++) {
      for (const digest of [undefined, hash("other evidence"), original.digest.slice(0, 16)]) {
        const f = correctedFixture();
        f.rows[i]!.evidence_sha256 = digest;
        assert.equal(await f.check(), "failure");
      }
    }
    const missing = correctedFixture();
    missing.rows[6]!.fixes = [missing.fix];
    assert.equal(await missing.check(), "failure");
  } finally { archive.pulls[21] = original; }
});

test("corrections need an explicit candidate, three resolved rounds, all fixes, sole parent and successful PR CI", async () => {
  const candidate = correctedFixture;
  assert.equal(await candidate().check(), "failure");
  // Only in this isolated test process. The deployed registry has no corrected candidates.
  const original = archive.pulls[21];
  try {
    archive.pulls[21] = { ...original, candidate: "c".repeat(40), astra: "FINDINGS" };
    assert.equal(await candidate().check(), "success");
    for (const mutate of [
      f => f.rounds.shift(), f => f.rounds[0]!.technical++, f => f.rows[2]!.review_id = hash("wrong"),
      f => f.rows[4]!.verdict = "CHANGES", f => f.rows[5]!.verdict = "UNVERIFIED",
      f => f.rows[3]!.findings = ["F2"], f => f.fix.after = f.fix.before, f => f.fix.test = "",
      f => f.flags.divergent = true, f => f.commit.parents.push({ sha: target }),
      f => f.run.conclusion = "failure", f => f.run.path = "other", f => f.run.head_sha = target,
      f => f.run.pull_requests[0]!.number++, f => f.run.id++,
    ] as ((f: ReturnType<typeof candidate>) => unknown)[]) {
      const f = candidate();
      mutate(f);
      assert.equal(await f.check(), "failure", String(mutate));
    }
  } finally { archive.pulls[21] = original; }
});
