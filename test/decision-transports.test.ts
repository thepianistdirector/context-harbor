import { test, type TestContext } from "node:test";
import * as assert from "node:assert/strict";
import { PassThrough, Readable } from "node:stream";
import { serveMcp } from "../src/decisions/mcp.js";
import { spawn, spawnSync } from "node:child_process";
import { symlinkSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { request } from "node:http";
import { createInterface } from "node:readline";
import { decisionService } from "../src/decisions/service.js";
import { localApi } from "../src/decisions/http.js";
import { readNotebook } from "../src/decisions/pack.js";

function post(socketPath: string, method: string, args: unknown, path = "/v1/call", type = "application/json") {
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    const req = request({ socketPath, path, method: "POST", agent: false,
      headers: { "content-type": type } }, res => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", chunk => { body += chunk; });
      res.on("end", () => resolve({ status: res.statusCode!, body }));
    });
    req.on("error", reject);
    req.end(JSON.stringify({ method, args }));
  });
}

async function mcp(t: TestContext, file: string, client: string) {
  const child = spawn(process.execPath, ["dist/src/decisions/mcp.js", file, client], { env: {} });
  t.after(() => { child.stdin.end(); });
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  let id = 0;
  async function rpc(method: string, params: unknown) {
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }) + "\n");
    const response = JSON.parse((await lines.next()).value!);
    assert.equal(response.id, id);
    return response;
  }
  const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {},
    clientInfo: { name: "fixture", version: "1" } });
  assert.equal(init.result.protocolVersion, "2025-06-18");
  child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  const tools = (await rpc("tools/list", {})).result.tools;
  assert.deepEqual(tools.map((tool: { name: string }) => tool.name),
    ["memory.query", "context.preview", "grant.inspect", "decision.propose", "decision.ask"]);
  child.stdin.write("x".repeat(17000) + "\n");
  assert.equal(JSON.parse((await lines.next()).value!).error.code, -32600);
  child.stdin.write("{bad\n");
  assert.equal(JSON.parse((await lines.next()).value!).error.code, -32700);
  return async (name: string, args = {}) => {
    const { result } = await rpc("tools/call", { name, arguments: args });
    return JSON.parse(result.content[0].text);
  };
}

test("two independent MCP processes and two HTTP endpoints agree before and after revocation",
  { timeout: 10000 }, async t => {
    const dir = mkdtempSync(join(tmpdir(), "harbor-"));
    t.after(() => rmSync(dir, { recursive: true }));
    const file = join(dir, "book.json");
    const book = readNotebook(readFileSync("fixtures/decisions/kite.json", "utf8"));
    const save = () => writeFileSync(file, JSON.stringify(book));
    save();
    const service = decisionService(() => readFileSync(file, "utf8"));
    const [a, b] = await Promise.all(["editor", "reader"].map(async id => {
      const http = await localApi(service.bind(id));
      t.after(http.close);
      const call = await mcp(t, file, id);
      return { path: http.path, call };
    }));
    assert.ok(a && b);
    const saved = await a.call("context.preview");
    assert.ok(saved.json.includes("two independent"));
    assert.doesNotMatch(saved.json, /hidden-id|private-marker|abandoned/);
    for (const c of [a, b]) {
      const res = await post(c.path, "context.preview", {});
      assert.equal(res.status, 200);
      assert.deepEqual(JSON.parse(res.body), saved);
      assert.deepEqual(await c.call("context.preview"), saved);
    }
    const input = { language: "es", terms: "fusion" };
    assert.deepEqual(await b.call("memory.query", input),
      JSON.parse((await post(a.path, "memory.query", input)).body));
    const question = { language: "es", question: "Why did we pause offline sync?" };
    const answer = await b.call("decision.ask", question);
    assert.equal(answer.status, "quoted");
    assert.deepEqual(answer, JSON.parse((await post(a.path, "decision.ask", question)).body));
    const change = { id: "hold", base: saved.digest, field: "reason", text: "Proposal" };
    // Standalone stdio has no owner inbox and must not acknowledge a lost suggestion.
    assert.equal((await a.call("grant.inspect")).propose, false);
    assert.deepEqual(await a.call("decision.propose", change), { error: "not_authorized" });
    assert.deepEqual(await b.call("decision.propose", change), { error: "not_authorized" });
    assert.deepEqual(JSON.parse((await post(a.path, "decision.propose", change)).body), { pending: true });
    assert.equal(service.pending().length, 1);
    const first = book.access[0]!;
    first.grant = { ...first.grant, revokedAt: new Date().toISOString() };
    save();
    assert.deepEqual(await a.call("context.preview"), { error: "not_authorized" });
    assert.deepEqual(await post(a.path, "context.preview", {}), {
      status: 403, body: '{"error":"not_authorized"}',
    });
    assert.deepEqual(await b.call("context.preview"), saved);
    assert.deepEqual(JSON.parse((await post(b.path, "context.preview", {})).body), saved);
    assert.equal(service.receipts().length, 5);
    assert.equal(JSON.parse(saved.json).decisions[0].id, "hold");
  });

test("HTTP never accepts a client override, unknown route or oversized request", async t => {
  const service = decisionService(() => readFileSync("fixtures/decisions/kite.json", "utf8"));
  const api = await localApi(service.bind("reader"));
  t.after(api.close);
  for (const res of [
    await post(api.path, "grant.inspect", { client: "editor" }),
    await post(api.path, "context.preview", {}, "/other"),
    await post(api.path, "memory.query", { terms: "abc".repeat(10000), language: "en" }),
  ]) assert.deepEqual(res, { status: 403, body: '{"error":"not_authorized"}' });
  assert.equal(service.receipts().length, 0);
});

test("a symlinked MCP entry still answers a ping", t => {
  const dir = mkdtempSync(join(tmpdir(), "harbor-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const alias = join(dir, "server.js");
  symlinkSync(join(process.cwd(), "dist/src/decisions/mcp.js"), alias);
  const run = spawnSync(process.execPath, [alias, "fixtures/decisions/kite.json", "reader"], {
    input: '{"jsonrpc":"2.0","id":1,"method":"ping"}\n', encoding: "utf8", timeout: 5000, env: {},
  });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(JSON.parse(run.stdout).result, {});
});

test("malformed bytes produce no MCP receipt and a split valid frame still works", async () => {
  const service = decisionService(() => readFileSync("fixtures/decisions/kite.json", "utf8"));
  const line = (data: object) => Buffer.from(JSON.stringify({ jsonrpc: "2.0", ...data }) + "\n");
  const valid = line({ method: "tools/call", id: 2, params: { name: "memory.query",
    arguments: { terms: "fusión", language: "es" } } });
  const at = valid.indexOf("ó");
  const bad = Buffer.from(valid);
  bad[at] = 0xff;
  const stream = Readable.from([
    line({ method: "initialize", id: 1, params: { protocolVersion: "2025-06-18" } }),
    line({ method: "notifications/initialized" }), bad, valid.subarray(0, at + 1), valid.subarray(at + 1),
  ]);
  const out = new PassThrough();
  let response = "";
  out.on("data", data => { response += data; });
  await serveMcp(service.bind("reader"), stream, out);
  const frames = response.trim().split("\n").map(s => JSON.parse(s));
  assert.equal(frames[1].error?.code, -32700);
  assert.equal(frames[2].result.isError, false);
  assert.deepEqual(service.receipts().map(r => r.ids), [["hold"]]);
});

test("HTTP accepts JSON with a charset and rejects other media types", async t => {
  const service = decisionService(() => readFileSync("fixtures/decisions/kite.json", "utf8"));
  const api = await localApi(service.bind("reader"));
  t.after(api.close);
  const read = (type: string) => post(api.path, "context.preview", {}, "/v1/call", type);
  assert.equal((await read("Application/JSON; charset=utf-8")).status, 200);
  assert.equal((await read("application/jsonp")).status, 403);
  assert.equal(service.receipts().length, 1);
});

test("stdin-based owners can import the MCP module without starting a server", () => {
  const run = spawnSync(process.execPath, ["--input-type=module", "-"], {
    input: 'import { serveMcp } from "./dist/src/decisions/mcp.js"; console.log(typeof serveMcp)',
    encoding: "utf8", timeout: 5000, env: {},
  });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stdout.trim(), "function");
});
