// Every fact this site states about Cortex comes from here, and this comes from site-facts.json —
// generated in the Cortex repo by `node tools/cortex-site-facts.mjs --out site-facts.json`.
// The site drifted four product versions once because it restated these by hand (Cortex #415).
// Nothing in src/ may hard-code a version, an install command, a ritual or an MCP tool;
// scripts/check-facts.mjs fails the build when a page names a ritual this file does not know.
import raw from '../site-facts.json'

export interface Ritual {
  name: string
  when: string
  does: string
  invocation: 'model' | 'user'
}

export interface McpTool {
  name: string
  modes: ('repo' | 'vault')[]
  description: string
}

export interface SiteFacts {
  schema: number
  version: string
  node: string
  install: { commands: string[] }
  rituals: Ritual[]
  mcpTools: McpTool[]
}

export const facts = raw as SiteFacts

// Cortex's README gives two ways to install: the one-line install, ending with the setup ritual, then
// the two commands an older Claude Code needs instead. The facts file lists all of them in order.
// Shown as one block they would read as four steps, so they are split after the setup ritual.
const setupAt = facts.install.commands.findIndex(c => /^\/(cortex:)?setup-repo$/.test(c))
const mainCount = setupAt < 0 ? facts.install.commands.length : setupAt + 1

/** The install commands as Cortex's README states them, one per line. */
export const installBlock = facts.install.commands.slice(0, mainCount).join('\n')

/** The README's install commands for a Claude Code without the one-line install. */
export const installOlderBlock = facts.install.commands.slice(mainCount).join('\n')

/**
 * Fill `{{token}}` placeholders in a markdown page from the facts, so prose can state a fact
 * without restating it. An unknown token throws: a typo must fail the build, not ship as text.
 */
export function fillFacts(md: string): string {
  const tokens: Record<string, string> = {
    version: facts.version,
    node: facts.node,
    install: '```\n' + installBlock + '\n```',
    installOlder: '```\n' + installOlderBlock + '\n```',
    ritualCount: String(facts.rituals.length),
    mcpToolCount: String(facts.mcpTools.length),
    repoTools: facts.mcpTools.filter(t => t.modes.includes('repo')).map(t => '`' + t.name + '`').join(', '),
    vaultTools: facts.mcpTools.filter(t => t.modes.includes('vault')).map(t => '`' + t.name + '`').join(', '),
  }
  return md.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    if (!(key in tokens)) throw new Error(`Unknown fact token {{${key}}}`)
    return tokens[key]
  })
}

// A ritual named in page code goes through here, so the build check can find every one
// (scripts/check-facts.mjs looks for `ritual('<name>')`) and the page breaks loudly, not silently.
export function ritual(name: string): Ritual {
  const found = facts.rituals.find(r => r.name === name)
  if (!found) throw new Error(`Unknown ritual /${name} — not in site-facts.json`)
  return found
}
