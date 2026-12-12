import { validInstant } from "../projection/evaluate.js";
import { digest, guidanceKey, isText, original, readNotebook, requireOriginalClaim, requireValid } from "./pack.js";

interface Choice {
  scope: string;
  subject: string;
  keep: string;
  reason: string;
}

// Deliberately owner-only. The owner must see every current source for the
// exact subject and scope, even when one of the clients has a narrower view.
export function compareChoices(raw: string, choice: Choice, now: string) {
  const book = readNotebook(raw);
  const { scope, subject, keep, reason } = choice;
  requireValid([scope, subject, keep, reason].every(isText));
  const time = Date.parse(now);
  requireValid(validInstant(now));
  const options = book.decisions.filter(({ record: r, standing }) =>
    r.scopes[0] === scope && r.subject === subject && standing === "current" &&
    !r.deletedLocallyAt && validInstant(r.createdAt) && Date.parse(r.createdAt) <= time &&
    (!r.expiresAt || (validInstant(r.expiresAt) && Date.parse(r.expiresAt) > time))
  ).map(d => {
    requireOriginalClaim(d.record);
    return { id: d.record.id, source: d.record.provenance, ...original(d) };
  });
  const winner = options.find(o => o.id === keep);
  requireValid(winner && new Set(options.map(guidanceKey)).size > 1);
  const retire = options.filter(o => guidanceKey(o) !== guidanceKey(winner)).map(o => o.id);
  const diff = { scope, subject, keep, reason, options, retire };
  return { ...diff, approval: digest(JSON.stringify([digest(raw), diff])) };
}

export function resolveConflict(raw: string, choice: Choice, now: string, approval: string) {
  const diff = compareChoices(raw, choice, now);
  if (diff.approval !== approval) throw new Error("Review again");
  const book = readNotebook(raw);
  const { scope, subject, keep, reason, retire } = diff;
  const ids = new Set(retire);
  for (const d of book.decisions) {
    if (ids.has(d.record.id)) d.standing = "retired";
  }
  const event = { at: new Date(now).toISOString(), actor: "owner", scope, subject, keep, reason, retire };
  book.resolutions = [...(book.resolutions ?? []), event];
  const next = JSON.stringify(book, null, 2) + "\n";
  readNotebook(next);
  return next;
}
