# Context Harbor roadmap

This is a public planning repository. There is no product implementation or playable build yet. The image is an AI-generated vision reference, not a screenshot. All waves and tasks are proposed; no completed work, community approval or funding is implied.

The order reflects dependencies, not calendar commitments. Each wave advances only when its stated outcome is demonstrated and a maintainer accepts the next scope. Capacity targets are hypotheses to test.

## W1 — A context model people can inspect

Define ownership, provenance and conflict before adding connectors.

- **W1-T1: Specify facts, events and sharing projections.** Design typed context records with source, time, scope, expiry and correction history.
- **W1-T2: Build conflict and deletion fixtures.** Create synthetic cases covering outdated facts, disagreement, revocation and copied information.

## W2 — A useful local archive

Make selected context readable and correctable.

- **W2-T1: Import approved files with source lineage.** Implement a bounded local file importer without automatic device-wide discovery.
- **W2-T2: Build inspect, correct and export flows.** Let a person review, amend and export the archive in an open format.

## W3 — Two assistants, one scoped context

Prove portability with permissions.

- **W3-T1: Serve context to two client integrations.** Implement a provider-neutral projection API and two bounded reference integrations.
- **W3-T2: Enforce revocation and expiry.** Apply time limits and explicit revocation to future context access.

## W4 — Teams without context leakage

Introduce collaboration and recovery.

- **W4-T1: Model team ownership and departure.** Define shared context, personal context and what changes when someone leaves a team.
- **W4-T2: Resolve concurrent edits and stale sources.** Implement deterministic conflict presentation and refresh behavior.

## W5 — An ecosystem of trustworthy adapters

Make integrations auditable and maintainable.

- **W5-T1: Publish the adapter conformance kit.** Provide sample adapters and fixtures for permissions, lineage and deletion semantics.
- **W5-T2: Add encrypted backup and restore design.** Implement a bounded recovery path with explicit key ownership and threat assumptions.

## W6 — Earn routine use

Validate usefulness, privacy and operating burden.

- **W6-T1: Run multi-tool user pilots.** Observe users completing real, consented workflows across two assistants.
- **W6-T2: Measure context quality and maintenance cost.** Evaluate stale retrieval, irrelevant context, local resource use and connector failures.

See [TASKS.md](TASKS.md) for observable acceptance criteria.
