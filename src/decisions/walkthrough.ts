// A guided rehearsal. Only the bundled synthetic inputs are used. Nothing is
// written to the owner's files, and no network or model account is involved.
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline";
import { readText } from "./files.js";
import { openPack, preview, readNotebook, requireValid } from "./pack.js";
import { approve, review } from "./review.js";
import { compareChoices, resolveConflict } from "./resolve.js";
import { decisionService } from "./service.js";

const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
const lines = input[Symbol.asyncIterator]();
async function prompt(message: string) {
  console.log("\n" + message);
  return (await lines.next()).value?.trim() ?? "";
}

async function walkthrough() {
  const file = "fixtures/decisions/contested.json";
  const original = readText(file);
  const time = "2031-12-11T10:00:00.000Z";
  const choice = { subject: "offline sync", scope: "kite", keep: "hold",
    reason: "One successful trial does not establish repeatability." };
  const comparison = compareChoices(original, choice, time);
  console.log("Kite · A five-year handoff\n2026 · Two notes disagree on offline sync.");
  for (const o of comparison.options) {
    console.log(`\n${o.id} · ${o.source.sourceRef} · ${o.claim}\nWhy · ${o.reason}\nReopen · ${o.reopenWhen}`);
  }
  if (await prompt("Keep edits local and retire the restart recommendation? Type hold to continue.") !== "hold") {
    return console.log("No delivery.");
  }

  const selected = readNotebook(resolveConflict(original, choice, time, comparison.approval));
  for (const a of selected.access) a.selected = ["hold"];
  let raw = JSON.stringify(selected);
  const service = decisionService(() => raw, () => time);
  const editor = service.bind("editor");
  const reader = service.bind("reader");
  const view = preview(selected, "editor", time);
  requireValid(preview(selected, "reader", time).json === view.json);
  console.log("\n2031 · Inspect the complete JSON for both local clients.\n" + view.json);
  if (await prompt("Type send to share these bytes with the local editor and offline Python reader.") !== "send") {
    return console.log("No delivery.");
  }

  const first = editor("context.preview", {});
  requireValid("json" in first && first.json === view.json);
  const returned = spawnSync("python3", ["examples/read_decision.py", view.digest, "es"], {
    input: view.json, encoding: "utf8", env: {}, timeout: 5000,
  });
  requireValid(returned.status === 0 && returned.stdout === view.json);
  const retained = openPack(returned.stdout, view.digest);
  console.log("\nRound trip verified · The Python reader returned the same bytes.");
  console.log(returned.stderr.trim());
  const answer = reader("decision.ask", { question: "When should we reconsider offline sync?", language: "es" });
  requireValid("answers" in answer && answer.answers[0]?.quote === retained.decisions[0]?.translation?.reopenWhen);
  console.log("\nLocal assistant · " + answer.answers[0]!.quote);

  const reply = editor("decision.propose", { base: view.digest, id: "hold", field: "reopenWhen",
    text: "One review is enough." });
  requireValid("pending" in reply);
  const suggestion = service.pending()[0]!.proposal;
  const diff = review(raw, "editor", suggestion, time);
  console.log(`\nThe editor suggests a change.\nCurrent · ${diff.before}\nProposed · ${diff.proposed}`);
  const replacement = await prompt("Type a corrected English condition, or reject to keep the current one.");
  let accepted = false;
  if (replacement && replacement !== "reject" && replacement !== diff.before && replacement !== diff.proposed) {
    const corrected = review(raw, "editor", suggestion, time, replacement);
    const candidate = approve(raw, "editor", suggestion, time, corrected.approval, replacement);
    const updated = preview(readNotebook(candidate), "reader", time);
    console.log("\nProposed reader view · The older translation is withdrawn.\n" + updated.json);
    if (await prompt("Type accept to use this in-memory version for the reader's next request.") === "accept") {
      raw = candidate;
      accepted = true;
      let stale = false;
      try {
        review(raw, "editor", suggestion, time);
      } catch (error) {
        stale = error instanceof Error && error.message === "Stale proposal";
      }
      requireValid(stale);
      console.log("Stale proposal refused.");
    }
  }
  if (!accepted) console.log("Suggestion discarded. The original condition stands.");

  // Revoke only the fixture's editor, then reuse both existing client bindings.
  const revised = readNotebook(raw);
  const access = revised.access.find(a => a.grant.clientId === "editor")!;
  access.grant = { ...access.grant, revokedAt: time };
  raw = JSON.stringify(revised);
  const denied = editor("context.preview", {});
  const fresh = reader("context.preview", {});
  requireValid("error" in denied && "json" in fresh);
  const condition = openPack(fresh.json, fresh.digest).decisions[0]!.reopenWhen;
  requireValid(condition === (accepted ? replacement : diff.before));
  console.log("\nEditor denied · Reader allowed.");
  console.log("Current condition · " + condition);
  console.log("Earlier copy still readable · " + openPack(first.json, view.digest).decisions[0]!.reopenWhen);
  requireValid(original === readText(file));
  console.log("Original notebook unchanged. Run again to start over.");
}

try {
  await walkthrough();
} catch {
  console.error("Rehearsal stopped. Check the fixture, Python 3 and the replacement text.");
  process.exitCode = 1;
} finally {
  input.close();
}
