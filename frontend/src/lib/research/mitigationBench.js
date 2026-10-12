// Pure helpers for studio 22 (ErrorMitigationStudio.jsx, TrotterIsingLab.jsx):
// sweep settings, the chunked sweep runner, scoring and export. The physics
// is in errorMitigation.js; nothing here draws a number that module did not
// simulate.

import { createPoint, stepPoint, pointProgress, summarisePoint, KIM_GAINS } from './errorMitigation.js'

export const THETAS = [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4, Math.PI / 2]
export const STEP_VALUES = [1, 2, 3, 4, 5, 6, 8, 10]
export const QUBITS = [6, 8, 10, 12]

export const ERRORS = {
  low: { label: '0.5% per RZZ', p2: 0.005 },
  kim: { label: '1% per RZZ', p2: 0.01 },
  high: { label: '2% per RZZ', p2: 0.02 },
}

export const LEARN = {
  exact: { label: 'Learned exactly', scale: 1, blurb: 'Amplification and PEC use the true rates.' },
  low: { label: '20% too low', scale: 0.8, blurb: 'The learned model underestimates every rate by 20%.' },
  high: { label: '25% too high', scale: 1.25, blurb: 'The learned model overestimates every rate by 25%.' },
}

export const COHERENT = [0, 0.05, 0.1]

export const BUDGETS = {
  quick: { label: 'Quick', shots: 2000, blurb: '2,000 shots per method per point' },
  careful: { label: 'Careful', shots: 8000, blurb: '8,000 shots per method per point' },
  deep: { label: 'Deep', shots: 32000, blurb: '32,000 shots per method per point' },
}

export const METHODS = {
  raw: { label: 'Unmitigated' },
  zneLin: { label: 'ZNE, linear' },
  zneExp: { label: 'ZNE, exponential' },
  pec: { label: 'PEC' },
}

// Kim et al. Fig. 3a: Mz against theta_h after 5 Trotter steps, gains 1,
// 1.2, 1.6, exponential extrapolation. Here on a 12-qubit ring.
export const REPRO = { axis: 'theta', n: 12, steps: 5, thetaH: 0.6, error: 'kim', learn: 'exact', eps: 0, budget: 'careful' }

export const PREDICTIONS = ['PEC', 'ZNE, exponential', 'ZNE, linear', 'none of them']

export const pct = (x, digits = 1) => `${(x * 100).toFixed(digits)}%`

export function createSweep(settings, { scale = 1 } = {}) {
  const values = settings.axis === 'theta' ? THETAS : STEP_VALUES
  const shots = Math.max(16, Math.round(BUDGETS[settings.budget].shots * scale))
  const config = { ...settings, values, shots, p2: ERRORS[settings.error].p2, learnScale: LEARN[settings.learn].scale, gains: KIM_GAINS }
  return { config, cursor: 0, current: null, points: [], done: false }
}

export function stepSweep(sweep, budgetMs = 30, now = () => performance.now()) {
  const c = sweep.config
  const t0 = now()
  while (!sweep.done) {
    if (!sweep.current) {
      const x = c.values[sweep.cursor]
      sweep.current = createPoint({
        n: c.n,
        steps: c.axis === 'steps' ? x : c.steps,
        thetaH: c.axis === 'theta' ? x : c.thetaH,
        p2: c.p2, eps: c.eps, learnScale: c.learnScale, shots: c.shots, seed: c.seed, gains: c.gains,
      })
    }
    stepPoint(sweep.current, Math.max(1, budgetMs - (now() - t0)), now)
    if (sweep.current.done) {
      sweep.points.push({ x: c.values[sweep.cursor], ...summarisePoint(sweep.current) })
      sweep.current = null
      sweep.cursor++
      if (sweep.cursor >= c.values.length) sweep.done = true
    }
    if (now() - t0 >= budgetMs) break
  }
  return sweep
}

export function sweepProgress(sweep) {
  if (sweep.done) return 1
  const part = sweep.current ? pointProgress(sweep.current) : 0
  return Math.min(1, (sweep.cursor + part) / sweep.config.values.length)
}

// The estimate and its standard error for one method at one point.
export function estimate(pt, method) {
  if (method === 'raw') return { value: pt.raw.mean, se: pt.raw.se }
  if (method === 'pec') return { value: pt.pec.mean, se: pt.pec.se }
  const f = pt[method]
  return f && Number.isFinite(f.se) ? { value: f.value, se: f.se } : null
}

// For each method over a sweep: mean absolute error against the exact value,
// mean standard error, and how many points sit within 2 standard errors.
export function scoreSweep(points) {
  const out = {}
  for (const m of Object.keys(METHODS)) {
    const rows = points.map((p) => ({ e: estimate(p, m), exact: p.exact })).filter((r) => r.e)
    if (!rows.length) { out[m] = null; continue }
    const absErr = rows.reduce((a, r) => a + Math.abs(r.e.value - r.exact), 0) / rows.length
    const se = rows.reduce((a, r) => a + r.e.se, 0) / rows.length
    const within = rows.filter((r) => Math.abs(r.e.value - r.exact) <= 2 * r.e.se).length
    out[m] = { absErr, se, within, count: rows.length }
  }
  return out
}

export function configLabel(c) {
  return `n = ${c.n}, ${c.axis === 'theta' ? `${c.steps} steps, θh 0 to π/2` : `θh ${c.thetaH.toFixed(2)}, 1 to 10 steps`}, ${ERRORS[c.error].label}, model ${LEARN[c.learn].label.toLowerCase()}${c.eps ? `, coherent ε ${c.eps}` : ''}, ${BUDGETS[c.budget].label.toLowerCase()}, seed ${c.seed}`
}

export function sweepCSV(config, points) {
  const head = 'axis,x,n,steps,theta_h,p2_per_rzz,learn_scale,coherent_eps,shots_per_method,seed,exact,raw,raw_se,zne_G1,zne_G1_2,zne_G1_6,zne_lin,zne_lin_se,zne_exp,zne_exp_se,pec,pec_se,pec_gamma'
  const num = (v, d = 6) => (v === null || v === undefined || !Number.isFinite(v) ? '' : v.toFixed(d))
  const rows = points.map((p) => [
    config.axis, num(p.x, 4), config.n, config.axis === 'steps' ? p.x : config.steps, num(config.axis === 'theta' ? p.x : config.thetaH, 4),
    config.p2, config.learnScale, config.eps, config.shots, config.seed, num(p.exact), num(p.raw.mean), num(p.raw.se),
    ...p.zne.map((z) => num(z.mean)), num(p.zneLin?.value), num(p.zneLin?.se), num(p.zneExp?.value), num(p.zneExp?.se), num(p.pec.mean), num(p.pec.se), num(p.gamma, 3),
  ].join(','))
  return [head, ...rows].join('\n')
}

export function notebookSummary(config, points) {
  const s = scoreSweep(points)
  const line = (m) => (s[m] ? `${METHODS[m].label} ${s[m].absErr.toFixed(3)} (σ ≈ ${s[m].se.toFixed(3)}, ${s[m].within} of ${s[m].count} within 2σ)` : `${METHODS[m].label} n/a`)
  return [
    `Setup: Trotterized transverse-field Ising model on a ring, ${configLabel(config)}. RZZ(−π/2) then RX(θh) per step, sparse Pauli-Lindblad noise after every RZZ layer, simulated by trajectories. ZNE by probabilistic error amplification at G = ${config.gains.join(', ')}; PEC by sampling the inverse channel.`,
    `Mean absolute error against the exact Mz over ${points.length} points: ${['raw', 'zneLin', 'zneExp', 'pec'].map(line).join('; ')}.`,
  ].join(' ')
}
