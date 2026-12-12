import { isText, requireValid, type openPack } from "./pack.js";

type Intent = "claim" | "reason" | "reopenWhen";

// Local nearest-neighbour intent classifier. Only these question examples
// participate in training. No private notebook or previous prompts are indexed.
const examples: Record<Intent, string[]> = {
  claim: ["what did we decide", "what is the decision", "which option did we choose", "what was agreed"],
  reason: ["why", "what went wrong", "what was the rationale", "explain the reason"],
  reopenWhen: ["when should we reopen", "when should we revisit", "conditions to reconsider",
    "what would change our mind", "what would make us reconsider"],
};

const features = (s: string): string[] => s.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const stop = new Set("we did do is was the a an had us our to should would team about for".split(" "));
const vector = (words: string[]) => new Set(words
  .filter(w => !stop.has(w))
  .map(w => w === "revisit" || w === "reconsider" ? "reopen" : w));
const training = (Object.keys(examples) as Intent[]).flatMap(intent =>
  examples[intent].map(example => ({ intent, tokens: vector(features(example)) })));

function classify(words: string[]) {
  const tokens = vector(words);
  if (!tokens.size || ["not", "never", "no", "t"].some(w => tokens.has(w))) return;
  if (["what", "when", "why", "which", "who"].filter(w => tokens.has(w)).length > 1) return;
  const scores = new Map<Intent, number>();
  for (const { intent, tokens: sample } of training) {
    const overlap = [...tokens].filter(token => sample.has(token)).length;
    const similarity = overlap / Math.sqrt(tokens.size * sample.size);
    scores.set(intent, Math.max(scores.get(intent) ?? 0, similarity));
  }
  const [best, runnerUp] = [...scores].sort((a, b) => b[1] - a[1]);
  if (!best || best[1] < 0.65 || best[1] - (runnerUp?.[1] ?? 0) < 0.15) return;
  return best[0];
}

const abstain = () => ({ status: "insufficient_evidence" } as const);

// Never supply a generated claim. The only possible answer is an exact quote
// from one selected subject, in an author-supplied language.
export function ask(pack: ReturnType<typeof openPack>, question: string, language: string) {
  requireValid(isText(question) && question.length <= 256 && isText(language));
  const words = features(question);
  const current = pack.decisions.filter(d => d.standing === "current");
  const candidates = current.filter(d => {
    const terms = features(d.subject);
    return terms.length && terms.every(word => words.includes(word));
  });
  if (!candidates.length || new Set(candidates.map(d => JSON.stringify([d.scope, d.subject]))).size !== 1) return abstain();
  const subject = features(candidates[0]!.subject);
  const questionWords = words.filter(w => !subject.includes(w));
  const intent = classify(questionWords);
  // Refuse unsupported state changes rather than quoting evidence for the opposite action.
  const actions = new Set(["enable", "disable", "start", "restart", "resume", "cancel", "adopt"]);
  if (intent === "reason" && questionWords.some(w => actions.has(w) &&
      candidates.some(d => {
        const claim = features(d.claim);
        return !claim.includes(w) || claim.some(token => ["no", "not", "never", "t", "cannot"].includes(token));
      }))) return abstain();
  if (!intent) return abstain();
  const answers = [];
  for (const d of candidates) {
    const wording = d.language === language ? d : d.translation;
    if (!wording || wording.language !== language) return abstain();
    answers.push({ id: d.id, quote: wording[intent], source: d.source,
      ...(d.amendment && { amendment: d.amendment }) });
  }
  const disputed = new Set(pack.conflicts.flatMap(group => group.ids));
  const unresolved = candidates.some(d => disputed.has(d.id)) ||
    new Set(answers.map(a => a.quote)).size > 1;
  return { status: unresolved ? "unresolved" : "quoted", intent, language, answers } as const;
}
