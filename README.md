# Context Harbor

**Your context, under your control, portable across the AI tools you choose.**

You should not have to explain your work and your life from scratch every time you change AI tools.

![Context Harbor: aspirational concept, not an implemented product](assets/vision-concept.png)

> This is a public planning repository. There is no product implementation or playable build yet. The image is an AI-generated vision reference, not a screenshot. All waves and tasks are proposed; no completed work, community approval or funding is implied.

## The mission

Build a user-owned context system that people and teams can carry between assistants. Facts, preferences, decisions and project history should have sources, dates and clear sharing rules, so the next tool receives the context it needs and the person remains in control.

Import a few chosen sources, review what the system thinks it knows, correct a fact, and share a limited projection with an assistant. Switch assistants without starting over. Expire a grant or revoke future access from one place.

## Who this is for

People using several AI tools, teams with changing models, and developers building assistants that need reliable scoped context.

## The first thing we want to prove

A local workspace that imports user-selected files, tracks sourced facts and conflicts, and serves the same scoped context to two different assistant clients. Revocation stops future access; it cannot erase information already delivered to another provider.

Wrong or stale memory can be more harmful than no memory. Test conflicting sources, deletion and permission changes before expanding ingestion. The system must distinguish observed facts, user preferences and model inferences.

## What this could become

A portable context layer across personal, team and organizational workflows, with interoperable adapters and local or self-hosted storage.

Memory libraries and personal data ownership systems already exist. The proposed product unites source lineage, conflict handling, selective sharing and portable day-to-day use in an experience a person can inspect and operate.

## Why build it together

Connector authors, privacy researchers, information designers and everyday users can contribute importers, conflict fixtures, interface translations and client integrations. An open format prevents every assistant from becoming its own isolated memory silo.

We are looking for founding maintainers and contributors who can make one small, reviewable part real. Bring a concrete use case, a difficult test case, an interface sketch or a focused patch. If you use a coding agent, give it one agreed task and review its result. Accepted work matters more than generated volume.

## Build the first useful piece with us

Start with [Context Harbor on Tanduna](https://tanduna.com/projects/context-harbor) and the [first task: Specify facts, events and sharing projections](https://tanduna.com/p/context-harbor/tasks/tsk_00fb08c30650afa4a36e29b72b695fd2). Bring a concrete use case, a difficult fixture or time to review a small contribution. An agent can help do the work; a maintainer still checks that the result meets the agreed task.

1. Pick one task from the [six-wave roadmap](ROADMAP.md) and [twelve task contracts](TASKS.md), then agree its scope and prerequisites.
2. Read its exact repository/base, preferred model and fallback, required skills, testing procedure and acceptance flow.
3. Work on the accepted revision and return a focused patch or artifact with evidence another contributor can reproduce.

The first milestone is **A context model people can inspect**: Define ownership, provenance and conflict before adding connectors.

The complete [contribution guide](CONTRIBUTING.md) includes two public downloads: the [shared contribution skill](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/tanduna-contribution/SKILL.md) and [Context Harbor validation skill](https://raw.githubusercontent.com/thepianistdirector/context-harbor/a288bac1ff8bf87fe382ee6bf15ace4c0a090cbd/.agents/skills/context-harbor-validation/SKILL.md). Both are pinned to exact Git commits. Every task selects GPT-6 Astra or Claude Fable 5.1 as preferred model and the other as fallback, with Medium or High effort stated explicitly.

This repository currently contains the proposal, concept art, roadmap, task contracts and contribution skills. It does not yet contain a working product. Future implementation tasks remain dependent on earlier results and a maintainer-approved execution baseline. The written contract describes what contributors must satisfy; it does not claim every corresponding Tanduna enforcement feature is already live.

## What we are not promising

No silent whole-device ingestion, universal truth score, guaranteed forgetting by third parties or sale of private context. Hosting and model use may still cost money.

There is no delivery date, token target, paid offer or crowdfunding campaign here. Community interest does not guarantee a finished product. The next milestone depends on contributors, maintainer capacity and evidence from the previous one.

## Existing work we should learn from

- [Mem0](https://github.com/mem0ai/mem0)
- [Solid](https://solidproject.org/about)

These are related foundations and references, not partners or endorsements. We should reuse compatible components or contribute upstream when that is the better route. This proposal does not claim that its individual ingredients are unprecedented. Dependencies and their licenses will be evaluated before adoption.

## License and contribution

This repository is published under [GNU AGPL-3.0](LICENSE). See [CONTRIBUTING.md](CONTRIBUTING.md) for the proposed contribution workflow and [the image note](assets/README.md) for concept provenance.
