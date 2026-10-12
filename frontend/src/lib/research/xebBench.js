// Pure helpers for studio 20 (RCSXEBStudio.jsx and PorterThomasLab.jsx):
// sweep settings, chunked sweep runners, fits and export. The physics is in
// rcsXeb.js; nothing here draws a number that module did not compute.

import {
  createNoisyRun, stepNoisy, noisySummary, spoofOverRun, anticoncentrationSweep,
  renyi2Middle, idealDistribution, SYCAMORE, sycamorePrediction,
} from './rcsXeb.js'

export const NOISE_PRESETS = {
  sycamore: { label: 'Sycamore 2019', e1: SYCAMORE.e1, e2: SYCAMORE.e2, er: SYCAMORE.er, blurb: 'Mean simultaneous Pauli errors: 0.16% per single-qubit gate, 0.62% per CZ, 3.77% readout (Arute et al., supplement Table 2).' },
  noisy: { label: 'Noisier chip', e1: 0.004, e2: 0.02, er: 0, blurb: '0.4% and 2% gate errors, perfect readout: roughly three times Sycamore per gate.' },
  custom: { label: 'Custom', blurb: 'Set each error rate yourself.' },
}

export const MODELS = {
  pauli: { label: 'Pauli errors in the circuit', blurb: 'Random X, Y, Z errors inserted after gates, one trajectory at a time, and bit flips at readout. The true fidelity is known.' },
  white: { label: 'Global white noise', blurb: 'The textbook shortcut: draw from f p + (1 − f) uniform with f the digital model. XEB returns f by construction.' },
}

export const XEB_PRECISIONS = {
  quick: { label: 'Quick', trajectories: 300, blurb: '300 trajectories, 2,400 shots a point' },
  careful: { label: 'Careful', trajectories: 1200, blurb: '1,200 trajectories, 9,600 shots' },
  deep: { label: 'Deep', trajectories: 4000, blurb: '4,000 trajectories, 32,000 shots' },
}

export const DEPTH_VALUES = [2, 4, 6, 8, 10, 12, 14, 16, 20, 24]
export const QUBIT_VALUES = [4, 6, 8, 10, 12]
export const SHOTS_PER_TRAJECTORY = 8
export const INSTANCES = 4

export const XEB_REPRO = { axis: 'depth', n: 8, depth: 16, preset: 'sycamore', model: 'pauli', precision: 'careful' }

export const pct = (x, digits = 1) => `${(x * 100).toFixed(digits)}%`

export function errorsFor(settings) {
  const p = NOISE_PRESETS[settings.preset]
  return settings.preset === 'custom' ? { e1: settings.e1, e2: settings.e2, er: settings.er } : { e1: p.e1, e2: p.e2, er: p.er }
}

// --- XEB sweep -------------------------------------------------------------------

export function createXebSweep(settings, { scale = 1 } = {}) {
  const { e1, e2, er } = errorsFor(settings)
  const values = settings.axis === 'depth' ? DEPTH_VALUES : QUBIT_VALUES
  const trajectories = Math.max(16, Math.round(XEB_PRECISIONS[settings.precision].trajectories * scale))
  const config = { ...settings, e1, e2, er, values, trajectories }
  return { config, cursor: 0, run: null, points: [], done: false }
}

// Advance the sweep for about `budgetMs`. Mutates and returns it.
export function stepXebSweep(sweep, budgetMs = 30, now = () => performance.now()) {
  const c = sweep.config
  const t0 = now()
  while (!sweep.done) {
    if (!sweep.run) {
      const x = c.values[sweep.cursor]
      sweep.run = createNoisyRun({
        n: c.axis === 'depth' ? c.n : x,
        depth: c.axis === 'depth' ? x : c.depth,
        e1: c.e1, e2: c.e2, er: c.er,
        trajectories: c.trajectories,
        shotsPerTrajectory: SHOTS_PER_TRAJECTORY,
        seed: c.seed, circuitSeed: c.circuitSeed, instances: INSTANCES, model: c.model,
      })
    }
    stepNoisy(sweep.run, 10)
    if (sweep.run.done >= c.trajectories) {
      const s = noisySummary(sweep.run)
      const sp = spoofOverRun(sweep.run)
      sweep.points.push({ x: c.values[sweep.cursor], n: sweep.run.config.n, depth: sweep.run.config.depth, ...s, spoof: sp.xeb, spoofErr: sp.err, dropped: sp.dropped })
      sweep.run = null
      sweep.cursor++
      if (sweep.cursor >= c.values.length) sweep.done = true
    }
    if (now() - t0 >= budgetMs) break
  }
  return sweep
}

export function xebProgress(sweep) {
  if (sweep.done) return 1
  const c = sweep.config
  const part = sweep.run ? sweep.run.done / c.trajectories : 0
  return Math.min(1, (sweep.cursor + part) / c.values.length)
}

export function ratioOf(pt) {
  if (!pt || pt.fidelity <= 0) return null
  const r = pt.xeb / pt.fidelity
  const rel = Math.hypot(pt.xebErr / Math.max(Math.abs(pt.xeb), 1e-12), pt.fidelityErr / pt.fidelity)
  return { value: r, err: Math.abs(r) * rel }
}

// First x where the spoofer is within 2 standard errors of the device or above it.
export function spoofMatch(points) {
  return points.find((p) => p.spoof >= p.xeb - 2 * Math.hypot(p.xebErr, p.spoofErr)) || null
}

export function xebCSV(config, points) {
  const head = 'axis,x,n,depth,e1,e2,er,model,seed,trajectories,shots,xeb,xeb_err,xeb_raw,true_fidelity,true_fidelity_err,digital_model,spoof_xeb,spoof_err,cz_dropped_by_spoofer'
  const rows = points.map((p) => [config.axis, p.x, p.n, p.depth, config.e1, config.e2, config.er, config.model, config.seed, p.trajectories, p.shots,
    p.xeb.toFixed(6), p.xebErr.toFixed(6), p.xebRaw.toFixed(6), p.fidelity.toFixed(6), p.fidelityErr.toFixed(6), p.predicted.toFixed(6), p.spoof.toFixed(6), p.spoofErr.toFixed(6), p.dropped].join(','))
  return [head, ...rows].join('\n')
}

export function xebSummary(config, points) {
  const last = points[points.length - 1]
  const lines = [
    `Setup: 1D brickwork random circuits (Haar single-qubit gates, CZ), ${config.axis === 'depth' ? `n = ${config.n}, depth from ${config.values[0]} to ${config.values[config.values.length - 1]}` : `depth ${config.depth}, n from ${config.values[0]} to ${config.values[config.values.length - 1]}`}, ${MODELS[config.model].label.toLowerCase()}, e1 = ${pct(config.e1, 2)}, e2 = ${pct(config.e2, 2)}, readout ${pct(config.er, 2)}, ${config.trajectories} trajectories over ${INSTANCES} circuits per point, seed ${config.seed}.`,
  ]
  if (last) {
    const r = ratioOf(last)
    lines.push(`At ${config.axis === 'depth' ? `depth ${last.x}` : `n = ${last.x}`}: XEB ${last.xeb.toFixed(3)} ± ${last.xebErr.toFixed(3)}, true fidelity ${last.fidelity.toFixed(3)} ± ${last.fidelityErr.toFixed(3)}, digital model ${last.predicted.toFixed(3)}, XEB/fidelity ${r ? `${r.value.toFixed(2)} ± ${r.err.toFixed(2)}` : 'n/a'}; cut spoofer ${last.spoof.toFixed(3)}.`)
  }
  return lines.join(' ')
}

export const SYCAMORE_LINE = { model: sycamorePrediction(), measured: SYCAMORE.measured, measuredErr: SYCAMORE.measuredErr }

// --- scrambling sweep (Porter-Thomas tool) ------------------------------------------------

export const SCRAMBLE_DEPTHS = [1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 20, 24]
export const SCRAMBLE_REPRO = { ns: [4, 6, 8, 10, 12], instances: 20 }
export const TOL = 0.05

export const zHaar = (n) => (2 * 2 ** n) / (2 ** n + 1)
export const s2Haar = (n) => {
  const dA = 2 ** (n >> 1), dB = 2 ** (n - (n >> 1))
  return -Math.log2((dA + dB) / (dA * dB + 1))
}

export function createScrambleSweep({ ns, instances, seed }) {
  const jobs = []
  for (const n of ns) for (const depth of SCRAMBLE_DEPTHS) jobs.push({ n, depth })
  return { config: { ns: [...ns].sort((a, b) => a - b), instances, seed, depths: SCRAMBLE_DEPTHS }, jobs, cursor: 0, rows: [], done: jobs.length === 0 }
}

export function stepScrambleSweep(sweep, budgetMs = 30, now = () => performance.now()) {
  const t0 = now()
  while (!sweep.done) {
    const { n, depth } = sweep.jobs[sweep.cursor]
    const [row] = anticoncentrationSweep(n, [depth], sweep.config.instances, sweep.config.seed)
    sweep.rows.push({ n, ...row, excess: row.Z - zHaar(n) })
    sweep.cursor++
    if (sweep.cursor >= sweep.jobs.length) sweep.done = true
    if (now() - t0 >= budgetMs) break
  }
  return sweep
}

// Least squares y = a + b x.
function line(xs, ys) {
  const m = xs.length
  const mx = xs.reduce((s, v) => s + v, 0) / m
  const my = ys.reduce((s, v) => s + v, 0) / m
  let sxy = 0, sxx = 0
  for (let i = 0; i < m; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2 }
  const b = sxy / sxx
  return { a: my - b * mx, b }
}

// Fit ln(excess) against depth over the points where the excess is clearly
// resolved (more than 3 standard errors above zero). Returns the factor per
// cycle, the amplitude at depth 0 and the depth where the fit reaches TOL of
// the Haar value. Needs at least 3 points.
export function fitExcess(rows, n) {
  const pts = rows.filter((r) => r.n === n && r.excess > 3 * r.zErr && r.excess > 0)
  if (pts.length < 3) return null
  const { a, b } = line(pts.map((r) => r.depth), pts.map((r) => Math.log(r.excess)))
  if (b >= 0) return null
  return {
    n,
    perCycle: Math.exp(b),
    amp: Math.exp(a),
    depthStar: (Math.log(TOL * zHaar(n)) - a) / b,
    used: pts.length,
  }
}

// Entanglement growth: slope of S2 against depth while S2 is below 70% of
// its Haar value.
export function fitVelocity(rows, n) {
  const pts = rows.filter((r) => r.n === n && r.S2 > 0 && r.S2 < 0.7 * s2Haar(n))
  if (pts.length < 3) return null
  return { n, bitsPerCycle: line(pts.map((r) => r.depth), pts.map((r) => r.S2)).b, used: pts.length }
}

export function scrambleCSV(config, rows) {
  const head = 'n,depth,instances,seed,Z_mean,Z_err,Z_haar,excess,S2_mean,S2_err,S2_haar'
  return [head, ...rows.map((r) => [r.n, r.depth, config.instances, config.seed, r.Z.toFixed(6), r.zErr.toFixed(6), zHaar(r.n).toFixed(6), r.excess.toFixed(6), r.S2.toFixed(4), r.sErr.toFixed(4), s2Haar(r.n).toFixed(4)].join(','))].join('\n')
}

export function oneCircuit(n, depth, seed) {
  const d = idealDistribution(n, depth, seed)
  return { ...d, ent: renyi2Middle(d.state) }
}
