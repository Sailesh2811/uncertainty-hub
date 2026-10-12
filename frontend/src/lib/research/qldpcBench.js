// Pure helpers for studio 21 (QLDPCStudio.jsx and OverheadLab.jsx): sweep
// settings, the chunked sweep runner, crossings and export. The physics is
// in qldpc.js; nothing here draws a number that module did not compute.

import { CODES, FAMILIES, NOISE, DECODERS, ROFFE, codeFor, batch, mulberry32, mixSeed } from './qldpc.js'
import { estimateCrossing, wilson } from './surfaceCode.js'

export const PRECISIONS = {
  quick: { label: 'Quick', targetFails: 100, maxShots: 1500, blurb: 'up to 100 failures or 1,500 shots a point' },
  careful: { label: 'Careful', targetFails: 500, maxShots: 6000, blurb: 'up to 500 failures or 6,000 shots' },
  deep: { label: 'Deep', targetFails: 1500, maxShots: 30000, blurb: 'up to 1,500 failures or 30,000 shots' },
}

export const RANGES = {
  wide: { label: '2% to 12%', ps: [0.02, 0.04, 0.06, 0.08, 0.1, 0.12] },
  zoom: { label: '8% to 11%', ps: [0.08, 0.09, 0.1, 0.11] },
  low: { label: '1% to 5%', ps: [0.01, 0.02, 0.03, 0.04, 0.05] },
}

export const LAMBDAS = [8, 20, 60]

// Roffe et al. Table III, toric code, BP+OSD-0. They used L = 9 to 15; the
// browser runs L = 5, 7, 9, so finite size moves the crossing.
export const REPRO = { family: 'toric', decoder: 'osd0', model: 'bitflip', range: 'zoom', precision: 'careful', lambda: 20 }

export const PREDICTIONS = ['below 8%', '8% to 9%', '9% to 10%', '10% to 11%', 'above 11%', 'no crossing']

export const pct = (x, digits = 1) => `${(x * 100).toFixed(digits)}%`

export const BATCH = 25

export function createSweep(settings) {
  const codes = FAMILIES[settings.family].codes
  const ps = RANGES[settings.range].ps
  const pr = PRECISIONS[settings.precision]
  const config = { ...settings, codes, ps, targetFails: pr.targetFails, maxShots: pr.maxShots }
  const jobs = []
  codes.forEach((key, ci) => {
    for (const p of ps) {
      jobs.push({ key, p, fails: 0, shots: 0, ms: 0, lightest: 0, converged: 0, rng: mulberry32(mixSeed(settings.seed, ci + 1, Math.round(p * 1e6))) })
    }
  })
  return { config, jobs, cursor: 0, done: jobs.length === 0 }
}

const jobDone = (job, c) => job.fails >= c.targetFails || job.shots >= c.maxShots

// Run batches for about `budgetMs`. Mutates and returns the sweep. Each job
// has its own stream keyed by (seed, code, p), so a result does not depend on
// chunking, and two decoders run with one seed see the same errors.
export function stepSweep(sweep, budgetMs = 30, now = () => performance.now()) {
  const c = sweep.config
  const t0 = now()
  while (!sweep.done) {
    const job = sweep.jobs[sweep.cursor]
    if (jobDone(job, c)) {
      sweep.cursor++
      if (sweep.cursor >= sweep.jobs.length) sweep.done = true
      continue
    }
    const n = Math.min(BATCH, c.maxShots - job.shots)
    const s = now()
    const r = batch(codeFor(job.key), job.p, c.model, c.decoder, n, job.rng, { lambda: c.lambda })
    job.ms += now() - s
    job.shots += n
    job.fails += r.fails
    job.converged += r.converged
    if (r.lightest && (!job.lightest || r.lightest < job.lightest)) job.lightest = r.lightest
    if (now() - t0 >= budgetMs) break
  }
  return sweep
}

export function sweepProgress(sweep) {
  if (sweep.done) return 1
  const c = sweep.config
  const job = sweep.jobs[sweep.cursor]
  const part = job ? Math.max(job.fails / c.targetFails, job.shots / c.maxShots) : 0
  return Math.min(1, (sweep.cursor + Math.min(1, part)) / sweep.jobs.length)
}

export function sweepPoints(sweep) {
  return sweep.jobs.filter((j) => j.shots > 0).map(({ key, p, fails, shots, ms, lightest, converged }) => ({ key, p, fails, shots, ms, lightest, converged }))
}

export const seriesOf = (points, key) => points.filter((q) => q.key === key).sort((a, b) => a.p - b.p)

// Crossings of each adjacent pair, then of the smallest and largest code.
// The headline is the extreme pair: with three sizes the two smallest gaps
// are noisy, and the widest pair resolves the crossing best.
export function crossingsOf(points, codes) {
  const out = []
  for (let i = 0; i + 1 < codes.length; i++) {
    const x = estimateCrossing(seriesOf(points, codes[i]), seriesOf(points, codes[i + 1]))
    if (x) out.push({ small: codes[i], big: codes[i + 1], ...x })
  }
  if (codes.length > 2) {
    const x = estimateCrossing(seriesOf(points, codes[0]), seriesOf(points, codes[codes.length - 1]))
    if (x) out.push({ small: codes[0], big: codes[codes.length - 1], extreme: true, ...x })
  }
  return out
}

export function headline(crossings) {
  const ext = crossings.find((c) => c.extreme && c.p !== null)
  return ext || [...crossings].reverse().find((c) => c.p !== null) || null
}

// Lightest logical residual seen per code, over every point of the sweep.
export function lightestOf(points, codes) {
  return codes.map((key) => {
    const ws = seriesOf(points, key).map((q) => q.lightest).filter(Boolean)
    return { key, seen: ws.length ? Math.min(...ws) : 0, d: CODES[key].d }
  })
}

export const expectedFor = (c) => (c.family === 'toric' && c.model === 'bitflip'
  ? (c.decoder === 'osd0' ? { p: ROFFE.osd0, err: ROFFE.osd0Err, src: 'Roffe et al., Table III (L = 9 to 15)' }
    : c.decoder === 'osdcs' ? { p: ROFFE.osdcs, err: ROFFE.osdcsErr, src: `Roffe et al., Table III (λ = ${ROFFE.lambda})` }
      : c.decoder === 'mwpm' ? { p: 0.103, err: 0.001, src: 'Wang, Harrington and Preskill (studio 19 reproduces it)' } : null)
  : null)

export function configLabel(c) {
  return `${FAMILIES[c.family].label}, ${NOISE[c.model].label.toLowerCase()}, ${DECODERS[c.decoder].label}${c.decoder === 'osdcs' ? ` (λ = ${c.lambda})` : ''}, p ${RANGES[c.range].label}, ${PRECISIONS[c.precision].label.toLowerCase()}, seed ${c.seed}`
}

export function sweepCSV(config, points) {
  const head = 'family,noise_model,decoder,lambda,seed,code,n,k,d,p,shots,failures,block_error_rate,wilson_lo,wilson_hi,bp_converged,lightest_logical_seen,us_per_shot'
  const rows = config.codes.flatMap((key) => seriesOf(points, key).map((q) => {
    const code = codeFor(key)
    const w = wilson(q.fails, q.shots)
    return [config.family, config.model, config.decoder, config.decoder === 'osdcs' ? config.lambda : '', config.seed, key, code.n, code.k, code.d, q.p, q.shots, q.fails,
      w.rate.toFixed(6), w.lo.toFixed(6), w.hi.toFixed(6), q.converged, q.lightest || '', ((q.ms * 1000) / q.shots).toFixed(0)].join(',')
  }))
  return [head, ...rows].join('\n')
}

export function notebookSummary(config, points) {
  const cross = headline(crossingsOf(points, config.codes))
  const name = (key) => CODES[key].short
  const lines = [
    `Setup: ${FAMILIES[config.family].label.toLowerCase()} (${config.codes.map(name).join(', ')}), code capacity (perfect syndromes), ${NOISE[config.model].label.toLowerCase()} noise, ${DECODERS[config.decoder].label}${config.decoder === 'osdcs' ? ` with λ = ${config.lambda}` : ''}, p from ${pct(config.ps[0])} to ${pct(config.ps[config.ps.length - 1])}, ${PRECISIONS[config.precision].blurb}, seed ${config.seed}. A shot fails if any of the k logical qubits is hit.`,
  ]
  if (cross) lines.push(`Result: ${name(cross.small)} and ${name(cross.big)} cross at p = ${pct(cross.p, 2)} ± ${pct(cross.err, 2)} (1σ, linear interpolation between ${pct(cross.bracket[0])} and ${pct(cross.bracket[1])}).`)
  else lines.push('Result: no crossing in this range.')
  const light = lightestOf(points, config.codes).filter((l) => l.seen)
  if (light.length) lines.push(`Lightest logical residual seen: ${light.map((l) => `${name(l.key)} weight ${l.seen} (d = ${l.d})`).join('; ')}.`)
  lines.push(`Points: ${points.length}, shots: ${points.reduce((a, q) => a + q.shots, 0).toLocaleString()}.`)
  return lines.join(' ')
}
