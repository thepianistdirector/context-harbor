import * as assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

// Exercise the actual base-branch reader with local fixtures. No real GitHub calls.
const policy = readFileSync(".github/review-models.json", "utf8");
const workflow = readFileSync(".github/workflows/review-bound.yml", "utf8");
const script = workflow.split("          script: |\n")[1]!;
const current = "gpt-6.3-astra";
const legacy = "gpt-6.2-astra";
const opus = "claude-opus-5-5";
const neon = "gemini-4-neon";
const sha = "a".repeat(40);

function record(author: string, reviewer: string, effort = "high", overrides = {}) {
  return { head_sha: sha, round: 1, author_model: author, reviewer_model: reviewer,
    reviewer_effort: effort, verdict: "APPROVE", ...overrides };
}

async function evaluate(author: string, records: object[], effort = "high", base = policy,
  options: { body?: string; commenter?: string } = {}) {
  const statuses: { state: string; sha: string }[] = [];
  const body = options.body ?? "Built-by: " + author + (effort ? "\nBuilt-by-effort: " + effort : "");
  const github = {
    rest: {
      pulls: { get: () => ({ data: { body, head: { sha }, base: { ref: "main" } } }) },
      repos: {
        getContent: ({ ref, path }: { ref: string; path: string }) => {
          assert.equal(ref, "main");
          assert.equal(path, ".github/review-models.json");
          return { data: { content: Buffer.from(base).toString("base64") } };
        },
        createCommitStatus: (s: typeof statuses[number]) => statuses.push(s),
      },
      issues: { listComments: () => [] },
    },
    paginate: () => records.map(r => ({ user: { login: options.commenter ?? "fixture" },
      body: "<!-- review-bound v1 -->\n```json\n" + JSON.stringify(r) + "\n```" })),
  };
  const context = { repo: { owner: "fixture", repo: "fixture" }, eventName: "pull_request_target",
    payload: { pull_request: { number: 1 } } };
  assert.ok(script);
  await runInNewContext("(async () => {\n" + script + "\n})()", { context, github, Buffer });
  assert.equal(statuses.length, 1);
  assert.equal(statuses[0]!.sha, sha);
  return statuses[0]!.state;
}

test("only the exact current OpenAI author with declared high or greater effort qualifies", async () => {
  assert.equal(JSON.parse(policy).models[current], "openai");
  const approvals = [record(current, opus), record(current, neon)];
  for (const effort of ["high", "xhigh"]) assert.equal(await evaluate(current, approvals, effort), "success");
  for (const effort of ["", "medium", "high-ish"]) assert.equal(await evaluate(current, approvals, effort), "failure");
  for (const invalid of [legacy, "gpt", "gpt-6.3", "gpt-6.3-astra-high"]) {
    assert.equal(await evaluate(invalid, [record(invalid, opus), record(invalid, neon)]), "failure");
  }
  assert.equal(await evaluate(current, approvals, "high", policy.replace(current, legacy)), "failure");
});

test("two independent families must match this author and head without relabelling history", async () => {
  const first = record(opus, neon);
  assert.equal(await evaluate(opus, [first, record(opus, current)]), "success");
  for (const other of [
    record(opus, opus), record(opus, "gemini-4-neon-high"), record(opus, legacy),
    record(opus, current, "medium"), record(opus, current, ""), record(neon, current),
    record(opus, current, "high", { head_sha: "b".repeat(40) }),
  ]) assert.equal(await evaluate(opus, [first, other]), "failure");
  assert.equal(await evaluate(opus, [first, record(opus, current), record(opus, current, "low")]), "failure");
  const old = [record(legacy, opus), record(legacy, neon)];
  assert.equal(await evaluate(current, old), "failure");
  assert.equal(await evaluate(current, [record(current, opus), record(current, current)]), "failure");
  assert.equal(await evaluate(opus, [first, record(opus, current),
    record(opus, current, "high", { verdict: "CHANGES" })]), "failure");
});

test("only one complete author and effort line can bind a current-head review", async () => {
  const approvals = [record(current, opus), record(current, neon)];
  const author = "Built-by: " + current;
  const complete = author + "\nBuilt-by-effort: high";
  const check = (body: string) => evaluate(current, approvals, "high", policy, { body });
  assert.equal(await check("Summary\r\n" + complete.replace("\n", "\r\n")), "success");
  for (const body of ["", "Built-by:\n" + current + "\nBuilt-by-effort: high", complete + "\n" + author,
    complete + "\nBuilt-by: " + opus, complete + "\nBuilt-by: invalid slug", complete + "\n built-by : " + opus,
    complete + "\nBuilt-by-effort: low", complete + "\n Built-by-effort: low"]) {
    assert.equal(await check(body), "failure", body);
  }
  assert.equal(await evaluate(current, approvals, "high", policy, { commenter: "other" }), "failure");
});

test("base mapping and reader must agree on the exact current model in both roles", async () => {
  const entries = Object.entries(JSON.parse(policy).models).filter(([, family]) => family === "openai");
  assert.deepEqual(entries, [[current, "openai"]]);
  assert.equal(script.match(/const astra = "([^"]+)"/)?.[1], current);
  for (const other of [legacy, "gpt-6.3-astra-high", "gpt-next"]) {
    const stale = policy.replace(current, other);
    assert.equal(await evaluate(other, [record(other, opus), record(other, neon)], "", stale), "failure");
    assert.equal(await evaluate(opus, [record(opus, other), record(opus, neon)], "high", stale), "failure");
  }
  assert.equal(await evaluate(neon, [record(neon, current, "xhigh"), record(neon, opus)], ""), "success");
});
