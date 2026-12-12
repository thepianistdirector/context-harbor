import { digest, isText, openPack, preview, readNotebook, requireValid } from "./pack.js";

export type Field = "reason" | "reopenWhen";

export interface Proposal {
  format: "harbor.proposal/1";
  client: string;
  base: string;
  id: string;
  field: Field;
  text: string;
}

// A disconnected client can suggest one change. Nothing here can write a notebook.
export function propose(json: string, base: string, id: string, field: Field, text: string, client: string): Proposal {
  requireValid(isText(client));
  requireValid(field === "reason" || field === "reopenWhen");
  const pack = openPack(json, base);
  const current = pack.decisions.find(d => d.id === id && d.standing === "current");
  requireValid(current && isText(text) && text !== current[field]);
  return { format: "harbor.proposal/1", client, base, id, field, text };
}

export function parseProposal(value: unknown): Proposal {
  requireValid(value && typeof value === "object" && !Array.isArray(value));
  const p = value as Proposal;
  requireValid(Object.keys(p).sort().join(",") === "base,client,field,format,id,text");
  requireValid(p.format === "harbor.proposal/1" && isText(p.client) && isText(p.base) && isText(p.id) &&
    isText(p.text) && (p.field === "reason" || p.field === "reopenWhen"));
  return p;
}

// Owner-only review. Bind the entire input file locally so even an unseen manual
// change requires another review. Never include the approval in a client view.
export function review(raw: string, client: string, input: unknown, now: string, edit?: string) {
  const p = parseProposal(input);
  requireValid(p.client === client);
  const book = readNotebook(raw);
  const view = preview(book, client, now);
  if (p.base !== view.digest) throw new Error("Stale proposal");
  const decision = openPack(view.json, view.digest).decisions.find(d => d.id === p.id);
  requireValid(decision?.standing === "current");
  const before = decision[p.field];
  const after = edit ?? p.text;
  requireValid(isText(after) && before !== after && before !== p.text);
  const diff = {
    client, base: p.base, id: p.id, field: p.field, language: decision.language, source: decision.source,
    before, proposed: p.text, after, withdrawTranslation: !!decision.translation,
  };
  return { ...diff, approval: digest(JSON.stringify([digest(raw), diff])) };
}

export function approve(raw: string, client: string, input: unknown, now: string,
  approval: string, edit?: string) {
  const diff = review(raw, client, input, now, edit);
  if (approval !== diff.approval) throw new Error("Review again");
  const book = readNotebook(raw);
  const decision = book.decisions.find(d => d.record.id === diff.id)!;
  const { before, proposed, after, field } = diff;
  const prior = decision.history?.findLast(entry => entry.field === field)?.after;
  const change = {
    at: new Date(now).toISOString(), actor: "owner" as const, field, before, proposed, after, client,
    ...(prior !== undefined && prior !== before && { manualEditFrom: prior }),
  };
  decision.history = [...(decision.history ?? []), change];
  decision[field] = after;
  const next = JSON.stringify(book, null, 2) + "\n";
  readNotebook(next);
  return next;
}
