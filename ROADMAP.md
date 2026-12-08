# Context Harbor Roadmap

## What changes for people

Today, every AI assistant keeps its own memory of you, locked inside its vendor's product. When you switch from one assistant to another, you start over and explain your work, preferences and decisions again. Or you hand your private context to a black box you cannot inspect, correct or take back.

Context Harbor keeps that context on your own computer, in an archive you can read. Every item says where it came from. You decide which slice each assistant may see, and you can cut an assistant off at any moment. Context should belong to the person and the team who created it: portable like Git for code, and under your own key like SSH for identity.

## 12-Month Vision

**Within 12 months, anyone who works with several AI assistants can connect a new one to their own sourced, permissioned context in under 60 seconds. They can see what it received and revoke it with one command, without locking themselves into any vendor.** *(owner: `2026-12-08-context-harbor-context-harbor-north-star-e30264`, `2026-12-08-context-harbor-context-harbor-ambition-direct-72710d`)*

What must be true by then:

1. **Setup in under 60 seconds.** One local command-line tool and server (`harbor`) works with Claude Code, Codex, Cursor and any client that speaks MCP or HTTP. Answers come back in under 50 ms.
2. **Honesty about knowledge.** Every record is either a stated preference, a sourced fact or an uncertain inference, and the three are never mixed. Conflicts stay visible until the user settles them, and when a source file changes, the records taken from it are flagged.
3. **An open standard.** Open JSON Schemas, an open archive format, and an **Adapter Conformance Kit** that third-party importers and assistant bridges run in their own CI.
4. **Proof at daily scale.** Answers in under 50 ms over 50,000 local records, encrypted backup and sync that the user owns (no hosted service), and published benchmarks.

## Where things stand (2026-12-08)

The typed context model, strict TypeScript workspace, CI, threat boundaries and contributor quests are on `main`. The command-line tool and the servers do not exist yet: they are the quests below. Live progress is in [`PROGRESS.md`](PROGRESS.md).

---

## Next 3 months (2026-12-08 → 2027-03-07): from a typed model to version 0.1

The goal of the quarter is the **v0.1 proof** *(owner: `2026-12-08-context-harbor-context-harbor-first-release-48c1d1`)*. By then a person can import files they choose, see and correct what was imported, and connect two different assistants to exactly the same permissioned context. Revoking one cuts it off on every connection at once, while the other keeps working.

**Month 1 (Dec 8 → Jan 7): rules and a home on disk.** Wave 1 pins down the rules for conflicts, deletion and sharing in tests and open schemas, and writes the threat model and the first setup guides. Wave 2 gives the archive a safe home on disk: atomic writes, version checks, a write lock and stable fingerprints. Wave 3 starts the importers, which read only the files you name and change nothing when an import fails.

**Month 2 (Jan 8 → Feb 7): you are in control.** Wave 3 finishes the importers: Markdown, JSON, plain text and repository agent instructions. Wave 4 ships the `harbor` command, so you can see what is stored, compare conflicting sources, correct a record without losing the original, and forget a record honestly. Wave 5 adds sharing grants: one grant per assistant, a preview of exactly what it would receive, expiry, revocation and a log of every delivery.

**Month 3 (Feb 8 → Mar 7): two assistants, one context, then version 0.1.** Wave 6 serves context to assistants over MCP and over local HTTP from a single projection service, with per-assistant tokens and a test proving that both connections serve identical context. Wave 7 makes it ready for strangers: open export and verified restore, a check for stale sources, an end-to-end test of the whole journey, a 60-second quickstart, a latency benchmark and the 0.1.0 package.

| Wave | Dates | Name | What is true when it is done | Quests |
|---|---|---|---|---|
| 1 | Dec 8 – Dec 13 | Foundation-ready | The rules for conflicts, deletion and sharing are pinned down by tests, open schemas, a threat model and setup guides. | `CH-Q02`, `CH-Q03`, `CH-Q11`, `CH-Q12` |
| 2 | Dec 14 – Dec 23 | A safe home on disk | Context can be saved to and read back from one folder on your machine, atomically, with stable IDs and content hashes. | `CH-Q13` – `CH-Q17` |
| 3 | Dec 28 – Jan 8 | Bring in only the files you choose | You can import the Markdown, JSON, text and AGENTS.md files you name; every record points to its exact source location; a bad file never damages what is stored. | `CH-Q18` – `CH-Q23` |
| 4 | Jan 11 – Jan 22 | See and fix what it knows | From the terminal you can list what is stored, see conflicts, correct a record without losing the original, and delete locally with an honest message. | `CH-Q24` – `CH-Q30` |
| 5 | Jan 25 – Feb 5 | Decide who sees what | You can give each assistant its own grant, preview what it would receive, revoke it or let it expire, and every delivery is logged. | `CH-Q31` – `CH-Q35` |
| 6 | Feb 8 – Feb 19 | Two assistants, one context | Two assistants, one over MCP and one over local HTTP, receive the same permissioned context; revoking one cuts it off on every connection while the other keeps working. | `CH-Q36` – `CH-Q41` |
| 7 | Feb 22 – Mar 5 | Version 0.1 for strangers | A newcomer can install, follow a 60-second quickstart, export and restore an archive, check for stale sources and read measured latency. | `CH-Q42` – `CH-Q48` |

All 40 quests of the quarter, with dependencies, allowed paths and acceptance criteria, are in [`tanduna/quests.json`](tanduna/quests.json) and claimable on [Tanduna](https://tanduna.com/p/context-harbor).

---

## 12 months: quarter by quarter

### Q1 (Dec → Mar): version 0.1, two assistants and one context
The model, archive, importers, the `harbor` command and both servers ship (waves 1–7 above). **At the end of Q1 you can** import only the files you choose, see where every item came from, correct mistakes without losing evidence, and connect two different assistants to the same scoped context, then revoke one and watch it be refused. Today no tool lets you do that across vendors.

### Q2 (Mar → Jun): a daily driver
Ready-made 60-second setups for Claude Code, Codex, Cursor and other MCP or HTTP clients. Opt-in importers for Git history and decision records, Markdown vaults, issue trackers and exported chat archives. Automatic detection when source files drift, fast local search that keeps the lineage of every result, a local review queue where you approve or reject inferences a model proposes, and per-session audit views. **At the end of Q2 you can** switch your main coding agent mid-week without re-explaining anything, see exactly what each agent received in a session, and catch stale assumptions when your repository changes.

### Q3 (Jun → Sep): teams without leaks, and trusted adapters
Personal and team archives with clear ownership, offboarding a person or a tool in one command, deterministic handling of concurrent edits, the public **Adapter Conformance Kit**, end-to-end encrypted backup with recovery bundles, sync through Git or peer to peer with no hosted service, and signed grants with verifiable revocation receipts. **At the end of Q3 you can** share a team's architecture decisions and conventions with every teammate's agents while personal context stays private, offboard a contractor in one command, and install community adapters that have passed automated conformance checks.

### Q4 (Sep → Dec): an open standard with proof
**Context Harbor Standard v1.0** freezes the record format, the projection protocol, grant and revocation semantics and the archive bundle. SDKs for TypeScript, Python and Rust pass the same conformance suite, a public benchmark suite runs at 50,000+ records, and consented pilot studies measure how much less time people spend repeating and correcting context. **At the end of Q4 you can** treat AI assistants as interchangeable tools plugged into one permanent, auditable, encrypted memory you own, backed by an open standard and published evidence.

### Milestones

| Milestone | Quarter | Observable outcome |
|---|---|---|
| **W1 — Inspectable context model** | Q1 | Typed records, open schemas, conflict and deletion fixtures and the threat model pass their checks. |
| **W2 — Useful local archive and CLI** | Q1 | Atomic archive, bounded importers, inspect, correct, forget and conflicts work end to end. |
| **W3 — Two assistants, one scoped context (v0.1)** | Q1 | Grants, MCP and HTTP servers serve identical scoped context, block enumeration, enforce revocation, and the 0.1 package ships. |
| **W4 — Freshness, auditability and teams** | Q2–Q3 | Drift detection, session audit views, personal and team ownership, concurrent-edit handling. |
| **W5 — Trusted adapters and encrypted recovery** | Q3 | The Adapter Conformance Kit rejects overbroad or lineage-free adapters; encrypted backup and restore keep grants and lineage. |
| **W6 — Open Standard 1.0 and proof of daily use** | Q4 | Frozen v1.0 spec, SDKs in three languages, 50k-record benchmarks, published pilot results. |

---

## 3 years (end of 2029): the way assistants receive context

Context Harbor is the ordinary way AI assistants receive personal and team context, much as Git is the ordinary way code moves between people. Major assistants and agent frameworks ship conformant connectors, proven by the conformance kit rather than by our word. People carry one archive across tools, devices and jobs, synced end to end between their own devices. Open-source projects and companies publish **context packs** (conventions, architecture decisions, runbooks) that any contributor's agent loads under a scoped grant on day one and loses on the day they leave. At least three independent implementations exist, and an open working group governs the standard. Benchmarks published every year show how much repeated explanation and stale-memory error it removes.

## 5 years (end of 2031): your AI memory is yours, everywhere

Switching AI provider is as uneventful as switching web browser: nothing is lost, and nothing goes along that you did not choose. Every person and team holds an auditable record of what each AI system was told about them, when and why. That makes privacy rights practical: you can show what was shared, revoke it and prove the revocation. Organisations bring a new colleague's agents up to speed in minutes and offboard them cleanly. Model providers compete on how well they reason, because no one is held hostage by their memory. Context Harbor's records, grants and receipts are the open, boring infrastructure underneath.

---

## Who we build for first

Developers and power users who switch between several AI assistants and coding agents every day and are tired of repeating themselves, along with the open-source contributors who build importers, fixtures, formatters and client bridges. *(owner: `2026-12-08-context-harbor-context-harbor-first-users-e4ad4b`)*

## Out of scope (year 1)

- No hosted multi-tenant cloud that stores user context on someone else's servers.
- No automatic whole-device scanning or silent background watching.
- No opaque retrieval or embeddings without verifiable source lineage.
- No false promise of erasing data already sent to a third-party model provider. *(owner: `2026-12-08-context-harbor-context-harbor-out-of-scope-f82519`)*
