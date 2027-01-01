# @p10i/rnd

Build a research project that another person or agent can pick up from its Markdown files. Describe the objective, keep the evidence and methods together, and save findings as dated snapshots. The [research skill](skills/rnd/SKILL.md) helps choose a method for the question.

## Try the starter

With Node.js 22.15 or newer:

```sh
npm install -g @p10i/rnd
rnd init study
cd study
```

Describe your objective in `README.md`. Create `Requests/Comparison.md`:

```md
# Compare two observations

The median fell from 52 ms to 38 ms. How large was the change?
What would we need to know before attributing it to the intervention?
```

`rnd inspect` lists new, current and changed questions without starting a worker. For research, configure a trusted ACP worker. This example uses an authenticated OpenCode installation on a Unix host:

```sh
export CONTRACTOR_ACP_CONNECTION="$(node -p 'JSON.stringify({command:"opencode",args:["acp","--pure"],env:{HOME:process.env.HOME}})')"
rnd research
rnd inspect Comparison.md
```

Read the result in `Findings/Comparison/`. Add another question or change the observations and run `rnd research` again. It processes direct `Requests/*.md` files in filename order, reusing current findings. A failure stops the pass and preserves earlier results.

Use `rnd research Comparison.md --fresh` for an independent pass. Select an advertised model with `--model` and set the per-worker timeout with `--timeout-ms` (default 180000). Changing these options alone does not invalidate a finding.

## Declare evidence

To track evidence separately, put measurements in `Sources/Results.md` and append this final section to the request:

```md
## Sources

| Document |
| --- |
| Sources/Results.md |
```

Use plain project-relative paths with forward slashes. To cite another project's file, set `RND_LIBRARIES` on the host, for example `{"lab":"/absolute/path/to/lab"}`, and add `lab:Notes/Trial.md` as a row. Files must be `.md`, `.txt` or `.md.template`. Hidden components, traversal and symbolic links below the root are rejected.

The starter compares the latest finding's `rndRevision` with a digest of the request, processor, contract, finding template and directly declared files. It rechecks those inputs before writing a new finding. Avoid concurrent edits: this check and publication are separate operations. A current finding means the tracked inputs match. Review its reasoning yourself. Links, live web pages and indirect dependencies are not monitored. Keep source history in version control if you need to recover earlier evidence.

## From research to product

When a decision is ready to implement, write a brief such as `Goal.md`. Use the same optional `## Sources` table to select exact findings, the product's own instructions and acceptance cases. A brief can live in any Developer workspace, including a product with no research starter.

Choose two trusted Contractor contracts. Each receives `desired` (string) and `receipt` (object). Up implements the change; Down compensates for it. These are project-specific: the builder must supply them. See the [Migrate format](https://github.com/piontkovsk11andre1/migrate#readme). To use a Git recovery table instead, edit the draft before application.

```sh
rnd propose Goal.md Migrations/Create.md --up Contracts/Up.md --down Contracts/Down.md
```

Those contract paths are the defaults. Paths on the command line are workspace-relative. The proposed migration links the actions relative to itself. The worker supplies prose for the outcome, verification and reversal. It receives full snapshots of the brief, sources and two contracts in an empty working directory. Only share material suitable for the provider. A working directory does not sandbox a worker.

Review the new Markdown file before proceeding. `propose` validates the contract documents, rechecks input revisions before writing, and refuses to overwrite a migration. It does not run either action. Inspect contract parameter compatibility and effects yourself. The input hashes record the proposal's basis; recheck for drift before applying. Migrate fingerprints the reviewed migration and linked contracts at application, not arbitrary external inputs.

```sh
rnd up Migrations/Create.md Creation.json
# Build the product as its own instructions specify, then check the original goal.
rnd test Acceptance.md
# To reverse the change with its original receipt:
rnd down Migrations/Create.md Creation.json
```

Use a fresh receipt path outside managed repositories for every application. Inspect an interrupted receipt and the actual project before taking further action. `up`, `down` and `test` are the Migrate and Tester commands, also exposed on the connected MCP server. Run this catalog only with trusted clients, contracts and suites.

For a handoff, copy just the resulting product. Give a fresh builder a new objective and see whether it can make and verify a change without the research workspace. The [builder skill](skills/rnd/SKILL.md) describes the review loop.

## Adapt the method

Edit [the processor](starter/Processors/Research.md), [worker contract](starter/Contracts/Investigate.md) and [do-md writer](starter/Templates/Finding.md.template) in your project. Keep their paths, parameter interfaces and `rndRevision` for `inspect` and `research`. For other workflows, use the connected Developer commands directly. For example, an experiment can produce measurements for a separate review processor.

`rnd interpret "What evidence would distinguish the explanations?" --preview` previews Agent intake through the routes in `AGENTS.md`. Omit `--preview` to create requests. Run research separately when ready.

`rnd --cwd /absolute/path/to/study --mcp` starts a stdio server. It exposes `rnd://skill`, the `plan_research` prompt with `objective`, and the [Rundown catalog](sources/commands.md). Use `status` and `pause` on that same server to manage active work. A new session can resume from the documents with `inspect` and `research`.

Run only trusted projects: processors, contracts and templates can execute code. The worker receives the question and full declared evidence. Grant access only to material suitable for that worker and provider.
