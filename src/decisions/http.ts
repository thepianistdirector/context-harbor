import { createServer } from "node:http";
import { chmodSync, mkdtempSync, rmSync } from "node:fs";
import { once } from "node:events";
import { join } from "node:path";
import { tmpdir } from "node:os";
import type { DecisionClient } from "./service.js";

// One owner-bound client per socket. Do not expose a network listener.
// The owner trusts the local OS account, including any process running as it.
export async function localApi(call: DecisionClient) {
  const dir = mkdtempSync(join(tmpdir(), "harbor-"));
  const path = join(dir, "api.sock");
  const server = createServer({ requestTimeout: 5000, headersTimeout: 5000 }, async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    const refuse = () => {
      res.statusCode = 403;
      res.end('{"error":"not_authorized"}');
    };
    if (req.method !== "POST" || req.url !== "/v1/call" ||
        req.headers["content-type"]?.split(";", 1)[0]?.trim().toLowerCase() !== "application/json" || req.headers.origin) {
      req.resume();
      return refuse();
    }
    try {
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size <= 16384) chunks.push(chunk);
      }
      if (size > 16384) return refuse();
      const data = JSON.parse(new TextDecoder("utf8", { fatal: true }).decode(Buffer.concat(chunks)));
      if (Object.keys(data).sort().join(",") !== "args,method") return refuse();
      const result = call(data.method, data.args);
      if ("error" in result) return refuse();
      res.end(JSON.stringify(result));
    } catch {
      refuse();
    }
  });
  try {
    chmodSync(dir, 0o700);
    server.listen(path);
    await once(server, "listening");
  } catch (err) {
    rmSync(dir, { recursive: true, force: true });
    throw err;
  }
  return {
    path,
    async close() {
      const closed = once(server, "close");
      server.close();
      await closed;
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
