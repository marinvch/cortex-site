# Installation

Cortex installs as a **Claude plugin**. Install it once, then run it in any repository — a working
project or an empty one.

{{install}}

Start Claude Code in your repository and type these at its prompt, one at a time. The first installs
the plugin, once per machine; if it opens the plugin's details, choose **Install for you**, and if
Claude Code asks you to reload, run `/reload-plugins`. The second runs **inside the repo you want it
to serve**.

An installed plugin's commands carry its name: `/cortex:setup-repo`, `/cortex:resume-work`. This site
writes the short form, `/setup-repo`.

The one-line install needs Claude Code 2.1.275 or later. On an older one, install with two commands,
then run `/cortex:setup-repo`:

{{installOlder}}

**It did not work?** Run `node --version` and `git --version` in the same terminal; both must answer.
Then `/plugin` lists what is installed and shows load errors, and `/mcp` shows whether the `cortex`
server started.

**Used Cortex before 3.0.0?** Every ritual now has a plain name for the job it does.
[docs/renamed-rituals.md](https://github.com/marinvch/Cortex/blob/master/docs/renamed-rituals.md)
maps every old name to its new one. Some old names now belong to Claude Code instead: Cortex's old
`/ship` is now `/merge-work`, and on current Claude Code typing `/ship` runs Claude Code's own
command, which does a different job. **`/merge-work` is not Claude Code's `/ship`**, below, says how
they differ.

**Not a developer, or not in Claude Code?** The pages under *By role* say what each job installs:
the plugin for [developers](#/for-developers), [team leads](#/for-team-leads) and [QA](#/for-qa),
a role pack for [project managers](#/for-project-managers),
[product owners](#/for-product-owners) and [business analysts](#/for-business-analysts), and either
for [architects](#/for-architects).

Then turn on auto-update once — Claude Code leaves it off for third-party marketplaces like this
one, so without it no release reaches you. **Keeping it current**, below, has the clicks.

## What `/setup-repo` does on first run

It indexes the codebase, writes **one findings report** — issues, gaps and recommendations,
ranked — works out which parts of the development loop the repo is missing (a verification block
in `CLAUDE.md`, a verifier subagent, `REVIEW.md`, a PR review workflow, hooks, an `intent/` home,
evals, control bands, [an agent team, deny rules for actions that cannot be undone, and an approved
list of commands](#/what-lands)), and then **stops and asks for one confirmation**.

When it is going to write the root brief, it first asks what the code cannot answer, in one message of
at most five questions: what is off limits, what a new machine needs, what was tried and given up, what
breaks easily, and whether it may run the test and build commands once. "Don't know" is an answer. You
see each line as it will be committed, and what nobody answered is listed under *Open questions*.

Nothing in your repo is modified until you pick what to act on. Indexing and reporting are
read-only by construction: a different skill applies changes.

The question covers what the repo is missing and, for the optional plugin tiers, only what this
machine lacks: `/setup-repo` reads Claude Code's plugin registry first, writing nothing, and a tier
that is already installed is not offered again. A row that changes more than its files says so
under its paths, so the one yes covers what you were told.

## Requirements

| Needs | Why |
|---|---|
| Claude Code with plugin support | Cortex ships as a plugin: skills, two subagents and an MCP server |
| Node `{{node}}` | the indexer, the findings report, Cortex View and the MCP server are plain Node |
| git | the index asks git which files belong to the repo, and reads history for hot spots |
| On Windows, [Git for Windows](https://git-scm.com/downloads/win) | some rituals run a `bash` script, and so does every hook `/setup-repo` can add |

**No `npm install`, no build step, no lockfile.** A plugin install clones the repository and runs
what is there, so Cortex has no runtime dependencies at all — every script runs on a stock machine.

**On Windows this holds for the whole team.** The hooks are committed, so each Windows developer of a
repo that takes them needs Git for Windows. Without it a guard hook cannot run, and it
[blocks every edit or shell command](#/what-lands) rather than let one through. If Git Bash is installed
where Claude Code does not find it, set `CLAUDE_CODE_GIT_BASH_PATH` to its `bash.exe`.

### Behind a company proxy

Most of Cortex makes no network call. Three things do: `git`, the optional parser download, and the
tracker calls a team can turn on. `git` follows its own settings and `HTTPS_PROXY`. The other two run in
Node, which ignores `HTTPS_PROXY` unless you ask it to: on Node 24 or later set `NODE_USE_ENV_PROXY=1`
beside it. Where the proxy opens TLS, point `NODE_EXTRA_CA_CERTS` at your company's PEM file.

Set them in the `env` block of `~/.claude/settings.json`, which Claude Code passes to the processes it
starts. The switch was tried with a plain HTTP proxy on one machine; HTTPS through a real company proxy
is not tested. [The install reference](https://github.com/marinvch/Cortex/blob/master/docs/reference/install.md#behind-a-company-proxy)
has an example, and what to do on an older Node.

**Deploying to an organisation?** [For administrators](https://github.com/marinvch/Cortex/blob/master/docs/reference/administrators.md)
covers a reviewed copy, managed settings, and what still works when MCP servers are blocked.

## Keeping it current

Claude Code does not update Cortex unless you turn that on. Its
[plugin docs](https://code.claude.com/docs/en/plugins/install.md) list auto-update as off by default
for third-party marketplaces, and Cortex's is one of those. Turn it on once:
**`/plugin` → Marketplaces → select `cortex` → Enable auto-update**.

To update by hand, run both, in this order. The first refreshes the marketplace's copy, the second
installs from it — the first alone leaves the old version installed.

```
claude plugin marketplace update cortex
claude plugin update cortex@cortex
```

A session already running keeps the version it loaded and says *Run /reload-plugins to apply* — run
`/reload-plugins` or start a new session. `claude plugin list` shows which version is active; the
current release is **v{{version}}**.

### On a team

Here updating is not housekeeping. The files `/setup-repo` stamps are shared through the committed
`.cortex/stamps.json`, but the plugin is per machine. When that record was written by a newer Cortex
than yours, `/setup-repo`, `/resume-work` and `cortex-stamps.mjs` say so and give you the two commands
above — and your older plugin refuses to rewrite any file a newer one stamped, because it would put
its own older template back. It does not list those files either, not even as a preview of what
the update will offer: a file that reads out of date against the older templates may be current
against the newer ones. Asking it to just update everything gets the same answer — updating the
plugin is how everything gets updated.

On a team's repo — your profile is `work`, or `/join-team` connected it to a team brain — `/setup-repo`
also offers to add Cortex to the repo's committed `.claude/settings.json`: the `cortex` marketplace
under `extraKnownMarketplaces` and `cortex@cortex` under `enabledPlugins`. It merges those two
entries in and changes nothing else. Once a teammate trusts the folder, Claude Code registers the
marketplace for them, but it does not install the plugin: **each teammate still runs
`claude plugin install cortex@cortex --scope project` once.**

Auto-update for the whole team is a separate yes/no in the same confirmation, unticked unless you
pick it. It writes `"autoUpdate": true` on the committed `cortex` entry, so every teammate's Claude
Code refreshes the marketplace and updates Cortex in the background after startup. A committed value
comes before each teammate's own `/plugin` toggle, so Cortex writes the key only on a `cortex` entry
it is adding — an entry already in the file keeps its `autoUpdate`, whether `true`, `false` or unset.

**To hold the team on one version**, pin the entry to a branch, a tag or a full commit SHA:

```bash
node index/cortex-shared-plugin.mjs . --write --ref <branch|tag|commit SHA>
```

A tag can be moved and a commit cannot. A commit pin needs Claude Code 2.1.324 or later on every
machine, and is refused together with `--auto-update`, which would have nothing to follow. An entry
already in the file keeps its `ref`.

### Running from your organisation's fork

Many organisations allow plugins only from a repository they host and review. Fork or mirror Cortex
into your organisation, then tell Cortex where it comes from: a GitHub `owner/repo`, a git URL
(`https://`, `ssh://` or `git@host:path`), or an absolute path to a local marketplace. Cortex
refuses a URL carrying a password or a token.

- **For a team:** `/create-team --source acme/cortex` writes it to `team.json` in the team-brain.
  Every `/join-team` copies it into that repo's `.cortex/connector.json`, so members pass no flag.
- **For one machine or one run:** set `CORTEX_SOURCE=acme/cortex`, or pass
  `cortex-shared-plugin.mjs . --write --source acme/cortex`.

The order is `--source`, then `CORTEX_SOURCE`, then the connector, then `marinvch/Cortex`. With none
set, everything Cortex writes is what it always was. The source decides two things: the `cortex`
entry `/setup-repo` adds to `.claude/settings.json` points at your fork, and a stamped
`cortex-review.yml` clones your fork at the release tag that stamped it, with `.cortex/stamps.json`
recording that URL. A `cortex` entry already in the file is left as it is, whichever source it
names. A CI runner cannot clone a local path, so on a directory source `/setup-repo` does not stamp the
workflow.

To take an upstream release, bring its tag into the fork — the CI clone needs the tag, and the
marketplace reads your default branch:

```bash
git remote add upstream https://github.com/marinvch/Cortex.git   # once
git fetch upstream --tags
git merge vX.Y.Z                     # the release tag, after your review
git push origin HEAD vX.Y.Z
```

`autoUpdate` follows the fork, not upstream: teammates get a release when you push it, never
before. The stamp record's "older plugin" check compares against the `VERSION` of the plugin that
is running, which is your fork's.

### A private copy

GitHub keeps a fork of a public repository public, so a fork cannot be the private copy an
organisation or a homelab usually wants. Make a private repository instead, push Cortex into it,
and keep Cortex as a second remote named `upstream`:

```bash
git clone https://github.com/marinvch/Cortex.git cortex
cd cortex
git remote rename origin upstream
git remote add origin <the URL of your empty private repository>
git push origin master --tags
```

From there it is the same as a fork. Set the source to the private repository, as above, and take
each upstream release with the four commands above. The `git remote add upstream` line is already
done.

Two things differ from a public source:

- Everyone who installs the plugin from it needs read access to the private repository.
- A stamped `cortex-review.yml` fetches Cortex with a plain `git clone` of the source URL, and
  passes no credential. A CI runner that cannot read the private repository fails at that step, so
  give the runner read access to it, or leave the workflow out.

## `/merge-work` is not Claude Code's `/ship`

Claude Code bundles its own `/ship` and `/steward` where they are available
([its /ship page](https://code.claude.com/docs/en/ship-command), as read in December 2026).
Neither is part of Cortex, and neither does what `/merge-work` does:

- **Claude Code's `/ship`** gets the current branch onto a pull request (pushing it, and on the
  default branch creating a new one first), reviews it, then tends it — CI failures, conflicts,
  review comments — until it is merged or closed. It is blocked from merging on its own and leaves
  the merge to you.
- **Claude Code's `/steward`** tends the open pull request of the current branch the same way,
  without reviewing it first, and leaves the merge to you as well.
- **Cortex's `/merge-work`** judges finished work against the repo's own docs, works out the order
  several pull requests can merge in without stranding any, says that order and why, merges them one
  at a time, and deletes the branches that are merged.

Use `/ship` to get one branch to a reviewed pull request. Use `/merge-work` when there is finished
work to land and clean up.

## Other agents

Cortex's output is plain markdown, so other agents can read the files it writes. The rituals are a
Claude Code plugin, and **Claude Code is the only agent Cortex is tested with**. How the others reach the
brief comes from their vendors' docs:

| Agent | How it gets the brief | Nested briefs |
|---|---|---|
| Claude Code | `CLAUDE.md`, one line that imports `AGENTS.md` | through the routing table in the root brief |
| Gemini CLI | `GEMINI.md`, one line that imports `AGENTS.md` | only if `context.fileName` in its settings lists `AGENTS.md` |
| Codex, Cursor | reads `AGENTS.md` itself | yes |
| GitHub Copilot | [depends on the surface](https://github.com/marinvch/Cortex/blob/master/docs/reference/team.md#which-agent-reads-what) | nearest one, where `AGENTS.md` is read |

To check yours, ask it a question only `AGENTS.md` answers.

The live brain works the same from Copilot, Gemini CLI and Codex. When `/setup-repo` sees Copilot
or Gemini CLI in a repo — their folders, or an instruction file with text of its own, not only a
pointer at `AGENTS.md` — it offers an `other-agents` row that registers the Cortex MCP server in
each agent's own config. It names Codex and Cursor on that row when it sees them, but neither opens
the row alone.

| Agent | Where the server goes | Scope |
|---|---|---|
| GitHub Copilot in VS Code | `.vscode/mcp.json` | project — commit it |
| Gemini CLI | `.gemini/settings.json` | project — commit it |
| OpenAI Codex | `~/.codex/config.toml` (or `$CODEX_HOME`) | user — Codex expands no variables, so the row gives the line each developer runs on their own machine |
| Claude Code | nothing: the Cortex plugin starts the server | plugin |

The committed files start `${CORTEX_HOME}/mcp/server.js`, so each developer sets `CORTEX_HOME` once
to their Cortex checkout. An entry named `cortex` already in a file is left as it is, and a file that
does not parse is refused, so nothing is written. The Copilot cloud coding agent reads MCP servers
from the repository's settings on github.com, not from a file, and the row says so. The setup also
adds `.github/copilot-instructions.md` and the `GEMINI.md` shim when they are missing.

To run the same plan by hand, from the repo, with a clone of Cortex:

```bash
node /path/to/cortex/tools/cortex-setup.mjs --agents copilot,gemini,codex          # the plan; writes nothing
node /path/to/cortex/tools/cortex-setup.mjs --agents copilot,gemini,codex --write  # write it
```

## Next

- [The sequence](#/sequence) — what to run after `/setup-repo`, and how Cortex tells you.
- [What lands in your repo](#/what-lands) — every file it can write, and which are committed.
