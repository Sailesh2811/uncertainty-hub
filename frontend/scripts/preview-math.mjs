import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import katex from 'katex'
import { buildLessonTheorySource } from '../src/lib/lessonContent.js'
import { normalizeToLatex, KATEX_MACROS } from '../src/lib/mathNormalize.js'

const track = process.argv[2] || 'beginner'
const dir = join('../backend/content', track)

function extract(src) {
  const items = []
  const re = /<(MathText|Formula)\b[^>]*value=\{("(?:[^"\\]|\\.)*")\}[^>]*\/>/g
  let m
  while ((m = re.exec(src))) {
    try { items.push({ block: m[1] === 'Formula', raw: JSON.parse(m[2]) }) } catch {}
  }
  return items
}

let body = ''
for (const file of readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const lesson = JSON.parse(readFileSync(join(dir, file), 'utf8'))
  const src = buildLessonTheorySource(lesson)
  body += `<h2>${file}</h2>`
  const seen = new Set()
  for (const { block, raw } of extract(src)) {
    if (seen.has(raw)) continue
    seen.add(raw)
    const latex = normalizeToLatex(raw)
    let html
    try {
      html = katex.renderToString(latex, {
        macros: { ...KATEX_MACROS }, displayMode: block, throwOnError: true, strict: false,
      })
    } catch (e) {
      html = `<span class="err">RENDER ERROR: ${e.message}</span>`
    }
    body += `<div class="row"><div class="src">${raw.replace(/</g, '&lt;')}</div><div class="out">${html}</div></div>`
  }
}

const css = '../node_modules/katex/dist/katex.min.css'
const out = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${css}">
<style>
 body{background:#0e1116;color:#e6e6e6;font-family:system-ui;margin:0;padding:32px;max-width:900px;margin:auto}
 h2{margin:32px 0 12px;color:#7dd3fc;border-bottom:1px solid #333;padding-bottom:6px}
 .row{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:center;padding:10px 12px;border:1px solid #222;border-radius:8px;margin:8px 0;background:#151a21}
 .src{font-family:monospace;font-size:13px;color:#9aa4b2;white-space:pre-wrap}
 .out{font-size:18px;color:#fff}
 .katex{color:#fff}
 .err{color:#f87171;font-family:monospace}
</style></head><body>
<h1>Math render preview — ${track} track</h1>
<p style="color:#888">Left = source string · Right = rendered (exact app pipeline)</p>
${body}
</body></html>`

writeFileSync('math-preview.html', out)
console.log('Wrote frontend/math-preview.html')
