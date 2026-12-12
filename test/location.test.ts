import * as assert from "node:assert/strict";
import { test } from "node:test";
import { defaultArchiveDir } from "../src/store/location.js";

test("resolve only injected platform and directory values", () => {
  const homedir = "/demo";
  const env = {};
  const cases = [
    ["linux", env, "/demo/.local/share/context-harbor"],
    ["linux", { XDG_DATA_HOME: "/sample" }, "/sample/context-harbor"],
    ["darwin", env, "/demo/Library/Application Support/Context Harbor"],
    ["win32", { APPDATA: "C:\\demo" }, "C:\\demo\\Context Harbor"],
    ["linux", { CONTEXT_HARBOR_HOME: "/kite" }, "/kite"],
  ] as const;
  for (const [platform, env, path] of cases) {
    assert.equal(defaultArchiveDir({ homedir, platform, env }), path);
  }
  assert.throws(() => defaultArchiveDir({
    platform: "linux", homedir, env: { CONTEXT_HARBOR_HOME: "./data" },
  }), { message: "CONTEXT_HARBOR_HOME must be an absolute path" });
});
