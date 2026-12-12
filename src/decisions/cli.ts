import { compareChoices, resolveConflict } from "./resolve.js";
import { decisionService } from "./service.js";
import { digest, openPack, preview, readNotebook, requireValid } from "./pack.js";
import { approve, propose, review } from "./review.js";
import { readText, saveNew } from "./files.js";
import { CorrectedClaimError } from "./pack.js";

const help = `Decision notebook
  compare NOTEBOOK SCOPE SUBJECT KEEP REASON
  resolve NOTEBOOK SCOPE SUBJECT KEEP REASON APPROVAL NEW_NOTEBOOK
  ask NOTEBOOK CLIENT LANGUAGE QUESTION
  query NOTEBOOK CLIENT LANGUAGE TERMS
  inspect NOTEBOOK CLIENT
  preview NOTEBOOK CLIENT json|md
  export NOTEBOOK CLIENT json|md SHA256 NEW_FILE
  reopen JSON_FILE SHA256
  propose JSON_FILE CLIENT SHA256 ID reason|reopenWhen TEXT
  review NOTEBOOK CLIENT PROPOSAL [OWNER_TEXT]
  approve NOTEBOOK CLIENT PROPOSAL APPROVAL NEW_NOTEBOOK [OWNER_TEXT]

Preview writes the complete selection to stdout and its digest to stderr.
Inspect it before export. Use a new local filename in a trusted folder.
Revocation cannot recall an earlier copy.`;

// Only the owner CLI can identify an unexportable selection. Keep the
// transport's generic refusal and never print arbitrary exception details.
function run(args: string[]) {
  try {
    return execute(args);
  } catch (error) {
    if (!(error instanceof CorrectedClaimError)) throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}

function execute(args: string[]) {
  if (args.length === 0 || args[0] === "--help") return console.log(help);
  const [op, file, client, format, expected, output] = args;
  requireValid(file && client);
  if (op === "compare" || op === "resolve") {
    const [, , scope, subject, keep, reason, approval, next] = args;
    requireValid(scope && subject && keep && reason);
    const choice = { scope, subject, keep, reason };
    const raw = readText(file);
    const now = new Date().toISOString();
    if (op === "compare" && args.length === 6) {
      return console.log(JSON.stringify(compareChoices(raw, choice, now), null, 2));
    }
    requireValid(op === "resolve" && args.length === 8 && approval && next);
    return saveNew(next, resolveConflict(raw, choice, now, approval));
  }
  if (op === "ask" || op === "query" || op === "inspect") {
    requireValid(args.length === (op === "inspect" ? 3 : 5));
    const call = decisionService(() => readText(file)).bind(client);
    const result = op === "ask"
      ? call("decision.ask", { language: format, question: expected })
      : op === "query"
      ? call("memory.query", { language: format, terms: expected }) : call("grant.inspect", {});
    requireValid(!("error" in result));
    return console.log(JSON.stringify(result, null, 2));
  }
  if (op === "propose") {
    const [, , , base, id, field, text] = args;
    requireValid(args.length === 7 && base && id && text && (field === "reason" || field === "reopenWhen"));
    return console.log(JSON.stringify(propose(readText(file), base, id, field, text, client), null, 2));
  }
  if (op === "review" || op === "approve") {
    requireValid(format);
    const body = readText(file);
    const input: unknown = JSON.parse(readText(format));
    const now = new Date().toISOString();
    if (op === "review") {
      requireValid(args.length === 4 || args.length === 5);
      return console.log(JSON.stringify(review(body, client, input, now, expected), null, 2));
    }
    requireValid(output && expected && (args.length === 6 || args.length === 7));
    return saveNew(output, approve(body, client, input, now, expected, args[6]));
  }
  if (op === "reopen" && args.length === 3) {
    const bytes = readText(file);
    openPack(bytes, client);
    return process.stdout.write(bytes);
  }
  requireValid((op === "preview" && args.length === 4) || (op === "export" && args.length === 6));
  requireValid(format === "json" || format === "md");
  const book = readNotebook(readText(file));
  const view = preview(book, client, new Date().toISOString());
  const bytes = format === "json" ? view.json : view.markdown;
  if (op === "preview") {
    process.stdout.write(bytes);
    console.error(digest(bytes));
    return;
  }
  requireValid(output && expected === digest(bytes));
  saveNew(output, bytes);
}

try {
  run(process.argv.slice(2));
} catch (error) {
  if (error instanceof Error && error.message === "Stale proposal") {
    console.error("Stale proposal. Create a fresh preview and request a new proposal.");
  } else if (error instanceof Error && error.message === "Review again") {
    console.error("The notebook or proposed edit changed. Review again before approval.");
  } else console.error("Request refused. Check the file, access, preview digest and unused output path.");
  process.exitCode = 1;
}
