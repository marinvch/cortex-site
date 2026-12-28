# What lands in your repo

Everything Cortex can write into a target repository, and whether it is committed:

```
AGENTS.md             small root brief + a routing table
CLAUDE.md GEMINI.md   shims — CLAUDE.md also carries "Verifying your work"
CONTEXT.md            the domain glossary
docs/adr/             decisions, created lazily (adr/ when docs/ is a published site)
<area>/AGENTS.md      scoped leaves, only where you accepted one
REVIEW.md             what a review of this repo checks
intent/               where a change starts: intent → spec → plan
.claude/              the verifier or the agent team, hooks, deny and allow rules, skills that fit the stack
.github/workflows/    cortex-review.yml (advisory PR review) · agent-evals.yml
.github/pull_request_template.md   a section on how the change was made, if you take it
.cortex/
  index/              generated, gitignored
  findings/           generated, gitignored
  view/               generated, gitignored — the HTML graph
  memory/             COMMITTED — shared context, secrets refused at the gate
  stamps.json         COMMITTED — which loop files Cortex stamped, from which release, so a re-run
                      updates the untouched ones and asks about the ones your team edited
  sections.json       COMMITTED — a CLAUDE.md section your team edited and chose to keep, so it
                      is asked about once, and again only when a release changes its text
  agents.json         COMMITTED — what you answered about an agent already in the repo (which
                      role it plays, or none), so it is asked once
  impossible/         committed or private, as you answer — tasks an agent could not finish
  edits.json          COMMITTED — what Cortex added inside a file your team also writes
                      (.gitignore, .claude/settings.json, CLAUDE.md), so removal can take it out
```

Nothing above appears until you choose it. `/setup-repo` indexes and reports
read-only, in the full pass or the report-only one, then asks; `/write-context-docs` is the separate step that writes.

The files Cortex stamps into your repository are yours: they are granted to you under MIT-0, so no
attribution and no notice is required, and Cortex adds no licence header to them. Every ritual is
written in Cortex's own words; the only third-party text Cortex ships is the short quotations of
Anthropic's documentation it checks its rules against.

## Checking a delivery, and taking it out

`cortex check --target <checkout>` compares what Cortex stamped and merged with what the running
release delivers. It prints `matches`, or each file that differs and how, and writes nothing. An
install from before 3.3.0 merged lines into shared files without recording them, so it never gets
`matches`, and `check` says so.

`cortex remove --target <checkout>` prints what it would take out. Add `--write` to do it:

| What it finds | What it does |
|---|---|
| a stamped file exactly as Cortex wrote it | deletes it |
| a shared file exactly as Cortex last left it | gives it back the bytes it had before, or deletes it if Cortex created it |
| the generated `.cortex/` directories and Cortex's records | deletes them |
| a stamped file your team edited, or one adopted from an older install | keeps it and says why |
| a shared file changed since | keeps it and lists the lines Cortex added, for you to take out |
| a hook script that a file which stays still runs, and `.cortex/memory/` | keeps them |

Run it again after deciding: the records keep just what was kept. What a ritual's model wrote, such
as `AGENTS.md`, `CONTEXT.md` and skills, is in no record and is left for you. So are the hook blocks
`/setup-repo` merges into `.claude/settings.json`: after an install that includes them, `remove` keeps
that file whole, with the scripts it runs. Both commands are in the
[`cortex` CLI](#/mcp), and need no team brain.

## Why memory is committed

Cortex needs somewhere to keep what a team learns about a codebase — decisions, drift, the gotcha
found the hard way — so that several developers, each running their own agents, work without
context drift. Per-developer local state cannot be shared, so it cannot do that job.

So memory lives in `.cortex/memory/`, **committed to the product repository**, as append-only
dated files. Git is the entire sync mechanism: context travels with the code, arrives with a
clone, and needs no server or protocol. A developer joining the repo inherits everything the
team's agents have learned.

The layout is **one file per author per day**: `.cortex/memory/<date>/<author>.md`, where the author
is a slug of `CORTEX_AUTHOR`, or of git `user.name` when that is not set. No email address is read
or written. Earlier releases wrote one shared file per day, `<date>.md`, and said that two
developers appending to it merge as text. That was tried with the real writer and it is false: the
merge conflicts. A path per author merges, and it says who wrote an entry, which a day file cannot.
Old day files stay valid memory — both layouts are read, one date can hold both, and no file is
moved, split or rewritten. With no usable name the entry still goes to the day file, and the writer
says so on every such write.

Two costs are accepted. The same person on two machines, or two people whose names give the same
slug, share one file and can conflict as before; setting `CORTEX_AUTHOR` ends it. And a Cortex older
than 2.41.43 does not read the day directories, so a developer on one sees fewer entries, never
wrong ones, until they update.

An entry is written by `/end-of-day-summary`, or when you ask for one. `/setup-repo` also offers a reminder, as a
yes or no of its own, unticked: a hook that asks once in a session that committed work and wrote nothing
down. Claude proposes the entry and saves it only on your yes.

**An entry is shared only once it is committed.** Commit `.cortex/memory/` before a git worktree is
removed, because removing the worktree deletes uncommitted entries for good.

| Rejected option | Why not |
|---|---|
| A separate team-brain repo, synced by git | a second repo per team, plus a sync story, plus a way to relate memory to the code it describes |
| Local-only per developer | zero leak risk and zero conflicts, but no sharing — which was the entire requirement |
| Sanitise secrets on write instead of refusing | silently rewriting a developer's note is a worse failure than declining it, and a sanitiser that misses one writes the secret to history |
| Keep one file per day and add a `merge=union` line to `.gitattributes` | it removes the conflict and names no author, two entries written in the same minute share one heading so the second is missing from the timeline, and a hand edit of an old entry merges silently with both versions kept. Cortex does not stamp the line; a team may add it by hand for its day files |

## The gate

Because memory ships with the code, every write goes through **the gate** — a secret scanner that
**refuses** anything carrying a credential, key, token or connection string, and names only the
kind of secret it found. It never sanitises silently.

The gate mitigates the leak surface; it does not eliminate it. A pattern the scanner does not
know still gets through, which is why memory holds knowledge about the codebase, not credentials,
personal notes or employer-sensitive material.

## Why the stamp record is committed

The loop files `/setup-repo` writes — `REVIEW.md`, the verifier, the hooks and the rest — once never
changed again: a hook fixed in a later release stayed broken in every repo stamped before the fix.
Now each one is recorded in `.cortex/stamps.json` with the release and template that wrote it, and a
re-run of `/setup-repo` compares both against that record:

| State | What the re-run does |
|---|---|
| current | nothing |
| update — the template changed, nobody touched the file | one confirmed row updates them all |
| edited — your team changed it, the template did not | nothing; it is yours |
| conflict — both changed; review — the template changed, but the file holds lines Cortex cannot re-create | asks file by file, with the diff |
| missing, retired | asks whether to stamp it again or drop it from the record |

The record is committed because it is how the next release tells your team's edits from Cortex's
own. A repo stamped before the record existed adopts its files without a single rewrite: one
confirmed row writes the record and nothing else, and each adopted file then reads as a conflict.
Once the record is written, `/setup-repo` says how many there are and asks whether to go through them
now or on the next run; either way no adopted file changes without its own answer. The agent team's
files are recorded too: its agents, the Tester's fence script and the `team` skill. The `CLAUDE.md`
verification block, the team's section in `CLAUDE.md` and the hooks merged into
`.claude/settings.json` sit inside files your team also writes, so they are not in this record. What
a Cortex command adds inside such a file is recorded in `.cortex/edits.json` instead. The two `CLAUDE.md` blocks are appended in the line endings the file already has, so a CRLF checkout is
not left with both kinds, and a block whose heading is already there is refused.

The team's section is checked another way: a re-run compares it with every version of it Cortex has
shipped, filled with the roster the section already names. If it is an earlier release's text that
nobody changed, the one confirmation offers to replace it, with the diff, and keeps the roster. If
your team edited it, you see the diff and take any line you want by hand; it is never replaced.
Your answer is recorded in `.cortex/sections.json`, so the question is not asked again until a
release changes the section's text. Then the new diff is shown once. Editing your own section again
never brings it back. `node index/cortex-section.mjs .` shows which state it is in and writes nothing.

The verification block has no such check. Teams trim it by hand, so no comparison can tell Cortex's
text from theirs. Its template has not changed since it shipped, and Cortex's own tests fail if it
ever does, until someone decides how the change should reach repos that already hold the block.

## Tests at task completion, a fast check before a turn ends

Two loop rows put the repo's own checks on Claude Code hooks, each offered only where `/setup-repo`
detected a command for it. A repo with neither command gets neither hook.

| Row | Stamps | Runs |
|---|---|---|
| `task-tests` | `.claude/hooks/run-tests.sh`, merged into `.claude/settings.json` | the test command, at `TaskCompleted`. A task stays open while the tests fail. Offered when the repo has a test command that runs once and exits, never a watcher |
| `stop-check` | `.claude/hooks/check-on-stop.sh`, merged into `.claude/settings.json` | the fast check, at `Stop`, and only when HEAD, the diff or an untracked file changed since its last check in that session. The fast check is a `typecheck` Makefile target or package.json script (`typecheck`, `type-check`, `check-types`, never one that watches), else the lint command — never the suite |

`Stop` fires after every response, which is why it runs only the fast check and the suite waits for
task completion. `/setup-repo` runs the fast check once before offering `stop-check`; a check that is
already red is offered unticked, with its first error, because it would send every changing turn
back. Both settings blocks are merged, never replaced, and like the other hooks merged into
`.claude/settings.json` they are not in the stamp record.

## Guards

The `guards` row asks one question about each command an unattended session might run: if Claude gets
it wrong once, can you take it back? On a yes, `node index/cortex-guards.mjs . --write` adds deny rules
to `permissions.deny` in `.claude/settings.json` and keeps every other key. They cover:

- a read of `.env` and `.env.*`, with `.env.example`, `.env.sample` and `.env.template` left readable;
- `git push --force`, `git reset --hard` and `git clean -f`;
- `rm -rf` of `/`, `~`, `.`, `..` and `.git`. `rm -rf node_modules` still runs;
- the same actions in the PowerShell tool, `Remove-Item` included, because a Bash rule does not cover it;
- `delete_repository` and `delete_file` on any MCP server, because an MCP tool is neither Bash nor
  PowerShell. If a file server of your own needs its `delete_file`, delete that line;
- the stack's own reset, where one is detected: `prisma migrate reset`, `terraform destroy`,
  `rails db:drop` and `db:reset`, `manage.py flush`.

Claude Code evaluates deny rules before ask and allow rules, so no allow rule lets one of these
through. But a deny rule matches the command as written, and `git -C . push --force` gets past it. It
is not a security boundary.

**Updating from 3.3.0 on Windows:** that release wrote Bash rules only, which made Claude Code turn the
PowerShell tool off. The PowerShell rules bring it back where it is on by default. To keep it off, set
`CLAUDE_CODE_USE_POWERSHELL_TOOL=0`. A repo stamped by 3.3.0 shows the `guards` row as open again.

Merging, pushing files and starting a workflow through GitHub's MCP server are ordinary work, so they
are a yes or no of their own, unticked: `--ask-mcp` makes Claude Code ask before each. A session nobody
is watching waits there, and a `claude -p` run is refused the call.

A second layer is its own yes or no, unticked. `--hook` stamps `.claude/hooks/guard-irreversible.sh`,
which reads every word of a Bash or PowerShell command and refuses the same actions however they are
spelled. It follows `cd` too, so `cd / && rm -rf home` is refused. It has these costs and gaps:

- A command that only mentions one of these actions, such as a commit message, is refused too.
- **A `/ship` or `/steward` watch does not start in the repo while the hook is there.** The deny rules
  do not have this cost.
- **On Windows it needs Git Bash**, on the machine of everyone who opens the repo. Without it every shell
  call is blocked.
- It does not see an MCP tool, a script Claude writes first and then runs, or a delete that walks the
  tree another way, such as `find . -delete`. Nor does it know that an earlier call left the session
  outside the repo. The sandbox is the boundary for those on macOS, Linux and
  WSL2. It does not run on native Windows: use WSL2, a container or a VM there.

### Hooks on Windows

Every hook `/setup-repo` stamps is a Bash script, and the settings that run it are committed, so they reach
each teammate. Without Git Bash, Claude Code runs a hook in PowerShell, where it fails:

| Hook | Windows without Git Bash |
|---|---|
| the guard | every Bash and PowerShell call is blocked |
| protected paths, and the Tester's fence | every edit is blocked |
| tests at task completion, the check at the end of a turn | not run, and nothing is blocked |
| formatting, the refusal log | not run |

So **Git for Windows is a requirement for every Windows developer of a repo that takes these hooks**. On a
Windows machine with no Git Bash, Cortex does not offer the hooks. A teammate who is blocked installs
[Git for Windows](https://git-scm.com/downloads/win) and starts a new session. To open the repo once
without its hooks, put `"disableAllHooks": true` in `.claude/settings.local.json`.

### Where the guards hold

Deny rules and hooks live in `.claude/settings.json`, so they hold only in a session that reads it. They
do **not** hold in an Anthropic-hosted cloud session with several repos, a cloud thread in a Claude
project, or Claude Tag. Hooks also do not run under `claude --bare`, or when your organisation allows only
managed hooks. [The full table](https://github.com/marinvch/Cortex/blob/master/docs/reference/what-lands.md#where-the-guards-hold)
is in the Cortex docs.

**Put a limit that must always hold on the git host**: branch protection that refuses force pushes and
requires a pull request, and required checks for the tests.

## Safe to run

The `safe-to-run` row makes the list of commands Claude may run without asking explicit, reviewed and
kept in the repo. It proposes only commands the repo itself defines: `package.json` scripts and Makefile
targets for test, lint, build, typecheck and format, and the standard commands of tox, nox, pytest,
ruff, Cargo, Go, Maven and Gradle. A script that starts a watcher is left out.

`node index/cortex-safe-to-run.mjs .` prints the list, with what each command runs, and writes nothing.
You strike what you do not want, and `--write --drop "<command>,..."` writes the rest twice: as a
`### Safe to run` list in `CLAUDE.md`, and as exact `Bash(<command>)` and `PowerShell(<command>)` entries
in `permissions.allow`. It never writes a wildcard, a shell or a runner such as `npx`, and it never touches
`deny` or `ask`.

**You approve what the command runs, not its name.** A command whose script a deny rule would match, or
that pipes into a shell or runs `curl`, `rm -rf`, `push` or `sudo`, is flagged and not written unless
you keep it by name. Cortex re-reads the scripts on every run. Between runs nothing checks, so review a
change to a listed script as you would a change to `.claude/settings.json`.

Take a command off by deleting its line, or with `--drop`. The next `--write` removes its allow entries.

The list needs a trusted folder, so an Anthropic-hosted cloud session, and `claude -p` in a folder nobody
trusted, ignore it and the commands ask there. With `autoMode.classifyAllShell` set, auto mode suspends it
too.

A log of refusals is its own yes or no, unticked. `--log` stamps `.claude/hooks/log-refusal.sh`, which
writes each command auto mode refused, and the reason, to `.cortex/refusals.log`. The file is gitignored
and stays on your machine.

## The pull request review

`cortex-review.yml` reads each pull request against the repo's own documents, cites the lines that name
what the change touched, and passes. It uses no model and no API key. Two repository variables change
that:

- `CORTEX_REVIEW_BLOCKING` set to `true` fails a pull request that leaves a document naming a path git
  recorded as moved.
- `CORTEX_REVIEW_MONTHLY` set to `true` also reads the whole repo on the first of each month, lists each
  broken citation by file and line, and fails when it finds one, so that GitHub tells someone.

## Risk tiers

A `## Risk tiers` table in the root `AGENTS.md` lets the team give paths a tier: 1, 2 or 3. A change has the
highest tier it touches, and a path in no row is tier 1. The tier says **who should review** the change,
as `REVIEW.md` sets out. It never fails a check, and no model infers it. `/setup-repo` proposes only rows it can
cite evidence for, and writes the table on a yes of its own.

## The agent team

`/setup-repo` also offers a small team of agents, written into `.claude/agents/` and committed with the
code. Each one does one job, carries only the tools that job needs, and is filled in from this
repo's own commands, briefs and ADRs. Every claim one makes about the repo cites a `path:line`, an
ADR or a command's output.

| Agent | Its one job | Can edit |
|---|---|---|
| `architect` | turn a request into a plan: files, blast radius, the rules each must keep | no |
| `tester` | write the failing test first, then confirm it passes | test files only, fenced by a hook |
| `implementer` | make the agreed change, inside the planned files; stops after two failed attempts at the same red test | yes |
| `reviewer` | check the change independently: run it, exercise what sits next to it, read the diff against `REVIEW.md` and the docs | no |
| `project-manager` | acceptance criteria and the task list, offered only where a plan folder exists | plan folders, by instruction; no hook enforces it |

**You pick each role**, one yes or no at a time. An agent the repo already has is graded and matched
to a role, and you confirm the match. Your answer — the role it plays, or none — is kept in the
committed `.cortex/agents.json`, so no later run and no teammate is asked the same question. Then
it is offered concrete edits, one agent at a time with the diff. A role it covers is never offered
again, and Cortex never writes over an agent or skill it did not create. A repo with the verifier
is offered the upgrade to the Reviewer, and keeps the verifier if it says no.

A role Cortex stamped can be picked again. When a value it was written with has changed since — a
new scoped brief, a test command detected later — a re-run names the role and what changed, and on
a yes renders it again with today's values. A file your team edited since is asked about with its
diff.

### How a task runs

A short section in `CLAUDE.md` puts the team to work. Before any work on a new task that changes
code, your session runs `/change-impact <files> --size` on the files the task will touch and tells
you, in words, what it recommends (one agent, the team, or that it cannot size the task) and why.
Then it ends its reply with the question **"Single agent or team?"** and waits: it plans, edits and
delegates nothing until you answer. It asks even when the recommendation is a single agent, and
even when you told it to just do it. The sizing thresholds are provisional: they were set from four
repos' commit history and are not yet measured against outcomes. It recommends; you decide.

A repo can choose to skip the question when the answer is clear. `/setup-repo` offers that as its own
unticked line and adds one section to `CLAUDE.md`. The session then takes a confident recommendation, says
which it chose and why, and still asks on a close call. Delete the section to take it back.

That section changes how every later session in the repo starts, which a list of paths does not
tell you. So the confirmation that offers the team says it under the row, in words: every later
session stops before a code task and asks "Single agent or team?".

The first release that offered the team wrote a section that could skip the question. On a repo
that has it, a re-run of `/setup-repo` offers to replace it, as described under the stamp record above.

Only once you answer "team" does the session load the `team` skill:

1. The Architect plans.
2. The Tester and the Reviewer object. An objection with no `path:line`, ADR or test behind it is
   dropped, and the session says how many it dropped.
3. The Architect accepts or rebuts each remaining objection, with a citation.
4. After at most two rounds, whatever is still open comes to you side by side, and you decide. Two
   is the default. Ask `/setup-repo` for another limit, from one to five, and it is written into the
   `team` skill and kept on later updates.
5. Then comes a failing test, the change, and an independent review.

The session passes work between the agents and edits nothing itself: a change the review calls for
goes back through the Implementer and then the Reviewer. Nothing is committed, pushed or merged
unless you ask.

**Two attempts is the Implementer's limit.** When the same test is still red after its second
change, it stops and returns the red output, its last diff and what each attempt tried — a third try
at the same failure is a loop. The session puts that to you and runs nothing further until you
decide. The Tester reports red with the output, as it reports green, and leaves its test as it is.

The team then offers, once, to **record the failure**: the criteria, the red test, what was tried, the
model and a diagnosis, kept in `.cortex/impossible/`. The first one asks whether these are committed or stay
on your machine. `/resume-work` lists the open ones and tries one again only when you ask.

### What the fence does not cover

The Tester's fence is a hook in its own agent file. It is an allow-list, so an edit is refused
unless it resolves to a test file inside the repo, and an input it cannot read is refused too. It
has limits:

- **An untrusted folder, and `claude -p`.** Claude Code skips the hook until you trust the folder,
  and a `-p` session never counts as trusted. The Tester still runs, unfenced.
- **Bash.** The Tester needs Bash to run tests, and a shell command can write any file. Writing only
  through Edit and Write is an instruction to it, not a guard.
- **An installed mod.** A `PreToolUse` hook wins over a Claude Code mod only when the built-in mod
  guard loads, which needs managed settings or a Team or Enterprise login. On a personal API-key
  login nothing says it does, so a mod that approves tool calls may approve an edit the hook
  blocked. The same holds for the loop's `protected-paths.sh`. An organisation stops it with
  `allowManagedModsOnly`; a repo cannot.
- **Teammates.** A Tester spawned as an agent-teams teammate is not documented to carry the hook.
- **Windows without Git Bash.** Claude Code then runs the hook in PowerShell, where it fails, and the
  failure blocks every edit the hook guards. Git Bash is required.

Claude Code's experimental agent teams can run the same agents as teammates. Cortex never turns that
mode on, because it is experimental and costs far more tokens; the `team` skill says how, if you
choose to.

To remove the team, delete its section of `CLAUDE.md`, `.claude/skills/team/` and the agents.

## Brownfield-safe

A curated `AGENTS.md` or `CLAUDE.md` is never clobbered — you get `AGENTS.generated.md` to diff —
existing files back up to `*.bak`, and Cortex warns if a generated file is gitignored.
