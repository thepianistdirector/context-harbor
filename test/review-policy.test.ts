import * as assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const workflow = readFileSync(".github/workflows/review-bound.yml", "utf8");
const script = workflow.split("          script: |\n")[1]!;
const models = JSON.parse(readFileSync(".github/review-models.json", "utf8")).models;
const trusted = createRequire(resolve("package.json"));
const astra = "gpt-6.3-astra", legacy = "gpt-6.2-astra", opus = "claude-opus-5-5", neon = "gemini-4-neon";
const head = "a".repeat(40), target = "b".repeat(40), base = "c".repeat(40), main = "d".repeat(40);
const history = ["1", "2", "3"].map(c => c.repeat(40));
const model = (reviewer_model: string, verdict = "APPROVE", reviewer_effort = "high") =>
  ({ reviewer_model, reviewer_effort, verdict, findings: ["Verify the selected language."] });
const scope = { pr_number: 7, head_sha: head, target_sha: target, merge_base_sha: base,
  author_model: astra, author_effort: "high", round: 3 };
const review = (name: string, change = {}) => ({ ...scope, ...model(name), kind: "REVIEW", ...change });
const yes = [review(opus), review(neon)];
const proof = (head_sha: string, result: string) => ({ head_sha, result, command: "npm test",
  evidence_sha256: (result === "FAIL" ? "a" : "b").repeat(64) });
function fixed() {
  return { ...scope, kind: "BUILDER_FIXED", correction: "Use the reviewed source and reject a stale read.",
    before: proof(history[2]!, "FAIL"), after: proof(head, "PASS"),
    rounds: history.map((head_sha, i) => ({ round: i + 1, evidence_id: head_sha.slice(0, 16), head_sha, target_sha: target, merge_base_sha: base,
      reviews: [model(opus, "CHANGES"), model(astra, "FINDINGS")] })) };
}
type Status = { sha: string; state: string; description: string; context: string };
type Options = { prior?: Status[]; unavailable?: boolean; commentsDown?: boolean; removal?: "deleted" | "edited";
  metadata?: boolean; edited?: boolean; body?: string; foreign?: boolean; app?: boolean; ci?: boolean; omitted?: boolean; baseChanged?: boolean; moved?: boolean };
async function run(records: object[], opt: Options = {}) {
  const statuses: Status[] = [];
  const branch = { name: "main", owner: { id: 5, login: "fixture" }, default_branch: "main" };
  const pr = { number: 7, user: branch.owner, state: "open", body: opt.body ?? "Built-by: " + astra + "\nBuilt-by-effort: high",
    head: { sha: head }, base: { ref: "stack", sha: base, repo: { full_name: "fixture/demo" } } };
  let reads = 0;
  const listComments = () => records.map((r, i) => ({
    id: i + 1, created_at: "now", updated_at: opt.edited ? "later" : "now", performed_via_github_app: opt.app ? {} : null, user: { id: opt.foreign ? 6 : 5, login: opt.foreign ? "other" : "fixture", type: "User" },
    body: "<!-- review-bound v2 -->\n" + "\x60\x60\x60json\n" + JSON.stringify({
      pr_body_sha256: createHash("sha256").update(pr.body.trim()).digest("hex"), ...r }) + "\n\x60\x60\x60",
  }));
  const list = () => [pr];
  const github = { rest: {
    pulls: { get: () => ({ data: ++reads > 1 && opt.moved ? { ...pr, head: { sha: main } } : pr }), list },
    issues: { listComments: () => {
      if (opt.commentsDown) throw Error("Cannot load comments");
      return listComments();
    } },
    repos: {
      listCommitStatusesForRef: () => {
        if (opt.unavailable) throw Error("History unavailable");
        return opt.prior ?? [];
      },
      getBranch: ({ branch }: { branch: string }) => ({ data: { commit: { sha: branch === "main" ? main : target } } }),
      compareCommitsWithBasehead: ({ basehead }: { basehead: string }) => {
        const [a] = basehead.split("...");
        return { data: { merge_base_commit: { sha: opt.baseChanged ? main : a === target ? base : a } } };
      },
      createCommitStatus: (s: typeof statuses[number]) => statuses.push(s),
    },
  }, paginate: (fn: () => unknown) => fn() };
  const context = { repo: { owner: "fixture", repo: "demo" }, sha: main, runId: 42,
    eventName: opt.ci ? "workflow_run" : "issue_comment", payload: { repository: branch,
      action: "created", comment: { user: { id: 6 }, body: "Unrelated comment" },
      issue: { number: 7, pull_request: {} },
      workflow_run: { event: "pull_request", path: opt.metadata ? ".github/workflows/review-metadata.yml" : ".github/workflows/ci.yml", head_sha: head, pull_requests: opt.omitted ? [] : [{ number: 7 }] },
    } };
  if (opt.removal) {
    const from = "<!-- review-bound v2 -->\n" + "\x60\x60\x60json\n" +
      JSON.stringify(review(neon, { verdict: "CHANGES" })) + "\n\x60\x60\x60";
    const comment = { ...listComments()[0], id: 3, body: from };
    if (opt.removal === "edited") {
      Object.assign(context.payload, { changes: { body: { from } } });
      Object.assign(comment, { body: "Removed", updated_at: "later" });
      const list = github.rest.issues.listComments;
      github.rest.issues.listComments = () => [...list(), { ...list()[0]!, ...comment }];
    }
    Object.assign(context.payload, { action: opt.removal, comment });
  }
  await runInNewContext("(async()=>{\n" + script + "\n})()", { context, github, require: trusted, Buffer });
  if (opt.moved) return statuses.some(s => s.state === "success") ? "success" : "refused";
  assert.equal(statuses.length, 1);
  assert.equal(statuses[0]!.sha, head);
  assert.ok(statuses[0]!.description.length <= 140);
  opt.prior?.unshift(statuses[0]!);
  return statuses[0]!.state;
}

test("use only default branch events, pinned default code and the original read-only CI", () => {
  assert.doesNotMatch(workflow, /pull_request_target|github\.event\.pull_request\.head/);
  assert.match(workflow, /workflow_run:[\s\S]*workflows: \[CI, Review metadata\]/);
  assert.match(workflow, /issue_comment:/);
  const metadata = readFileSync(".github/workflows/review-metadata.yml", "utf8");
  assert.match(metadata, /permissions: \{\}/);
  assert.doesNotMatch(metadata, /uses:|checkout|pull_request_target|\$\{\{/);
  assert.match(workflow, /ref: \$\{\{ github.sha \}\}/);
  assert.match(workflow, /persist-credentials: false/);
  assert.doesNotMatch(readFileSync(".github/workflows/ci.yml", "utf8"), /write/);
});

test("author disclosure can veto but never authorize, on both dispatch paths", async () => {
  assert.equal(await run(yes), "success");
  assert.equal(await run(yes, { ci: true }), "success");
  assert.equal(await run(yes, { ci: true, metadata: true }), "success");
  assert.equal(await run(yes, { ci: true, omitted: true }), "success");
  assert.equal(await run(yes, { edited: true }), "failure");
  assert.equal(await run(yes.map(r => ({ ...r, pr_body_sha256: "a".repeat(64) }))), "failure");
  assert.equal(await run(yes, { app: true }), "failure");
  assert.equal(await run([]), "failure");
  assert.equal(await run(yes, { foreign: true }), "failure");
  const line = "Built-by: " + astra;
  const complete = line + "\nBuilt-by-effort: high";
  assert.equal(await run(yes, { body: "Summary\r\n" + complete.replace("\n", "\r\n") }), "success");
  for (const body of ["", line, complete.replace("high", "medium"), complete.replace("high", "high-ish"),
    complete + "\n" + line, complete + "\n built-by : " + neon, complete + "\nBuilt-by: invalid slug",
    complete + "\n Built-by-effort: low", complete + "\nBuilt-by-effort: high", complete.replace(": gpt", ":\ngpt"),
    complete.replace(astra, opus)]) assert.equal(await run(yes, { body }), "failure", body);
  assert.equal(await run(yes.map(r => ({ ...r, author_effort: "xhigh" })),
    { body: complete.replace("high", "xhigh") }), "success");
});

test("exact identity, mapping and effort independently constrain both roles", async () => {
  const { familyOf } = trusted("./scripts/review-bound.cjs");
  assert.deepEqual(Object.keys(models).filter(s => models[s] === "openai"), [astra]);
  assert.equal(familyOf(astra, models), "openai");
  for (const retired of [legacy, "gpt", "gpt-6", "gpt-6.3-astra-high", "gpt-next"]) {
    assert.equal(familyOf(retired, { ...models, [retired]: "openai" }), undefined);
    assert.equal(await run(yes.map(r => ({ ...r, author_model: retired })),
      { body: "Built-by: " + retired + "\nBuilt-by-effort: high" }), "failure");
  }
  assert.equal(familyOf(astra, { ...models, [astra]: "google" }), undefined);
  for (const who of [opus, neon]) {
    const alt = who === opus ? neon : opus;
    const pair = [review(alt), review(astra, { reviewer_effort: "xhigh" })].map(r => ({ ...r, author_model: who }));
    const opt = { body: "Built-by: " + who };
    assert.equal(await run(pair, opt), "success");
    assert.equal(await run([...pair, { ...pair[1], reviewer_effort: "low" }], opt), "failure");
    assert.equal(await run([pair[0]!, { ...pair[1], reviewer_model: legacy }], opt), "failure");
  }
});

test("reject stale receipts, duplicate families, self-approval and a later adverse verdict", async () => {
  for (const change of [{ head_sha: main }, { target_sha: main }, { merge_base_sha: main }, { author_model: neon },
    { pr_number: 8 }, { reviewer_model: astra }, { reviewer_model: opus }, { reviewer_model: "unknown" },
    { round: 0 }, { round: 4 }, { round: 1.5 }, { reviewer_effort: "" }, { reviewer_effort: "medium" },
    { verdict: "CLEAR" }, { verdict: "NEEDS_EVIDENCE" }]) {
    assert.equal(await run([review(opus), review(neon, change)]), "failure", JSON.stringify(change));
  }
  assert.equal(await run([review(neon), review("gemini-4-neon-high")]), "failure");
  assert.equal(await run([...yes, review(neon, { verdict: "CHANGES" })]), "failure");
  assert.equal(await run(yes, { baseChanged: true }), "failure");
  assert.equal(await run(yes, { moved: true }), "refused");
});

for (const removal of ["deleted", "edited"] as const) {
  test("withdrawn objection stays blocked after " + removal + " event and CI", async () => {
    const prior: Status[] = [];
    assert.equal(await run(yes, { removal, prior }), "failure");
    assert.equal(await run(yes, { prior, ci: true }), "failure");
    assert.equal(await run(yes, { prior, ci: true, metadata: true }), "failure");
  });
}

test("a deletion remains binding when the comment list was unavailable", async () => {
  const prior: Status[] = [];
  assert.equal(await run(yes, { prior, removal: "deleted", commentsDown: true }), "failure");
  assert.equal(await run(yes, { prior, ci: true }), "failure");
});

test("a lost objection cannot be replaced by another receipt at the same position", async () => {
  const prior: Status[] = [];
  const objection = review(neon, { verdict: "CHANGES" });
  assert.equal(await run([...yes, objection], { prior }), "failure");
  const saved = [...prior];
  assert.equal(await run(yes, { prior, ci: true }), "failure");
  assert.equal(await run([...yes, review(neon)], { prior: [...saved] }), "failure");
  assert.equal(await run([...yes, objection, review(neon)], { prior: saved }), "success");
});

test("status history can only veto and fails closed when unavailable", async () => {
  const prior: Status[] = [];
  assert.equal(await run(yes, { prior }), "success");
  assert.equal(await run([], { prior }), "failure");
  assert.equal(await run(yes, { unavailable: true }), "failure");
});

test("a complete terminal correction is recorded but never substitutes for independent approval", async () => {
  const valid = fixed();
  assert.equal(await run([valid]), "pending");
  assert.equal(await run([valid, review(opus)]), "pending");
  assert.equal(await run([valid, review(opus), review(astra)]), "failure");
  assert.equal(await run([{ ...valid, target_sha: main }, ...yes]), "failure");
  assert.equal(await run([valid, ...yes, review(neon, { verdict: "CHANGES" })]), "failure");
  assert.equal(await run([valid, ...yes]), "success");
  assert.equal(await run([...yes, valid]), "pending");
  for (const invalid of [{ correction: "" }, { round: 2 }, { before: valid.after }, { after: valid.before },
    { before: { ...valid.before, command: "other" } }, { after: { ...valid.after, evidence_sha256: "" } },
    { rounds: valid.rounds.slice(1) }, { rounds: [...valid.rounds, valid.rounds[2]] }]) {
    assert.equal(await run([{ ...valid, ...invalid }, ...yes]), "failure");
  }
  for (const replace of [{ reviews: [] }, { evidence_id: "" }, { evidence_id: "a" }, { merge_base_sha: main }, { round: 1 },
    { reviews: [model(astra), model(astra, "FINDINGS")] },
    { reviews: [{ ...model(opus, "CHANGES"), findings: [] }, model(astra, "FINDINGS")] }]) {
    const rounds = [...valid.rounds.slice(0, 2), { ...valid.rounds[2], ...replace }];
    assert.equal(await run([{ ...valid, rounds }, ...yes]), "failure");
  }
});

test("preflight requires a running deployed consumer, supported models and owner receipt access", () => {
  const { preflight, files } = trusted("./scripts/review-preflight.cjs");
  const repo = "thepianistdirector/context-harbor";
  const opts = ["7", astra, "high", opus, "high", neon, "high"];
  const fixture: Record<string, unknown> = {
    user: { id: 5 },
    "": { full_name: repo, permissions: { push: true }, owner: { id: 5 }, default_branch: "main" },
    "branches/main": { commit: { sha: main } },
    "branches/stack": { commit: { sha: target } },
    "pulls/7": { number: 7, state: "open", head: { sha: head }, base: { ref: "stack", repo: { full_name: repo } },
      body: "Built-by: " + astra + "\nBuilt-by-effort: high" },
    ["compare/" + target + "..." + head]: { merge_base_commit: { sha: base } },
    "actions/workflows/review-bound.yml": { id: 3, state: "active", path: ".github/workflows/review-bound.yml" },
    "issues/7/comments": [],
    ["commits/" + head + "/statuses"]: [{ state: "failure", description: "Missing independent approvals.", context: "review-bound", creator: { login: "github-actions[bot]" },
      target_url: "https://github.com/" + repo + "/actions/runs/42" }],
    "actions/runs/42": { workflow_id: 3, status: "completed", path: ".github/workflows/review-bound.yml", head_sha: main, event: "workflow_run", conclusion: "success" },
  };
  for (const file of files) {
    fixture["contents/" + file + "?ref=" + main] = { content: readFileSync(file).toString("base64") };
  }
  const check = (override = {}, args = opts) => preflight(args, (path: string) => ({ ...fixture, ...override })[path]);
  for (const [key, patch] of [["", { permissions: { push: false } }], ["actions/runs/42", { status: "queued" }],
    ["actions/runs/42", { path: "other" }], ["pulls/7", { number: 8 }]] as const) {
    assert.throws(() => check({ [key]: { ...(fixture[key] as object), ...patch } }));
  }
  assert.deepEqual(check(), { pr_body_sha256: createHash("sha256").update("Built-by: " + astra + "\nBuilt-by-effort: high").digest("hex"), pr_number: 7, head_sha: head, target_sha: target, merge_base_sha: base });
  for (const key of Object.keys(fixture)) assert.throws(() => check({ [key]: null }), key);
  for (const bad of [{ user: { id: 6 } }, { "actions/workflows/review-bound.yml": { state: "disabled_manually" } },
    { "actions/runs/42": { workflow_id: 3, head_sha: main, event: "pull_request", conclusion: "success" } },
    { "actions/runs/42": { workflow_id: 3, head_sha: head, event: "issue_comment", conclusion: "success" } },
    { ["commits/" + head + "/statuses"]: [] }]) assert.throws(() => check(bad));
  const stale = "contents/" + files[0] + "?ref=" + main;
  assert.throws(() => check({ [stale]: { content: Buffer.from("candidate").toString("base64") } }));
  for (const [i, value] of [[1, legacy], [2, "medium"], [3, neon], [4, "low"], [5, astra]] as const) {
    const args = [...opts];
    args[i] = value;
    assert.throws(() => check({}, args));
  }
});
