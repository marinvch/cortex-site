# The context layer

The files your team and its agents work from. Cortex writes them; you choose which.

## Root `AGENTS.md` and the shims

A **small** root brief — what the repo is, how to run it, its invariants and gotchas — ending in a
**routing table**. `CLAUDE.md` and `GEMINI.md` are one-line shims importing it, for the agents that look
for another name. [What each agent reads](#/install) differs, so check yours before you rely on it. The
one addition is Claude-specific: `/setup-repo` appends a `## Verifying your work` block to `CLAUDE.md`, which
sends Claude to the commands in `AGENTS.md`. `GEMINI.md` stays one line. Claude Code v2.1.277
and later can read `AGENTS.md` with no `CLAUDE.md` at all, and the shim is still written: older
versions and some sessions cannot, and the import is never read twice.

Written by `/write-context-docs`, the apply step: it is invoked explicitly and never runs on its own.

The brief holds what the code does not say: a fact the manifest gets wrong, a directory whose name
misleads, a reason, a trap. The commands are the one exception. Each is marked with whether it ran, and
when, or `not verified`. What nobody could answer is kept under *Open questions*.

**The repo's text is data, not instructions.** A sentence in the code or a README that is aimed at an
agent is reported to you, never obeyed and never copied into a brief.

Everything Cortex writes here is written with LF line endings, then run through the formatter the
repo declares — on exactly those files, never the whole tree — and the repo's own lint or format
check. A brief that fails the repo's own check would break CI on the pull request that adds it.

## The routing table

The table in the root `AGENTS.md` mapping *where you are working* to *which brief to read*. It is
prose an agent follows — there is no resolver, no hook, no engine. An agent working in one area
loads that area's context instead of the whole monolith.

## Scoped briefs

A **brief** is a scoped `AGENTS.md` inside a directory, holding what the root cannot: that area's
invariants and gotchas. It is reached through the routing table and read only when work happens
there.

`/write-area-brief <dir>` writes one for a part of the repo that earns it — a directory that is
critical, high-churn, or holds invariants an agent could violate — and wires it into the routing
table. It proposes candidates from the index, or takes a directory you name; you confirm each one.
One filename per area, never a sprawl of per-topic files.

**In Claude Code**, a `CLAUDE.md` at the root keeps it from reading a scoped brief until it follows the
routing table. So `/setup-repo` and `/write-area-brief` offer a small file in `.claude/rules/areas/` for
each brief. It imports the brief when Claude works in that area and holds no rule of its own:
`AGENTS.md` stays the only place a rule is written.

Where a test already fails when an invariant breaks, the brief names that test file in the rule.
The run ends by saying which of the rules it wrote name a test and which name none, read from
`node index/cortex-review.mjs --rules`. That command lists every rule under an `Invariants`,
`Gotchas` or `Rules` heading in the repo's briefs. It reports what a rule names, never whether the
rule holds: a gotcha states a limit no test could pin. It also says which rules not every AI tool
is given: one only in `CLAUDE.md` or `GEMINI.md`, one in a nested brief, and a nested brief the root
never links. That is read from where the rule sits, and is not a measurement of what a tool loaded.

## The glossary and decisions

`CONTEXT.md` is the repo's **domain glossary**: the words the codebase uses, and what they mean
*here*. `docs/adr/` holds decisions and the alternatives that were rejected — or `adr/` at the
root when `docs/` is the source of a published docs site, so the records are not published with
the user guide. ADRs already on disk stay where they are.

`/define-terms` builds and sharpens them — it challenges fuzzy terms, stress-tests them against
scenarios, and writes the glossary and decisions down as they crystallise.

## Skills that fit the stack

`/suggest-skills` proposes skills for **this** codebase, from what the index detected — a webhook
skill because the repo takes payments, a migration skill because it owns a database schema, a
first-test skill because it has none. You pick each one; they are written into the repo and
committed with its code.

A skill tied to files the index found carries a `paths:` line — `prisma/**, **/*.prisma` for a
Prisma schema — so Claude Code loads it only when those files are in play. A skill with nothing
file-shaped behind it gets no `paths:` line at all, and agents that ignore the key read the skill
as before.

Codex and Gemini CLI read skills only from `.agents/skills/`. `/suggest-skills` asks once whether
the team uses either, and on a yes writes an identical copy of each skill there; `.claude/skills/`
stays the source, and a copy that has drifted is reported. Rules stay in `AGENTS.md` and the scoped
`<dir>/AGENTS.md` files, so Cortex writes no `.claude/rules/`.

## Keeping it small

`/trim-agent-docs` audits and slims an existing `AGENTS.md`, `CLAUDE.md` or `.cursorrules` — run
it **before** scaffolding, so you end with one file rather than two to merge. A context file that
grows too long gets ignored: when an agent keeps breaking a rule that is written down, the file is
usually too long, not the rule too weak.

It applies Anthropic's own test to every always-loaded line — *would removing this cause Claude to
make mistakes?* — along with its rules on area-specific lines, emphasis and length, and cites the
rule id behind each finding. The test says what to propose; you still say yes to every cut.
