import { test } from "node:test";
import * as assert from "node:assert/strict";
import { generateRecords, validateContextRecord, RECORD_KINDS } from "../src/index.js";

test("seeded corpus replays byte for byte with varied, valid synthetic sources", () => {
  const opts = { seed: 0, count: 1000 };
  const rows = generateRecords(opts);
  assert.equal(JSON.stringify(rows), JSON.stringify(generateRecords(opts)));
  assert.notEqual(JSON.stringify(rows), JSON.stringify(generateRecords({ ...opts, seed: 1 })));
  assert.equal(rows.length, opts.count);
  assert.equal(new Set(rows.map(r => r.id)).size, opts.count);
  assert.deepEqual(new Set(rows.map(r => r.kind)), new Set(RECORD_KINDS));
  assert.ok(new Set(rows.flatMap(r => r.scopes)).size >= 5);
  assert.ok(new Set(rows.map(r => r.provenance.sourceType)).size >= 3);
  for (const row of rows) {
    assert.ok(validateContextRecord(row).ok);
    assert.match(row.provenance.sourceRef, /^synthetic:/);
  }
});
test("reject fractional and negative counts", () => {
  for (const count of [1.5, -1]) assert.throws(() => generateRecords({ seed: 7, count }));
});
