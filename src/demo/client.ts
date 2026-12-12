// A second local coding client. It receives only the selected data via stdin.
import { readFileSync } from "node:fs";
import { validateContextRecord } from "../schema/validate.js";

const view = JSON.parse(readFileSync(0, "utf8"));
const [rule] = view.records;
if (view.version !== 1 || view.records.length !== 1 || !validateContextRecord(rule).ok) {
  throw new Error("Expected one versioned rule with evidence");
}
const width = rule.claim === "Use two spaces for indentation." ? 2
  : rule.claim === "Use four spaces for indentation." ? 4 : undefined;
if (!width) throw new Error("Unsupported convention");

// Re-encode the parsed view so the caller can check the complete round trip.
process.stdout.write(JSON.stringify({
  returned: JSON.stringify(view) + "\n",
  formatted: " ".repeat(width) + "return kite",
}));
