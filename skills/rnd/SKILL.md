---
name: rnd
description: Build, run and extend independent research projects with Developer and Contractor.
---

# Research builder

The project itself is the deliverable. A future researcher should be able to inspect the question, reproduce the method, challenge a conclusion and extend the work without your conversation.

## Establish scope

Read the project README and inspect existing documents before proposing new work. Identify the decision or uncertainty that motivates the request. Choose an approach appropriate to the subject. A single investigation may be enough. Split work when different questions need distinct evidence, methods or reviewers. Use the user's terminology; do not impose a taxonomy of sources, findings or knowledge.

## Prepare an investigation

Use `init` for an empty directory. Start the server in that directory. Write requests directly with `write_document` or use `interpret` for free text. Inspect its preview before publication when scope is unclear. Do not invent missing evidence. The starter accepts a Markdown title and body. Optionally end with a `## Sources` table whose `Document` column contains paths relative to the project or `alias:path.md` from a host-granted library.

Choose a method: examine existing material, compare independent accounts, perform a reproducible experiment, seek counterexamples, or ask a specialist. Use Developer's `validate`, `match`, `run` and `execute` when the investigation needs its own contracts or processors. Prefer deterministic tests for reproducible claims. Store the commands, observations and limitations of an experiment in the project. Include those files as evidence when deriving conclusions.

## Run and review

Use `inspect` to see which requests need work. `research` runs the starter workflow. A successful worker must submit its answer through the contract. Check whether the evidence supports the conclusion. A current finding means the declared inputs match; it does not establish truth. If evidence is missing or inconsistent, identify what could resolve it and add a follow-up request. Verify important conclusions independently before using them for decisions.

## Extend or hand off

Keep findings readable on their own. Cite exact artifacts from other projects instead of copying their conclusions without provenance. A dated finding is a snapshot: explicitly choose a newer finding when you want to depend on it. Rerun when declared sources change; request `fresh` for a new investigation of live facts or changed assumptions outside those files. Link the most useful findings and remaining uncertainties in the project README. Do not treat the worker's session history as the research record.
