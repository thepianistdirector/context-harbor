#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const errors = [];

function check(cond, msg) {
  if (!cond) errors.push(msg);
}

const requiredFiles = [
  "README.md",
  "ROADMAP.md",
  "AGENTS.md",
  "CONTRIBUTING.md",
  "PROGRESS.md",
  "BLOCKERS.md",
  "LICENSE",
  "tanduna/quests.json",
  "tanduna/quarter-plan.json",
  "tanduna/roadmap.json",
  "docs/quests.md",
  ".github/review-models.json",
];

for (const rel of requiredFiles) {
  const full = resolve(root, rel);
  if (!existsSync(full)) {
    errors.push(`Missing required file: ${rel}`);
  } else if (readFileSync(full, "utf8").trim().length === 0) {
    errors.push(`Empty required file: ${rel}`);
  }
}

// Validate LICENSE
if (existsSync(resolve(root, "LICENSE"))) {
  const licenseText = readFileSync(resolve(root, "LICENSE"), "utf8");
  const firstLine = licenseText.split(/\r?\n/)[0] ?? "";
  check(
    firstLine.trim() === "GNU AFFERO GENERAL PUBLIC LICENSE",
    "LICENSE must start on line 1 with GNU AFFERO GENERAL PUBLIC LICENSE (no leading blank lines)"
  );
  check(
    licenseText.includes("Version 3, 19 November 2007"),
    "LICENSE must be AGPL-3.0"
  );
}

// Validate tanduna/quests.json
if (existsSync(resolve(root, "tanduna/quests.json"))) {
  try {
    const data = JSON.parse(readFileSync(resolve(root, "tanduna/quests.json"), "utf8"));
    check(data.project === "context-harbor", "quests.json project must be 'context-harbor'");
    check(data.license === "AGPL-3.0", "quests.json license must be 'AGPL-3.0'");
    check(
      Array.isArray(data.quests) && data.quests.length >= 6,
      `quests.json must contain at least 6 quests (found ${Array.isArray(data.quests) ? data.quests.length : "non-array"})`
    );

    const allowedDifficulties = new Set(["beginner", "intermediate", "advanced"]);
    const allowedStatuses = new Set(["open", "reserved_maintainer", "done", "superseded", "deferred"]);
    const ids = new Set();
    for (const q of data.quests ?? []) {
      check(typeof q.id === "string" && q.id.trim().length > 0, "Quest missing non-empty id");
      if (ids.has(q.id)) errors.push(`Duplicate quest id: ${q.id}`);
      ids.add(q.id);
      for (const field of ["title", "objective", "expectedDeliverable", "testCommand", "milestone"]) {
        check(
          typeof q[field] === "string" && q[field].trim().length > 0,
          `Quest ${q.id} missing non-empty string field '${field}'`
        );
      }
      check(
        allowedDifficulties.has(q.difficulty),
        `Quest ${q.id} has invalid difficulty '${q.difficulty}'`
      );
      check(
        allowedStatuses.has(q.status),
        `Quest ${q.id} has invalid status '${q.status}'`
      );
      check(
        Array.isArray(q.acceptanceCriteria) && q.acceptanceCriteria.length > 0,
        `Quest ${q.id} must have non-empty acceptanceCriteria`
      );
      check(
        Array.isArray(q.scopePaths) && q.scopePaths.length > 0,
        `Quest ${q.id} must have non-empty scopePaths`
      );
      check(Array.isArray(q.dependsOn), `Quest ${q.id} must have dependsOn array`);
      check(typeof q.goodFirstIssue === "boolean", `Quest ${q.id} must have boolean goodFirstIssue`);
      if (q.goodFirstIssue === true) {
        check(
          q.status === "open",
          `Quest ${q.id} marked goodFirstIssue must have status 'open'`
        );
        check(
          Array.isArray(q.dependsOn) && q.dependsOn.length === 0,
          `Quest ${q.id} marked goodFirstIssue must have no unmet dependsOn prerequisites`
        );
      }
    }
    const plan = JSON.parse(readFileSync(resolve(root, "tanduna/quarter-plan.json"), "utf8"));
    const roadmap = readFileSync(resolve(root, "ROADMAP.md"), "utf8");
    const index = readFileSync(resolve(root, "docs/quests.md"), "utf8");
    const targets = JSON.parse(readFileSync(resolve(root, "tanduna/roadmap.json"), "utf8"));
    for (const section of [...targets.quarters, ...targets.horizons]) {
      for (const line of [section.summary, ...section.goals]) {
        check(roadmap.includes(line), `Missing roadmap outcome in ${section.label}: ${line}`);
      }
    }
    for (const wave of plan.waves) {
      check(roadmap.includes(wave.outcome) && index.includes(wave.outcome),
        `Wave ${wave.wave} differs across the plan, roadmap or quest index`);
    }
    const scheduled = plan.waves.flatMap(w => w.quests);
    const tasks = new Set();
    const graph = new Map();
    for (const q of data.quests) {
      check(q.taskId && !tasks.has(q.taskId), `Missing or duplicate task ID on ${q.id}`);
      tasks.add(q.taskId);
      check(index.includes(`[${q.id}](https://tanduna.com/projects/context-harbor/quests/${q.taskId})`) &&
        index.includes(q.firstStep), `Missing link or first check for ${q.id}`);
      check(q.firstStep?.trim() && q.excluded?.length && q.revisionHash, `Incomplete brief for ${q.id}`);
      check(plan.waves.find(w => w.wave === q.wave)?.quests.includes(q.id), `Wrong wave for ${q.id}`);
      graph.set(q.id, [...q.dependsOn, ...q.reviewPrerequisites]);
    }
    check(scheduled.length === ids.size && new Set(scheduled).size === ids.size,
      "Each active quest must appear once in the quarter plan");
    for (const [old, entry] of Object.entries(plan.replacements)) {
      check(!ids.has(old) && ids.has(entry.supersededBy), `Invalid replacement for ${old}`);
      check(entry.taskId && !tasks.has(entry.taskId), `Duplicate replacement task for ${old}`);
      tasks.add(entry.taskId);
    }
    const visiting = new Set();
    const visited = new Set();
    function visit(id) {
      if (visited.has(id)) return;
      if (visiting.has(id)) return errors.push(`Dependency cycle at ${id}`);
      visiting.add(id);
      for (const dep of graph.get(id)) {
        if (!ids.has(dep)) errors.push(`Unknown prerequisite ${dep} on ${id}`);
        else visit(dep);
      }
      visiting.delete(id);
      visited.add(id);
    }
    for (const id of ids) visit(id);

    for (const q of data.quests ?? []) {
      for (const dep of q.dependsOn ?? []) {
        check(ids.has(dep), `Quest ${q.id} dependsOn unknown quest id '${dep}'`);
      }
      if (q.status === "superseded") {
        check(
          Array.isArray(q.supersededBy) && q.supersededBy.length > 0,
          `Quest ${q.id} is superseded but names no supersededBy quests`
        );
        for (const id of q.supersededBy ?? []) {
          check(ids.has(id), `Quest ${q.id} supersededBy unknown quest id '${id}'`);
        }
      }
    }
  } catch (err) {
    errors.push(`Failed to parse tanduna/quests.json: ${err.message}`);
  }
}

// Validate .github/review-models.json shape (without duplicating the allowlist)
if (existsSync(resolve(root, ".github/review-models.json"))) {
  try {
    const parsed = JSON.parse(readFileSync(resolve(root, ".github/review-models.json"), "utf8"));
    const models = parsed?.models;
    const isPlainObj = typeof models === "object" && models !== null && !Array.isArray(models);
    const entries = isPlainObj ? Object.entries(models) : [];
    check(
      isPlainObj && entries.length > 0,
      "review-models.json must contain a non-empty 'models' object"
    );
    for (const [slug, family] of entries) {
      check(
        typeof slug === "string" && slug.trim().length > 0 && typeof family === "string" && family.trim().length > 0,
        `review-models.json entry '${slug}' must map to a non-empty family string`
      );
    }
  } catch (err) {
    errors.push(`Failed to parse .github/review-models.json: ${err.message}`);
  }
}

// Check key doc invariants
if (existsSync(resolve(root, "README.md"))) {
  const readme = readFileSync(resolve(root, "README.md"), "utf8");
  check(readme.includes("tanduna.com"), "README.md must link to tanduna.com");
  check(readme.includes("AGPL-3.0"), "README.md must mention AGPL-3.0");
}
if (existsSync(resolve(root, "ROADMAP.md"))) {
  const roadmap = readFileSync(resolve(root, "ROADMAP.md"), "utf8");
  check(roadmap.toLowerCase().includes("12-month vision"), "ROADMAP.md must define the 12-month vision");
  for (const q of ["Q1", "Q2", "Q3", "Q4"]) {
    check(roadmap.includes(q), `ROADMAP.md must include quarter ${q}`);
  }
  for (const w of ["W1", "W2", "W3", "W4", "W5", "W6"]) {
    check(roadmap.includes(w), `ROADMAP.md must include milestone ${w}`);
  }
}
if (existsSync(resolve(root, "AGENTS.md"))) {
  const agents = readFileSync(resolve(root, "AGENTS.md"), "utf8");
  check(agents.includes("TypeScript"), "AGENTS.md must state the TypeScript/Node stack");
  check(
    agents.includes("2026-12-08-context-harbor-context-harbor-north-star-e30264"),
    "AGENTS.md must cite recorded owner decisions"
  );
}

if (errors.length > 0) {
  console.error("Repository validation FAILED:");
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}

console.log("Repository validation PASSED.");
