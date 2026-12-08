# Context Harbor Roadmap

## Purpose: End AI Memory Lock-In Forever

Today, every AI lab traps your life's work, coding conventions, architectural judgments, preferences, and project history inside its own opaque memory silo. Every time a better model drops — or you move between Claude Code, Codex, Cursor, ChatGPT, and local models — you either start over like a stranger or surrender your private context to a black box you cannot inspect, audit, correct, or revoke.

**Context Harbor exists to break that lock-in permanently.** Context should belong to the person and team who created it — portable like Git for code and sovereign like SSH keys for identity.

## 12-Month Vision (Bold Target)

**Within 12 months, any developer or power user can install a brand-new AI assistant or coding agent and have it know their exact work, preferences, decisions, and boundaries in under 60 seconds — with cryptographic-grade source lineage, zero vendor lock-in, zero silent surveillance, and one-command kill-switch revocation across every tool on their machine.** *(owner: `2026-12-08-context-harbor-context-harbor-north-star-e30264`, `2026-12-08-context-harbor-context-harbor-ambition-direct-72710d`)*

In a world where Context Harbor wins:
- **AI tools become interchangeable:** Switching models or coding agents mid-project takes seconds, not weeks of re-prompting.
- **Memory is auditable, never mystical:** Every fact an assistant sees traces to a file, commit, decision, or explicit user amendment — never an unexplained truth score or silent hallucination.
- **Sharing is sharp and honest:** Each assistant sees only its granted scope, you see an exact audit log of what left your machine, and revoking a tool cuts off future access instantly while stating plainly that previously delivered bytes cannot be magically erased from a third party.
- **Teams collaborate without leaking private context:** Shared architectural memory moves seamlessly across a team's agents while personal context stays private and offboarding a member or tool takes one command.

### What Must Be True to Hit This Vision

1. **Under-60-second setup:** One local CLI + MCP/HTTP runtime (`harbor`) connects cleanly to Claude Code, Codex, Cursor, and any MCP/HTTP client with sub-50ms local projection queries.
2. **Zero-compromise epistemic honesty:** Every record separates `stated_preference`, `sourced_fact`, and `uncertain_inference`; conflicts stay visible until resolved; source drift is detected automatically.
3. **Interoperable open standard:** Draft 2020-12 JSON Schemas, portable open-format archives, and an automated **Adapter Conformance Kit** that third-party importers and assistant bridges run in CI.
4. **Proven at daily scale:** Sub-50ms projections over 50,000+ local records, encrypted user-owned backup and Git/peer sync (with zero multi-tenant SaaS), and published empirical benchmarks proving less repeated prompting and fewer stale-memory errors.

## Who We Build For First

Developers and power users who alternate between multiple AI assistants and coding agents daily and are tired of repeating context — alongside open-source contributors building importers, fixtures, formatters, and client bridges. *(owner: `2026-12-08-context-harbor-context-harbor-first-users-e4ad4b`)*

## Explicitly Out of Scope (Year 1)

- No hosted multi-tenant SaaS cloud storing user context on someone else's servers.
- No automatic whole-device scanning or silent background surveillance.
- No opaque RAG/vector black boxes without verifiable source lineage.
- No false promise of erasing data already transmitted to a third-party model provider. *(owner: `2026-12-08-context-harbor-context-harbor-out-of-scope-f82519`)*

---

## 12-Month Quarterly Arc (What Ships & What Users Can Do)

### Q1 (Months 1–3) — Foundations & v0.1 Portable Dual-Client Proof (W1–W3)
**What ships:**
- Typed epistemic context model (`stated_preference`, `sourced_fact`, `uncertain_inference`), draft 2020-12 JSON Schemas, and deterministic conflict/staleness/deletion evaluator.
- Atomic local archive store + bounded explicit-path importers (Markdown, JSON, text, repo `AGENTS.md`/ADRs) with SHA-256 content lineage.
- Full local CLI (`import`, `inspect`, `diff`, `correct`, `grant`, `revoke`, `export`, `reopen`) with non-destructive correction history and conflict-diff views.
- Localhost HTTP projection API (`127.0.0.1`) + native **MCP stdio server** backed by the exact same projection engine, enforcing scope isolation, expiry, and revocation.

**What a user can do at the end of Q1 (v0.1 proof target):** *(owner: `2026-12-08-context-harbor-context-harbor-first-release-48c1d1`)*
- Import chosen local files with verifiable lineage, inspect conflicts, amend facts without destroying original evidence, and connect **two distinct AI assistants** (e.g., an MCP client and a local HTTP client) to the exact same permissioned context — then revoke or expire a grant and verify immediate future-access refusal.

### Q2 (Months 4–6) — Daily-Driver Developer Ecosystem & Live Auditability (W3–W4)
**What ships:**
- Turnkey 60-second setup presets for Claude Code, Codex, Cursor, Windsurf, and OpenAI/Anthropic-compatible local clients.
- Opt-in bounded importers for Git commit/ADR history, Obsidian/Markdown vaults, issue trackers, and exported chat archives.
- Source-file staleness and drift detector: alerts when underlying files change or disappear without inventing certainty.
- Sub-50ms local indexing (deterministic full-text + provenance-anchored candidate retrieval that never hides source lineage) and a local-only (`127.0.0.1`) inspector & approval queue for reviewing model-proposed inferences before any assistant sees them.
- Per-session audit log ("what did this assistant actually receive and why?").

**What a user can do at the end of Q2:**
- Switch primary coding agents mid-week with under-60-second onboarding, inspect the exact records any agent saw during a session, catch stale assumptions when repo files change, and approve or reject candidate inferences before they enter their trusted archive.

### Q3 (Months 7–9) — Teams Without Context Leakage & Trustworthy Adapter Ecosystem (W4–W5)
**What ships:**
- Personal vs. organization-owned vaults with explicit ownership boundaries and one-command member/tool offboarding rules.
- Deterministic concurrent-edit conflict presentation and merge semantics across team contributors.
- Public **Adapter Conformance Kit** (executable CI suite that third-party importers and client bridges run; deliberately overbroad or provenance-free adapters fail automatically).
- End-to-end encrypted local backup, portable recovery bundles with explicit key ownership and threat boundaries, and user-owned Git/peer sync (still zero hosted SaaS).
- Signed capability grants with scoped budgets and verifiable revocation receipts.

**What a user can do at the end of Q3:**
- Share team architecture decisions, coding standards, and incident runbooks across a team's AI agents while keeping personal context strictly isolated; offboard a contractor or retire a tool in one command; and adopt community adapters backed by automated conformance proofs.

### Q4 (Months 10–12) — Context Harbor Standard 1.0, Multi-Language SDKs & Benchmarks (W6)
**What ships:**
- Frozen **Context Harbor Standard v1.0** specification (record format, projection protocol, grant & revocation semantics, open archive bundle).
- Official lightweight SDKs in TypeScript, Python, and Rust passing the identical conformance suite.
- Public **Context Quality & Maintenance Benchmark Suite** separating retrieval precision from model answer quality, measuring stale-memory rates, conflict handling, and latency at 50,000+ records.
- Published, consented multi-tool developer pilot studies quantifying reduction in repeated explanation and correction overhead.

**What a user can do at the end of Q4:**
- Treat AI assistants as interchangeable tools plugged into one permanent, auditable, encrypted, user-owned memory layer — backed by an open standard, multi-language SDKs, and empirical proof.

---

## Dependency Milestones (W1–W6) & Contributor Quests

Every milestone advances only when its observable outcomes pass automated checks. Executable quests live in [`tanduna/quests.json`](tanduna/quests.json) and ladder directly up to Q1–Q4:

| Milestone | Quarter | Observable Outcome | Mapped Quests |
|---|---|---|---|
| **W1 — Inspectable Context Model** | Q1 | Typed epistemic records, JSON Schemas, two-assistant walkthrough, and deterministic conflict/deletion fixtures pass tests | `CH-Q01`, `CH-Q02`, `CH-Q03` |
| **W2 — Useful Local Archive & CLI** | Q1 | Atomic local store, bounded explicit-path importers, non-destructive corrections, conflict diff, and lossless export/reopen work end-to-end | `CH-Q04`, `CH-Q05`, `CH-Q06`, `CH-Q07` |
| **W3 — Two Assistants, One Scoped Context (v0.1)** | Q1 | Local HTTP API + MCP stdio server serve equivalent scoped context to two distinct clients, block out-of-scope enumeration, and enforce instant revocation/expiry | `CH-Q08`, `CH-Q11` |
| **W4 — Freshness, Auditability & Teams Without Leakage** | Q2–Q3 | Source drift/staleness detection, session audit logs, personal vs. team ownership boundaries, and deterministic concurrent conflict handling | `CH-Q09` + Q2/Q3 expansion quests |
| **W5 — Trustworthy Adapter Ecosystem & Encrypted Recovery** | Q3 | Independent Adapter Conformance Kit rejects overbroad/provenance-free adapters; threat model and encrypted backup/restore preserve grants and lineage | `CH-Q10`, `CH-Q12` + Q3 expansion quests |
| **W6 — Open Standard 1.0 & Routine Use Proof** | Q4 | Frozen v1.0 spec, multi-language SDKs, 50k-record benchmarks, and published consented multi-tool pilot metrics | Q4 benchmark & SDK quests |
