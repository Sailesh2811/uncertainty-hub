// The site's voice bans the em dash and the en dash from everything a reader
// sees: lesson JSON, assessment JSON, and every string or JSX text in the
// frontend source. Code comments keep theirs (CLAUDE.md), so comments are
// blanked before the scan. quantumText.js is the one exception: it maps
// mojibake back to the real characters on purpose.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const src = join(here, '..')
const content = join(here, '..', '..', '..', 'backend', 'content')
const DASH = /[—–]/

function walk(dir, keep) {
  const out = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walk(p, keep))
    else if (keep(p)) out.push(p)
  }
  return out
}

const blank = m => m.replace(/[^\n]/g, ' ')
function withoutComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(^|[^:'"`\\])\/\/[^\n]*/gm, (m, pre) => pre + blank(m.slice(pre.length)))
}

describe('no en or em dashes in reader-facing text', () => {
  it('backend content JSON', () => {
    const offenders = walk(content, p => p.endsWith('.json'))
      .filter(p => DASH.test(readFileSync(p, 'utf-8')))
      .map(p => relative(content, p))
    expect(offenders).toEqual([])
  })

  it('frontend source outside comments', () => {
    // .ts/.tsx is the 3D hardware labs (src/labs), held to the same voice.
    const files = walk(src, p => /\.(jsx?|tsx?|css)$/.test(p) && !/\.test\.[jt]sx?$/.test(p) && !/quantumText\.js$/.test(p))
    const offenders = []
    for (const p of files) {
      const lines = withoutComments(readFileSync(p, 'utf-8')).split('\n')
      lines.forEach((line, i) => { if (DASH.test(line)) offenders.push(`${relative(src, p)}:${i + 1}`) })
    }
    expect(offenders).toEqual([])
    // A read of every source file: about 2 s alone, past the 5 s default when
    // the full suite has every core busy. The work is I/O, not a hang.
  }, 30_000)
})
