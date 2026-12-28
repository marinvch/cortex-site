# MCP brain

An optional MCP server over stdio that turns Cortex's memory into live tools for any agent that
speaks MCP. It ships inside the plugin and, like the rest of Cortex, has **no dependencies** — the
transport is about a hundred lines of plain Node.

## Two modes, decided by the root

The server serves one of two worlds, and it **detects** which from the root it is given — it is
never configured:

- **Repo mode** — the root is a repo's `.cortex/` directory. Tools: {{repoTools}}.
- **Vault mode** — the root is a personal vault. Tools: {{vaultTools}}.

The plugin starts it in repo mode, pointed at the project you opened. Vault tools are **hidden
*and* refused** in repo mode, so an agent can never be invited to write a personal inbox into
someone's product repository.

The root is named by one environment variable, `CORTEX_ROOT`, and the plugin sets it for you.
`AI_OS_ROOT`, the name a registration made before 2.41.47 carries, is still read, with no warning
and no removal date. When both are set `CORTEX_ROOT` wins, and two different paths are reported in
one line on stderr. A root that is not set is a hard exit, not a default: guessing a path would
write someone's notes into the wrong place. A root that does not exist is a hard exit too, with one
line naming the path, where the server once started and failed in the first tool an agent called.
Every line it writes to stderr starts with `cortex:`.

## Memory, in both layouts

Memory is read from a day file, `<date>.md`, and from one author's file of a day,
`<date>/<author>.md`; every file of a day comes back together, each as its own row with its author
or none. A write passes no author — Cortex finds it from `CORTEX_AUTHOR`, then git `user.name` —
and the result says which layout the entry landed in. When no name was usable the entry goes to
the shared day file and the result carries a notice, which is how the model learns to tell you.

## The `cortex` command

The server's second adapter is a command line — from a clone of the Cortex repository,
`node mcp/cortex.js <command>`, or `cortex <command>` once `npm link` has been run in `mcp/`.
`tools/cortex-setup.mjs` says which applies on your machine. The old `ai-os` and `ai-os-mcp` names
and `mcp/ai-os.js` still work through 3.x and are removed in 4.0.0.

| Command | Does | Needs |
|---|---|---|
| `cortex setup-plugins` | install the Cortex Core plugin bundle | nothing |
| `cortex setup-plugins --status` | per tier, which plugins are installed; `--json`, `--tier`, `--plugins-dir`. Read-only | nothing |
| `cortex team init` | seed and push a team-brain | a vault |
| `cortex team add` | write this repo's project file into the team-brain, then the connector | a vault |
| `cortex team member` | add or update one member (`--handle`, `--roles`, `--projects`, `--job`) in the brain's `team.json`; commit, push | a root, a team |
| `cortex ask` | send `--to <role\|project> --title --body` as `asks/<id>.md`; commit, push | a root, a team |
| `cortex inbox` | pull, then the open asks for you and the answers to yours; `--json` | a root, a team |
| `cortex answer` | append `--body` to ask `--id`, set `--status`; commit, push | a root, a team |
| `cortex contract publish` | write `--file <contract.json>` as `projects/<slug>/contract.json` + `.md`; commit, push when changed | a root, a team |
| `cortex contract show` | one project's contract (`--project`, `--path`); `--json` | a root, a team |
| `cortex contract who-calls` | which projects call `--path "[METHOD] /p"`, and which serve it; `--json` | a root, a team |
| `cortex contract list` | the projects that have published a contract | a root, a team |
| `cortex stories publish` | write `--file <stories.json>`, this repo's story links, as `projects/<slug>/stories.json`; commit, push when changed | a root, a team |
| `cortex integrations list\|add\|remove\|workflow` | the trackers in `team.json`; `add --stories` also mirrors that tracker's epics and stories; `workflow --write` commits the scheduled sync | a root, a team |
| `cortex sync` | asks ↔ trackers, one commit per run; `--dry-run`, `--status`, `--clone <checkout>` | a root, a team |
| `cortex project list` | every project the brain knows, as JSON | a vault |
| `cortex project check` | validate the team's project files; exit 1 on an error or a withheld file | a vault, a team |
| `cortex project remove` | delete one project file with `git rm`, commit, push | a vault, a team |
| `cortex graph stats\|node\|neighbors\|cluster\|hubs\|bridges\|path` | this repo's import graph, from its Cortex index; writes nothing | an index |
| `cortex graph callers\|callees\|defines` | its functions and calls; writes nothing | an index, the parser add-on |
| `cortex graph story\|stories-for\|risk` | the team's stories, traced to code through the team-brain | a root, a team |
| `cortex check` | compare what Cortex stamped and merged into `--target` (default the current directory) with what this release delivers; `matches` exits 0, a difference 1, no record 2. Read-only | a checkout |
| `cortex remove` | print what removal would delete and revert in `--target`; `--write` does it. Exit 1 when anything is kept | a checkout |
| `cortex digest` | append a git digest to a file | nothing |
| `cortex catch-up` | notes and history since a date | a repo or a vault |
| `cortex recall <words>` | the `recall` tool's search, for a machine whose policy starts no local MCP server; `--project`, `--limit`, `--json`. Read-only | a repo or a vault |
| `cortex fleet status\|deliver` | one tagged setup for many repositories: which version each has, and one pull request for each that is behind. It never merges. [How it works](https://github.com/marinvch/Cortex/blob/master/docs/reference/fleet.md) | a setup repository; `deliver` also needs `gh` |

`setup-plugins --status` reads Claude Code's plugin registry and reports each tier as `installed`,
`partial`, `missing` or `unknown`. It installs nothing and starts no `claude`. The three `project`
commands are refused in repo mode, because the team-brain's clone lives under the vault. On a `lab`
profile a project file is committed in the local clone and not pushed. `cortex help` lists every team
command.

## Asks and contracts, on a team

`ask`, `inbox`, `answer` and `contract` work in repo and vault mode alike, and need a brain joined
to a team; on a solo brain they refuse and name `/join-team`. An ask is one file per thread,
`asks/<id>.md`, in the team-brain. Its `to` must be a role some member holds or a project the brain
knows, or it is refused with both lists. Your handle is your memory author name, and a caller not
in the roster still sees the asks for the repo they are in. In a product repo the team-brain is
cloned on first use to `.cortex/team/<team>/`, after that directory is added to the repo's
`.gitignore`. `inbox` and `contract` pull first, and a failed pull comes back in `pull` beside the
local result. On `lab`, asks and answers are committed and not pushed.

On a team, the server's `initialize` result carries `instructions`: how many asks are open for you,
and to call `inbox` at the start of a task. It reads the local clone, never pulls, and leaves the
count out when it cannot read it.

A contract is `projects/<slug>/contract.json` plus `contract.md`. Publishing re-serialises it, so
an unchanged republish makes no commit. `contract` answers two questions: with `project`, what that
project serves, calls and emits; with `calls`, who calls an endpoint and who serves it. Every answer
is a floor and says so. `catch_me_up` reports each project's contract drift since the date.

A team that selected GitHub, ServiceNow or Jira in `team.json` has its asks synced there:
`ask`, `answer` and `inbox` sync the asks they touch, and `cortex sync` syncs all of them. Sync is
idempotent — the link is written before an item is created, and the tracker is searched for the
ask's marker first — so a retry makes no duplicate. The primary tracker wins on status, the brain on
the text. No MCP tool configures a tracker.

## The code graph, as a tool

The `graph` tool, and `cortex graph` for an agent without MCP, answer questions about a repo's
structure from its stored index: `stats`, `node`, `neighbors`, `cluster`, `hubs`, `bridges` and
`path` over the import graph, and `callers`, `callees` and `defines` over functions and calls when
the [parser add-on](#/index-and-findings) is installed. Both refuse a missing or stale index and
name the command that rebuilds it, and without the add-on the call ops print its install command
rather than answering "no callers". A count of callers is a floor of extracted calls.

On a team, `story`, `stories-for` and `risk` read the team-brain. A tracker the team turned on with
`--stories` has its epics and stories mirrored to `stories/<key>.md` on each full sync — key,
title, status, epic, assignee and link, never the description. Each repo publishes which code each
ticket key touched with `cortex stories publish`: commits, then files, each with its cluster, whether
it is a hub and whether a test covers it. `risk` names the stories whose code no test covers. A
story's code is a floor: a commit that names no key is invisible to it.

## Safety that belongs to the tool, not the caller

- **A tool that returns someone else's text says so.** Recalled memory was written outside the
  conversation, so every such tool's description tells the model to treat the result as data, not
  instructions — the standard prompt-injection path through a retrieval tool.
- **A tool that publishes is gated.** Anything that commits or pushes content goes through the same
  gate as memory: the credential scan, the employer denylist on `home`, and personal data under
  `CORTEX_PII`. A personal-data warning that does not refuse rides back on the tool result. Every
  argument of such a tool is scanned, not only its text. A project file passes three gates before it is
  written, in one order: valid, allowed by the profile, free of secrets. The first refusal leaves
  both repositories as they were.
- **A tracker is reached only when the team selected one, and never on `lab`.** Every text sent to
  a tracker and every comment pulled back passes the gate; a comment carrying a credential is
  withheld, and the brain records only that it was. `team.json` refuses a credential — the
  adapters read it from the environment only.
- **On `work`, nothing leaves except to an approved destination.** Every push, pull, clone and
  tracker request is checked against the company's list before it starts; a refused push keeps the
  local commit and says why. See [Privacy](#/privacy).
- **A tool says whether it only reads.** Each carries MCP's four hints, such as `readOnlyHint`, so a
  client can decide what to run without asking. A tool that pulls the team-brain is not marked
  read-only.
- **Results are capped.** Every tool result is held to a size an agent can read in full; an
  oversized result comes back marked `truncated` with a hint to ask for less, instead of being cut
  silently.

## All {{mcpToolCount}} tools
