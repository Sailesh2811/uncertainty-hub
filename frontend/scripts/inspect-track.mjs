import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import katex from 'katex'
import { buildLessonTheorySource } from '../src/lib/lessonContent.js'
import { normalizeToLatex, KATEX_MACROS } from '../src/lib/mathNormalize.js'

const track = process.argv[2] || 'beginner'
const here = dirname(fileURLToPath(import.meta.url))
const dir = join(here, '../../backend/content', track)

function extractMath(src) {
  const out = []
  const re = /<(MathText|Formula)\b[^>]*value=\{("(?:[^"\\]|\\.)*")\}[^>]*\/>/g
  let m
  while ((m = re.exec(src))) {
    try { out.push(JSON.parse(m[2])) } catch {}
  }
  const dollar = /\$\$?([^$]+)\$\$?/g
  while ((m = dollar.exec(src))) out.push(m[1])
  return out
}

// Prose left after stripping typeset components — anything math-like here LEAKS.
function proseLeaks(src) {
  const prose = src
    .replace(/<MathText[^>]*\/>/g, ' ')
    .replace(/<Formula[^>]*\/>/g, ' ')
    .replace(/<GateSequence[\s\S]*?\/>/g, ' ')
    .replace(/<Timeline[\s\S]*?\/>/g, ' ')
    .replace(/\$\$?[^$]+\$\$?/g, ' ')
  const leaks = []
  const patterns = [
    ['raw LaTeX cmd', /\\[a-zA-Z]{2,}/g],
    ['caret/underscore script', /[A-Za-z0-9)\]]\^[A-Za-z0-9({]|[A-Za-z0-9)\]]_[A-Za-z0-9({]/g],
    ['unicode ket', /\|[^|\s]{1,4}[>⟩]/g],
    ['inline slash frac', /(?<![\w/])[0-9]\s*\/\s*(?:√|sqrt|[0-9])/g],
    ['mojibake', /Ã|Â|â€|Î|Ïˆ/g],
  ]
  for (const [label, re] of patterns) {
    const found = prose.match(re)
    if (found) leaks.push(`${label}: ${[...new Set(found)].slice(0, 6).join('  ')}`)
  }
  return leaks
}

for (const file of readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const lesson = JSON.parse(readFileSync(join(dir, file), 'utf8'))
  const src = buildLessonTheorySource(lesson)
  console.log('\n' + '='.repeat(70))
  console.log(file)
  console.log('='.repeat(70))
  const maths = extractMath(src)
  let n = 0
  for (const v of maths) {
    const L = normalizeToLatex(v)
    let status = 'OK '
    try { katex.renderToString(L, { macros: { ...KATEX_MACROS }, throwOnError: true, strict: false }) }
    catch (e) { status = 'ERR'; }
    console.log(`[${status}] ${v}`)
    if (L !== v) console.log(`      tex: ${L}`)
    n++
  }
  console.log(`(${n} math expressions)`)
  const leaks = proseLeaks(src)
  if (leaks.length) {
    console.log('--- PROSE LEAKS ---')
    leaks.forEach(l => console.log('  ! ' + l))
  }
}
