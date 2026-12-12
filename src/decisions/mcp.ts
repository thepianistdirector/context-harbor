import { once } from "node:events";
import type { Readable, Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import { readText } from "./files.js";
import { decisionService, operations, type DecisionClient } from "./service.js";

const definitions = [
  ["Find current decisions and cite their reasons and reopening conditions.", ["terms", "language"]],
  ["Read the selected JSON and Markdown views and the JSON digest.", []],
  ["Inspect this client's current read and suggestion permissions.", []],
  ["Queue a suggestion for owner review. No direct write.", ["base", "id", "field", "text"]],
  ["Quote the decision, its reason or reopening condition using a local classifier.", ["question", "language"]],
] as const;

const tools = operations.map((name, i) => {
  const [description, required] = definitions[i]!;
  const properties = Object.fromEntries(required.map(key => [key, key === "field"
    ? { type: "string", enum: ["reason", "reopenWhen"] } : { type: "string" }]));
  return { name, description, inputSchema: { type: "object", properties, required, additionalProperties: false } };
});

const versions = ["2025-11-25", "2025-06-18", "2025-03-26"];
type Id = number | string | null;
const fail = (id: Id, code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });

export function mcpSession(call: DecisionClient) {
  let state: "new" | "offered" | "ready" = "new";
  return (frame: string) => {
    let request;
    try {
      request = JSON.parse(frame);
    } catch {
      return fail(null, -32700, "Parse error");
    }
    if (request?.jsonrpc !== "2.0" || typeof request.method !== "string") {
      return fail(null, -32600, "Invalid request");
    }
    const { id, method, params } = request;
    if (id === undefined) {
      if (method === "notifications/initialized" && state === "offered") state = "ready";
      return;
    }
    if (!Number.isSafeInteger(id) && typeof id !== "string") return fail(null, -32600, "Invalid request");
    const ok = (result: unknown) => ({ jsonrpc: "2.0", id, result });
    if (method === "ping") return ok({});
    if (method === "initialize" && state === "new" && typeof params?.protocolVersion === "string") {
      state = "offered";
      return ok({
        protocolVersion: versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0],
        capabilities: { tools: {} }, serverInfo: { name: "harbor-decisions", version: "0.1.0-draft" },
      });
    }
    if (state !== "ready") return fail(id, -32600, "Initialize first");
    if (method === "tools/list") return ok({ tools });
    if (method !== "tools/call") return fail(id, -32601, "Method not found");
    if (!operations.includes(params?.name)) return fail(id, -32602, "Invalid tool");
    const value = call(params.name, params.arguments === undefined ? {} : params.arguments);
    return ok({ isError: "error" in value, content: [{ type: "text", text: JSON.stringify(value) }] });
  };
}

// MCP stdio uses one JSON-RPC message per line. Drop an oversized frame through
// its delimiter, then accept the next frame without retaining the previous one.
export async function serveMcp(call: DecisionClient, input: Readable, output: Writable) {
  const processLine = mcpSession(call);
  let buffer = "";
  let overflow = false;
  input.setEncoding("utf8");
  for await (const chunk of input) {
    const parts = String(chunk).split("\n");
    for (let i = 0; i < parts.length; i++) {
      if (!overflow) {
        buffer += parts[i]!;
        overflow = Buffer.byteLength(buffer) > 16384;
      }
      if (i === parts.length - 1) break;
      const result = overflow ? fail(null, -32600, "Invalid request") : processLine(buffer);
      if (result && !output.write(JSON.stringify(result) + "\n")) await once(output, "drain");
      buffer = "";
      overflow = false;
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , path, client] = process.argv;
  if (!path || !client || process.argv.length !== 4) {
    console.error("Usage: node mcp.js NOTEBOOK CLIENT");
    process.exitCode = 1;
  } else {
    const service = decisionService(() => readText(path));
    // A standalone reader has no owner attached to its proposal queue.
    await serveMcp(service.bind(client, { readOnly: true }), process.stdin, process.stdout);
  }
}
