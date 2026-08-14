#!/usr/bin/env node
// Validates every skill under skills/ against what the `skills` CLI requires
// before it will install a skill, plus this repo's own naming convention.
//
// Checks (each one is a failure the CLI would otherwise surface only after push):
//   1. skills/<dir>/SKILL.md exists
//   2. frontmatter parses, and has string-typed `name` and `description`
//   3. `name` matches the directory name
//   4. every references/*.md path mentioned in SKILL.md exists on disk
//
// Warns (does not fail) when a file under references/ is never mentioned.

import { readdir, readFile, stat } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = fileURLToPath(new URL('..', import.meta.url))
const skillsRoot = join(repoRoot, 'skills')

const errors = []
const warnings = []

const fail = (where, message) => errors.push(`${where}: ${message}`)
const warn = (where, message) => warnings.push(`${where}: ${message}`)

/**
 * Minimal front matter reader. Only top-level `key: value` scalars are
 * returned; indented lines belong to nested maps and are skipped. That is
 * enough for the two fields the CLI requires, and avoids a YAML dependency
 * in a repo that otherwise has none.
 */
function parseFrontmatter(raw) {
  if (!raw.startsWith('---')) return null
  const end = raw.indexOf('\n---', 3)
  if (end === -1) return null

  const body = raw.slice(raw.indexOf('\n') + 1, end)
  const data = {}

  for (const line of body.split('\n')) {
    if (!line.trim() || line.trimStart() !== line) continue
    if (line.trimStart().startsWith('#')) continue

    const colon = line.indexOf(':')
    if (colon === -1) continue

    const key = line.slice(0, colon).trim()
    let value = line.slice(colon + 1).trim()
    if (value === '') continue

    const quoted = /^(['"])(.*)\1$/.exec(value)
    if (quoted) value = quoted[2]

    data[key] = value
  }

  return data
}

async function exists(path) {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

async function validateSkill(dirName) {
  const skillDir = join(skillsRoot, dirName)
  const skillMdPath = join(skillDir, 'SKILL.md')
  const where = `skills/${dirName}`

  if (!(await exists(skillMdPath))) {
    fail(where, 'missing SKILL.md')
    return
  }

  const raw = await readFile(skillMdPath, 'utf8')
  const data = parseFrontmatter(raw)

  if (!data) {
    fail(where, 'SKILL.md has no parseable `---` front matter block')
    return
  }

  for (const field of ['name', 'description']) {
    if (!data[field]) {
      fail(where, `front matter is missing required field \`${field}\``)
    } else if (typeof data[field] !== 'string') {
      fail(where, `front matter field \`${field}\` must be a string`)
    }
  }

  if (data.name && data.name !== dirName) {
    fail(where, `front matter name \`${data.name}\` does not match directory name \`${dirName}\``)
  }

  const mentioned = new Set(
    [...raw.matchAll(/references\/[\w.-]+\.(?:md|json)/g)].map((match) => match[0]),
  )

  for (const path of mentioned) {
    if (!(await exists(join(skillDir, path)))) {
      fail(where, `SKILL.md references \`${path}\`, which does not exist`)
    }
  }

  const referencesDir = join(skillDir, 'references')
  if (await exists(referencesDir)) {
    for (const entry of await readdir(referencesDir, { withFileTypes: true })) {
      if (!entry.isFile()) continue
      const rel = `references/${entry.name}`
      if (!mentioned.has(rel)) {
        warn(where, `\`${rel}\` is never mentioned by SKILL.md`)
      }
    }
  }
}

if (!(await exists(skillsRoot))) {
  console.error('No skills/ directory found.')
  process.exit(1)
}

const dirs = (await readdir(skillsRoot, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
  .map((entry) => entry.name)

if (dirs.length === 0) {
  console.error('skills/ contains no skill directories.')
  process.exit(1)
}

for (const dir of dirs) await validateSkill(dir)

for (const message of warnings) console.warn(`warn  ${message}`)

if (errors.length > 0) {
  for (const message of errors) console.error(`error ${message}`)
  console.error(`\n${errors.length} error(s) across ${dirs.length} skill(s).`)
  process.exit(1)
}

console.log(`${dirs.length} skill(s) valid: ${dirs.join(', ')}`)
console.log(`Checked from ${relative(process.cwd(), skillsRoot) || 'skills'}/`)
