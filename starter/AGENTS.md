# Research workspace

Read the project README to understand its objective and methodology. Intake creates questions; the builder decides when to investigate them.

## Processors

| Name | Processor | Destination |
| --- | --- | --- |
| Research | [Research request](Processors/Research.md) | Requests |

Give each independently answerable question a descriptive filename and a Markdown title. Explain what the answer should help decide, relevant constraints, and any verification needed. Preserve user-provided details. A single question is sufficient when the objective is narrow.

When the user explicitly supplies local evidence paths, include a final `## Sources` section with a one-column `Document` table of project-relative paths. Never invent paths. Reference documents in another configured library as `alias:path/to/document.md`. Keep URLs in prose and distinguish unexamined references from verified evidence.
