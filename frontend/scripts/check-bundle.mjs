#!/usr/bin/env node
//
// Bundle budget. Fails the build if the *eager* payload grows past what a
// first paint can afford.
//
//   node scripts/check-bundle.mjs          (after `npm run build`)
//   node scripts/check-bundle.mjs --json
//
// WHY THIS EXISTS RATHER THAN THE BUILT-IN WARNING
// Rolldown's chunkSizeWarningLimit measures every chunk the same way, so it
// shouts about `vendor-three` (905 kB, behind a lazy route, downloaded by the
// two people who scroll to the 3-D figure) and says nothing at all about a
// 200 kB library that quietly joined the entry graph. Chunk size is not the
// number that hurts; *what index.html has to fetch before it can paint* is.
//
// It has already caught the real thing: React's own runtime was being claimed
// by the `vendor-three` group, which forced index.html to preload 918 kB of
// WebGL on every route including /login. Nothing in the build output said so —
// the totals looked identical, because the bytes had simply moved. The only
// visible symptom was a `<link rel="modulepreload">` nobody reads.
//
// The eager set is exactly what index.html names: the entry module, everything
// it static-imports (emitted as modulepreload), and the stylesheets. A lazily
// imported chunk is fetched by the runtime on navigation and never appears
// here, which is the whole point.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const dist = resolve(here, '..', 'dist')

// Budgets in gzipped bytes, which is what crosses the wire. Set a little above
// today's figures: enough headroom for ordinary growth, tight enough that a
// whole new library cannot slip in unnoticed.
//
// Raising one of these is a decision, not a formality. Before you do, check
// that the thing that grew actually has to load before first paint — the usual
// answer is that it does not, and belongs behind a lazy import or a
// codeSplitting group with a lower priority than vendor-react.
//
// Both were lowered once the eager set was cut down to what a first paint
// actually needs: supabase-js moved behind a dynamic import (lib/supabaseClient.js)
// and index.css was split into route-scoped stylesheets. The old ceilings would
// have let either one walk straight back in.
const BUDGET = {
  js: 160 * 1024,   // eager JavaScript, gzipped (134 kB today)
  css: 30 * 1024,   // eager CSS, gzipped (18 kB today)
}

// A chunk this large is worth a second look even when it is lazy: it is a
// whole page load for whoever opens that route on a phone. Advisory only.
const FAT_CHUNK = 150 * 1024 // gzipped

const JSON_OUT = process.argv.includes('--json')

if (!existsSync(join(dist, 'index.html'))) {
  console.error('check:bundle — no dist/index.html. Run `npm run build` first.')
  process.exit(2)
}

const html = readFileSync(join(dist, 'index.html'), 'utf-8')

const hrefs = (re) => [...html.matchAll(re)].map((m) => m[1].replace(/^\//, ''))
const eagerJs = [
  ...hrefs(/<script[^>]+src="([^"]+\.js)"/g),
  ...hrefs(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g),
]
const eagerCss = hrefs(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)

const gz = (rel) => gzipSync(readFileSync(join(dist, rel))).length
const kb = (n) => (n / 1024).toFixed(1).padStart(7) + ' kB'

const measure = (files) =>
  files
    .map((f) => ({ file: f, gzip: gz(f) }))
    .sort((a, b) => b.gzip - a.gzip)

const js = measure(eagerJs)
const css = measure(eagerCss)
const jsTotal = js.reduce((n, f) => n + f.gzip, 0)
const cssTotal = css.reduce((n, f) => n + f.gzip, 0)

// Everything the build emitted, so the advisory list can name lazy chunks the
// eager set never mentions. Read off disk rather than the manifest: a shared
// vendor chunk is not any source module's entry, so the manifest does not list
// it — and those are exactly the chunks worth watching.
const allChunks = readdirSync(join(dist, 'assets'))
  .filter((f) => f.endsWith('.js'))
  .map((f) => ({ file: `assets/${f}`, gzip: gz(`assets/${f}`) }))
  .sort((a, b) => b.gzip - a.gzip)

if (JSON_OUT) {
  console.log(JSON.stringify({ budget: BUDGET, js, css, jsTotal, cssTotal }, null, 2))
} else {
  console.log('\nEager payload — what index.html fetches before first paint\n')
  for (const f of js) console.log(`  ${kb(f.gzip)}  ${f.file}`)
  console.log(`  ${'—'.repeat(9)}  JS total (budget ${(BUDGET.js / 1024).toFixed(0)} kB)`)
  console.log(`  ${kb(jsTotal)}\n`)
  for (const f of css) console.log(`  ${kb(f.gzip)}  ${f.file}`)
  console.log(`  ${'—'.repeat(9)}  CSS total (budget ${(BUDGET.css / 1024).toFixed(0)} kB)`)
  console.log(`  ${kb(cssTotal)}\n`)

  const fat = allChunks.filter((c) => c.gzip > FAT_CHUNK && !eagerJs.includes(c.file))
  if (fat.length) {
    console.log('Lazy chunks over 150 kB gzipped (not a failure — check they stay lazy):')
    for (const f of fat) console.log(`  ${kb(f.gzip)}  ${f.file}`)
    console.log()
  }
}

const over = []
if (jsTotal > BUDGET.js) over.push(['JS', jsTotal, BUDGET.js])
if (cssTotal > BUDGET.css) over.push(['CSS', cssTotal, BUDGET.css])

if (over.length) {
  for (const [kind, got, max] of over) {
    console.error(
      `check:bundle — eager ${kind} is ${(got / 1024).toFixed(1)} kB gzipped, ` +
      `over the ${(max / 1024).toFixed(0)} kB budget by ${((got - max) / 1024).toFixed(1)} kB.`
    )
  }
  console.error(
    '\nSomething joined the first-paint graph. Find it by diffing the list above\n' +
    'against the last green build, then either lazy-import it or give it a\n' +
    'codeSplitting group in vite.config.js. Raise the budget only once you have\n' +
    'established that it genuinely has to load before anything can render.'
  )
  process.exit(1)
}

console.log('check:bundle — eager payload within budget.')
