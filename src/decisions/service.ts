import { projectContext } from "../projection/evaluate.js";
import { isText, openPack, preview, readNotebook, requireValid } from "./pack.js";
import { parseProposal, propose, type Proposal } from "./review.js";
import { ask } from "./assistant.js";

export const operations = ["memory.query", "context.preview", "grant.inspect", "decision.propose", "decision.ask"] as const;
type Operation = typeof operations[number];
type Pack = ReturnType<typeof openPack>;
type Receipt = { client: string; at: string; operation: Operation; ids: string[] };
type Pending = { client: string; at: string; proposal: Proposal };

function words(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]+/gu) ?? [];
}

// Extract only from an already scoped pack. Never guess a missing translation
// or use superseded wording to answer a current question.
export function query(pack: Pack, terms: string, language: string) {
  requireValid(isText(terms) && terms.length <= 256 && isText(language));
  const tokens = words(terms);
  requireValid(tokens.length > 0);
  const disputed = new Set(pack.conflicts.flatMap(c => c.ids));
  const matches = pack.decisions.flatMap(d => {
    if (d.standing !== "current") return [];
    const w = d.language === language ? d : d.translation;
    if (!w || w.language !== language) return [];
    const vocabulary = new Set(words([d.subject, w.claim, w.reason, w.reopenWhen].join(" ")));
    if (!tokens.every(t => vocabulary.has(t))) return [];
    return [{
      id: d.id, scope: d.scope, source: d.source, language, decision: w.claim, why: w.reason,
      reopenWhen: w.reopenWhen, resolution: disputed.has(d.id) ? "unknown" : "recorded",
      ...(d.supersedes && { supersedes: d.supersedes }),
      ...(d.amendment && { amendment: d.amendment }),
    }];
  });
  return { matches };
}

function exact(input: unknown, names: string[]): asserts input is Record<string, unknown> {
  requireValid(input && typeof input === "object" && !Array.isArray(input));
  const keys = Object.keys(input);
  requireValid(keys.length === names.length && names.every(k => Object.hasOwn(input, k)));
}

export function decisionService(load: () => string, clock = () => new Date().toISOString()) {
  const receipts: Receipt[] = [];
  const pending: Pending[] = [];
  function remember(receipt: Receipt) {
    if (receipts.length >= 256) receipts.shift();
    receipts.push(receipt);
  }

  // Bind identity on the owner side. Request bodies never supply a client ID.
  function bind(client: string, { readOnly = false } = {}) {
    return (name: string, args: unknown) => {
      try {
        const book = readNotebook(load());
        const at = clock();
        const access = book.access.find(a => a.grant.clientId === client)!;
        const canPropose = !readOnly && access.canPropose === true;
        switch (name) {
          case "grant.inspect": {
            exact(args, []);
            requireValid(projectContext([], access.grant, at).status === "active");
            return { read: true, propose: canPropose, write: false, expiresAt: access.grant.expiresAt ?? null };
          }
          case "context.preview": {
            const view = preview(book, client, at);
            exact(args, []);
            const ids = openPack(view.json, view.digest).decisions.map(d => d.id);
            remember({ client, at, operation: name, ids });
            return view;
          }
          case "decision.ask": {
            const view = preview(book, client, at);
            exact(args, ["question", "language"]);
            requireValid(isText(args.question) && isText(args.language));
            const result = ask(openPack(view.json, view.digest), args.question, args.language);
            const ids = "answers" in result ? result.answers.map(d => d.id) : [];
            remember({ client, at, operation: name, ids });
            return result;
          }
          case "memory.query": {
            const view = preview(book, client, at);
            exact(args, ["terms", "language"]);
            requireValid(isText(args.terms) && isText(args.language));
            const result = query(openPack(view.json, view.digest), args.terms, args.language);
            const ids = new Set(result.matches.flatMap(d => d.supersedes ? [d.id, d.supersedes] : [d.id]));
            remember({ client, at, operation: name, ids: [...ids] });
            return result;
          }
          case "decision.propose": {
            const view = preview(book, client, at);
            requireValid(canPropose);
            exact(args, ["id", "base", "field", "text"]);
            const p = parseProposal({ ...args, client, format: "harbor.proposal/1" });
            requireValid(p.base === view.digest && pending.filter(x => x.client === client).length < 20);
            const proposal = propose(view.json, p.base, p.id, p.field, p.text, client);
            pending.push({ at, client, proposal });
            return { pending: true };
          }
          default: throw new Error();
        }
      } catch {
        return { error: "not_authorized" } as const;
      }
    };
  }
  return {
    bind,
    receipts: () => structuredClone(receipts),
    pending: () => structuredClone(pending),
  };
}

export type DecisionClient = ReturnType<ReturnType<typeof decisionService>["bind"]>;
