# Context Harbor: proposed work packages

These are planning briefs. No task is complete or approved for automatic execution. Before implementation, maintainers must publish a scoped task revision with the actual repository, paths, tools and validation commands.

## W1-T1 — Specify facts, events and sharing projections

**Wave:** W1 · **Status:** Planned · **Prerequisites:** None; begin with maintainer scope review

Design typed context records with source, time, scope, expiry and correction history.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- Examples distinguish a stated preference, sourced fact and uncertain inference.
- A user-facing walkthrough shows what each of two assistants would receive and why.

## W1-T2 — Build conflict and deletion fixtures

**Wave:** W1 · **Status:** Planned · **Prerequisites:** W1-T1

Create synthetic cases covering outdated facts, disagreement, revocation and copied information.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- Each fixture has an expected visible result and an explicit unknown where certainty is impossible.
- The deletion contract distinguishes local removal, future access and third-party copies.

## W2-T1 — Import approved files with source lineage

**Wave:** W2 · **Status:** Planned · **Prerequisites:** W1-T1, W1-T2

Implement a bounded local file importer without automatic device-wide discovery.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- Every extracted record links to its original location and import time.
- Unsupported or failed imports leave existing records intact and show a useful error.

## W2-T2 — Build inspect, correct and export flows

**Wave:** W2 · **Status:** Planned · **Prerequisites:** W1-T1, W1-T2

Let a person review, amend and export the archive in an open format.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- A correction preserves the distinction between original evidence and user amendment.
- An exported archive reopens without losing lineage or sharing metadata.

## W3-T1 — Serve context to two client integrations

**Wave:** W3 · **Status:** Planned · **Prerequisites:** W2-T1, W2-T2

Implement a provider-neutral projection API and two bounded reference integrations.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- Both clients receive equivalent permitted facts in a documented fixture.
- A client cannot enumerate facts outside its scope.

## W3-T2 — Enforce revocation and expiry

**Wave:** W3 · **Status:** Planned · **Prerequisites:** W2-T1, W2-T2

Apply time limits and explicit revocation to future context access.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- Expired and revoked grants fail even with cached client identifiers.
- The UI explains that previously delivered data may remain with the recipient.

## W4-T1 — Model team ownership and departure

**Wave:** W4 · **Status:** Planned · **Prerequisites:** W3-T1, W3-T2

Define shared context, personal context and what changes when someone leaves a team.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- Tests cover cross-team access, departed users and private corrections.
- People can see which organization owns a record before contributing it.

## W4-T2 — Resolve concurrent edits and stale sources

**Wave:** W4 · **Status:** Planned · **Prerequisites:** W3-T1, W3-T2

Implement deterministic conflict presentation and refresh behavior.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- Conflicting edits are visible rather than silently overwritten.
- Refreshing a removed or changed source updates dependent context without inventing certainty.

## W5-T1 — Publish the adapter conformance kit

**Wave:** W5 · **Status:** Planned · **Prerequisites:** W4-T1, W4-T2

Provide sample adapters and fixtures for permissions, lineage and deletion semantics.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- A third-party adapter can run the kit independently.
- Deliberately overbroad or provenance-free adapters fail the relevant checks.

## W5-T2 — Add encrypted backup and restore design

**Wave:** W5 · **Status:** Planned · **Prerequisites:** W4-T1, W4-T2

Implement a bounded recovery path with explicit key ownership and threat assumptions.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- A backup restores records and grants without exposing unrelated workspace context.
- Loss of a recovery key and compromise of a client are documented limitations.

## W6-T1 — Run multi-tool user pilots

**Wave:** W6 · **Status:** Planned · **Prerequisites:** W5-T1, W5-T2

Observe users completing real, consented workflows across two assistants.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- Compare repeated explanation effort and correction burden against their prior workflow.
- Publish anonymized failure themes and changes without claiming perfect memory.

## W6-T2 — Measure context quality and maintenance cost

**Wave:** W6 · **Status:** Planned · **Prerequisites:** W5-T1, W5-T2

Evaluate stale retrieval, irrelevant context, local resource use and connector failures.

Start only after the listed prerequisites and scope are accepted by a maintainer. Work in the project's own repository. Document assumptions, unresolved questions and reproducible evidence. This is a proposed work package, not a claim that the implementation already exists.

Acceptance criteria:

- Results separate retrieval quality from model answer quality.
- Set supported source and archive limits using measured performance.
