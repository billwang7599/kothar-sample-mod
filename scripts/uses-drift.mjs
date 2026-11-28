// Fails when check.mjs's USES or FIELD_USES differ from Kothar main's. Run after npm run update-types.
import { readFileSync } from 'node:fs'

const CORE = 'https://raw.githubusercontent.com/billwang7599/kothar/main/packages/core/src/extensions.ts'

const response = await fetch(CORE)
if (!response.ok) throw new Error(`${CORE}: ${response.status}`)
const core = await response.text()
const check = readFileSync('scripts/check.mjs', 'utf8')
const api = readFileSync('types/extension-api.ts', 'utf8')

const block = (source, start, what) => {
  const match = source.match(start)
  if (!match) throw new Error(`can't find ${what}`)
  return match[1]
}
const sorted = (items) => [...new Set(items)].sort()

const corePairs = sorted(
  [...block(core, /const FIELD_USES[^=]*=\s*\[([\s\S]*?)\n\]/, "core's FIELD_USES").matchAll(/\[\s*'(\w+)',\s*'(\w+)'\s*\]/g)].map(
    ([, field, use]) => `${field}: ${use}`,
  ),
)
const checkPairs = sorted(
  [...block(check, /const FIELD_USES = \{([\s\S]*?)\n\}/, "check.mjs's FIELD_USES").matchAll(/(\w+):\s*'(\w+)'/g)].map(
    ([, field, use]) => `${field}: ${use}`,
  ),
)
const apiUses = sorted([...block(api, /export type ExtensionUse =([\s\S]*?)(?:\n\n|\n*$)/, 'ExtensionUse').matchAll(/\|\s*'(\w+)'/g)].map(([, use]) => use))
const checkUses = sorted([...block(check, /const USES = \[([^\]]*)\]/, "check.mjs's USES").matchAll(/'(\w+)'/g)].map(([, use]) => use))

const differ = (what, want, have) => {
  const missing = want.filter((item) => !have.includes(item))
  const extra = have.filter((item) => !want.includes(item))
  for (const item of missing) console.error(`::error file=scripts/check.mjs::${what} is missing ${item}`)
  for (const item of extra) console.error(`::error file=scripts/check.mjs::${what} has ${item}, which Kothar doesn't`)
  return missing.length + extra.length
}
const problems = differ('FIELD_USES', corePairs, checkPairs) + differ('USES', apiUses, checkUses)
if (problems) process.exit(1)
console.log(`ok   ${checkPairs.length} field uses and ${checkUses.length} uses match Kothar main`)
