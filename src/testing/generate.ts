import type { ContextRecord } from "../schema/types.js";

// Closed vocabulary keeps the corpus independent of local files and user input.
const words = ["tivra", "lumo", "vedri", "quillix", "narvo", "zippa"];
const scopes = ["demo:ink", "demo:fern", "demo:reed", "demo:pine", "demo:clay"];

export function generateRecords({ seed, count }: { seed: number; count: number }): ContextRecord[] {
  if (!Number.isSafeInteger(count) || count < 0 || !Number.isSafeInteger(seed)) {
    throw new RangeError("Expected integer seed and nonnegative count");
  }
  let state = seed >>> 0;
  function pick() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return words[Math.floor(state / 2 ** 32 * words.length)]!;
  }
  return Array.from({ length: count }, (_, i): ContextRecord => {
    const createdAt = new Date(Date.UTC(2026, 0, 1) + i * 1000).toISOString();
    const id = `demo-${seed}-${i}`;
    const claim = `Use ${pick()} for ${pick()}`;
    const record = {
      id, claim, originalClaim: claim, subject: `module-${Math.floor(i / 4)}`,
      scopes: [scopes[i % scopes.length]!], corrections: [], createdAt,
    };
    const source = { actor: "fixture", sourceRef: `synthetic:${id}`, capturedAt: createdAt };
    switch (i % 3) {
      case 0: return { ...record, kind: "stated_preference",
        provenance: { ...source, sourceType: "user_statement" } };
      case 1: return { ...record, kind: "sourced_fact",
        provenance: { ...source, sourceType: "local_file" } };
      default: return { ...record, kind: "uncertain_inference", uncertaintyNote: "Synthetic guess",
        provenance: { ...source, sourceType: "model_inference" } };
    }
  });
}
