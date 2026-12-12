import { digest, openPack, preview, readNotebook, requireValid } from "./pack.js";
import { readText, saveNew } from "./files.js";
import { CorrectedClaimError } from "./pack.js";

const help = `Decision notebook
  preview NOTEBOOK CLIENT json|md
  export NOTEBOOK CLIENT json|md SHA256 NEW_FILE
  reopen JSON_FILE SHA256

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
} catch {
  console.error("Request refused. Check the file, access, preview digest and unused output path.");
  process.exitCode = 1;
}
