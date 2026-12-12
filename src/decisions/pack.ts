import { createHash } from "node:crypto";
import { projectContext } from "../projection/evaluate.js";
import { validateContextRecord, validateSharingGrant } from "../schema/validate.js";
import type { ContextRecord, SharingGrant, Provenance } from "../schema/types.js";

export interface Wording {
  language: string;
  claim: string;
  reason: string;
  reopenWhen: string;
}

type Standing = "current" | "retired";

export interface Amendment {
  actor: "owner";
  at: string;
  field: "reason" | "reopenWhen";
}

function amendment({ actor, at, field }: Amendment): Amendment {
  requireValid(actor === "owner" && isText(at) && new Date(at).toISOString() === at &&
    (field === "reason" || field === "reopenWhen"));
  return { actor, at, field };
}

export interface Decision {
  history?: Array<Amendment & { before: string; proposed: string; after: string; client: string; manualEditFrom?: string }>;
  standing: Standing;
  record: ContextRecord;
  language: string;
  reason: string;
  reopenWhen: string;
  supersedes?: string;
  translation?: Wording & { originalDigest: string };
}

export interface Notebook {
  resolutions?: Array<{
    at: string; actor: string; scope: string; subject: string;
    keep: string; reason: string; retire: string[];
  }>;
  version: 1;
  decisions: Decision[];
  access: { grant: SharingGrant; selected: string[]; canPropose?: boolean }[];
}

export interface PortableDecision extends Wording {
  amendment?: Amendment;
  standing: Standing;
  id: string;
  subject: string;
  scope: string;
  kind: "sourced_fact";
  source: Provenance;
  supersedes?: string;
  translation?: Wording;
}

const notice = "Future access can be revoked. Delivered copies may remain.";
export const digest = (text: string) => createHash("sha256").update(text).digest("hex");

export function requireValid(ok: unknown): asserts ok {
  if (!ok) throw new Error("Invalid decision data");
}

export function isText(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 4096 || v.trim() === "") return false;
  // Unicode mode treats valid surrogate pairs as single scalars. Permit natural
  // joiners, direction marks and emoji tags, never bidi overrides or isolates.
  const checked = v.replace(/[\u00ad\u200c-\u200f\u2060\u{e0020}-\u{e007f}]/gu, "");
  return !/\p{Cs}/u.test(v) && !/[\p{Cc}\p{Cf}]/u.test(checked);
}

export class CorrectedClaimError extends Error {
  constructor(id: string) {
    super("Invalid decision " + id + ". Version 1 cannot attribute a corrected claim. Review the selection.");
  }
}

export function requireOriginalClaim(record: ContextRecord) {
  checkId(record.id);
  if (record.claim !== record.originalClaim || record.corrections.length) throw new CorrectedClaimError(record.id);
}

function checkId(id: string) {
  requireValid(isText(id) && /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(id));
}

function wording(w: Wording): Wording {
  const { language, claim, reason, reopenWhen } = w;
  requireValid([language, claim, reason, reopenWhen].every(isText));
  requireValid(/^[a-z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(language));
  return { language, claim, reason, reopenWhen };
}

export function original(d: Decision) {
  return wording({ ...d, claim: d.record.claim });
}

function checkLinks(rows: { id: string; subject: string; scope: string; standing: Standing; supersedes?: string }[]) {
  const byId = new Map(rows.map(row => [row.id, row]));
  requireValid(byId.size === rows.length);
  const checked = new Set<string>();
  for (const row of rows) {
    requireValid(row.standing === "current" || row.standing === "retired");
    const seen = new Set<string>();
    let next = row;
    while (next.supersedes !== undefined && !checked.has(next.id)) {
      requireValid(!seen.has(next.id));
      seen.add(next.id);
      const older = byId.get(next.supersedes);
      requireValid(older && older.standing === "retired" && older.subject === row.subject && older.scope === row.scope);
      next = older;
    }
    for (const id of seen) checked.add(id);
  }
}

// Input is an explicitly selected owner file. No sourceRef is ever opened.
export function readNotebook(json: string): Notebook {
  const book: Notebook = JSON.parse(json);
  requireValid(book?.version === 1 && Array.isArray(book.decisions) && Array.isArray(book.access));
  checkLinks(book.decisions.map(d => {
    const r = d.record;
    requireValid(validateContextRecord(r).ok && r.kind === "sourced_fact" && r.scopes.length === 1);
    checkId(r.id);
    original(d);
    if (d.history !== undefined) {
      requireValid(Array.isArray(d.history));
      const latest = new Map<Amendment["field"], string>();
      for (const entry of d.history) {
        amendment(entry);
        const prior = latest.get(entry.field);
        if (prior !== undefined && prior !== entry.before) requireValid(entry.manualEditFrom === prior);
        else requireValid(entry.manualEditFrom === undefined);
        latest.set(entry.field, entry.after);
        requireValid([entry.before, entry.proposed, entry.after, entry.client].every(isText));
      }
    }
    if (d.translation !== undefined) {
      wording(d.translation);
      requireValid(isText(d.translation.originalDigest));
    }
    return { standing: d.standing, id: r.id, subject: r.subject, scope: r.scopes[0]!,
      ...(d.supersedes !== undefined && { supersedes: d.supersedes }) };
  }));
  if (book.resolutions !== undefined) {
    requireValid(Array.isArray(book.resolutions));
    const evidence = new Map(book.decisions.map(d => [d.record.id, d]));
    const retired = new Set<string>();
    for (const event of book.resolutions) {
      requireValid(event.actor === "owner" && isText(event.at) && new Date(event.at).toISOString() === event.at);
      requireValid([event.scope, event.subject, event.reason].every(isText));
      checkId(event.keep);
      requireValid(Array.isArray(event.retire) && event.retire.length > 0);
      for (const id of [event.keep, ...event.retire]) {
        checkId(id);
        const row = evidence.get(id);
        requireValid(row && row.record.subject === event.subject && row.record.scopes[0] === event.scope);
        requireValid(!retired.has(id));
      }
      // A winner can itself be superseded later. A retired alternative cannot win again.
      for (const id of event.retire) {
        requireValid(id !== event.keep && !retired.has(id) && evidence.get(id)?.standing === "retired");
        retired.add(id);
      }
    }
  }
  const clients = new Set<string>();
  const grants = new Set<string>();
  for (const { grant, selected, canPropose } of book.access) {
    requireValid(canPropose === undefined || typeof canPropose === "boolean");
    requireValid(validateSharingGrant(grant).ok && Array.isArray(selected));
    requireValid(!clients.has(grant.clientId) && !grants.has(grant.grantId));
    selected.forEach(checkId);
    clients.add(grant.clientId);
    grants.add(grant.grantId);
  }
  return book;
}

// Compare the whole active guidance within one subject and scope.
export function guidanceKey(d: Wording) {
  return JSON.stringify([d.language, d.claim, d.reason, d.reopenWhen]);
}

function assemble(decisions: PortableDecision[]) {
  checkLinks(decisions);
  const groups = new Map<string, PortableDecision[]>();
  for (const d of decisions) {
    if (d.standing === "retired") continue;
    const key = JSON.stringify([d.scope, d.subject]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(d);
  }
  const conflicts = [...groups.values()]
    .filter(group => new Set(group.map(guidanceKey)).size > 1)
    .map(group => ({ ids: group.map(d => d.id), resolution: "unknown" }));
  return { format: "harbor.decision/1", decisions, conflicts, notice };
}

function portable(d: PortableDecision): PortableDecision {
  const { id, subject, scope, source, supersedes, translation } = d;
  checkId(id);
  requireValid(d.kind === "sourced_fact" && isText(scope) && isText(subject));
  const { sourceType, sourceRef, capturedAt, actor, contentSha256 } = source;
  requireValid(isText(sourceRef) && isText(actor));
  requireValid(validateContextRecord({ id, subject, claim: d.claim, originalClaim: d.claim,
    kind: d.kind, scopes: [scope], provenance: source, createdAt: capturedAt, corrections: [] }).ok);
  return {
    id, subject, scope, kind: d.kind, standing: d.standing, ...wording(d),
    source: { sourceType, sourceRef, capturedAt, actor, ...(contentSha256 && { contentSha256 }) },
    ...(supersedes !== undefined && { supersedes }),
    ...(d.amendment !== undefined && { amendment: amendment(d.amendment) }),
    ...(translation !== undefined && { translation: wording(translation) }),
  };
}

const encode = (pack: ReturnType<typeof assemble>) => JSON.stringify(pack, null, 2) + "\n";

// The digest pins the reviewed bytes. It cannot authenticate the author.
export function openPack(json: string, expected: string) {
  requireValid(digest(json) === expected);
  const data = JSON.parse(json);
  requireValid(Array.isArray(data?.decisions) && data.decisions.length > 0);
  const pack = assemble(data.decisions.map(portable));
  requireValid(encode(pack) === json);
  return pack;
}

function markdown(pack: ReturnType<typeof assemble>) {
  // Indented code blocks keep evidence inert in a Markdown renderer.
  const lines = ["# Decision handoff", "", pack.notice, ""];
  for (const d of pack.decisions) {
    lines.push("## " + d.id, "", "    Status: " + d.standing, "    Subject: " + d.subject, "    Scope: " + d.scope);
    for (const w of d.translation ? [d, d.translation] : [d]) {
      lines.push("    Language: " + w.language, "    Decision: " + w.claim,
        "    Why: " + w.reason, "    Reopen when: " + w.reopenWhen);
    }
    lines.push("    Source: " + JSON.stringify(d.source));
    if (d.amendment) lines.push("    Latest owner edit: " + JSON.stringify(d.amendment));
    if (d.supersedes) lines.push("    Supersedes: " + d.supersedes);
    lines.push("");
  }
  for (const c of pack.conflicts) lines.push("    Unresolved: " + c.ids.join(", "));
  return lines.join("\n") + "\n";
}

export function preview(book: Notebook, clientId: string, now: string) {
  const access = book.access.find(a => a.grant.clientId === clientId);
  if (!access) throw new Error("Access denied");
  const selection = new Set(access.selected);
  const candidates = book.decisions.filter(d => selection.has(d.record.id));
  const projection = projectContext(candidates.map(d => d.record), access.grant, now);
  if (projection.records.length === 0) throw new Error("Access denied");
  const visible = new Set(projection.records.map(r => r.id));
  const rows = candidates.filter(d => visible.has(d.record.id)).map(d => {
    const { id, subject, scopes, provenance } = d.record;
    // Version 1 cannot attribute a corrected claim without exposing private history.
    // Refuse only if the affected decision is actually in this client's selection.
    requireOriginalClaim(d.record);
    const text = original(d);
    // A hand edit leaves earlier approvals intact but is not itself an approval.
    const last = d.history?.at(-1);
    const lastEdit = last && d[last.field] === last.after ? last : undefined;
    const translated = d.translation?.originalDigest === digest(JSON.stringify(text));
    return portable({
      id, subject, scope: scopes[0]!, standing: d.standing, kind: "sourced_fact", ...text, source: provenance,
      ...(d.supersedes && visible.has(d.supersedes) && { supersedes: d.supersedes }),
      ...(lastEdit && { amendment: lastEdit }),
      ...(translated && d.translation && { translation: d.translation }),
    });
  });
  const pack = assemble(rows);
  const json = encode(pack);
  return { json, digest: digest(json), markdown: markdown(pack) };
}
