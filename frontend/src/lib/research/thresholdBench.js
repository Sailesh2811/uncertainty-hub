// Pure helpers for the threshold bench (components/research/SurfaceCodeStudio.jsx):
// sweep settings, the expected thresholds, analysis of a finished sweep and
// its export. Kept out of the component file so Fast Refresh keeps working
// and so the tests can reach them without mounting anything.

import {
  NOISE_MODELS, DECODERS, wilson, estimateCrossing, suppression, seriesOf,
} from './surfaceCode.js'

export const PRECISIONS = {
  quick: { label: 'Quick', blurb: '200 failures or 2,000 shots per point', targetFails: 200, maxShots: 2000 },
  careful: { label: 'Careful', blurb: '1,000 failures or 20,000 shots', targetFails: 1000, maxShots: 20000 },
  deep: { label: 'Deep', blurb: '5,000 failures or 100,000 shots', targetFails: 5000, maxShots: 100000 },
}

export const RANGES = {
  wide: { label: '4% to 20%', blurb: 'Find the crossing' },
  below: { label: '1% to 5%', blurb: 'Measure the suppression Λ' },
  zoom: { label: 'Zoom', blurb: '±2% around a point, steps of 0.5%' },
}

export const round3 = (x) => Math.round(x * 1000) / 1000

export function gridFor(range, centre = 0.1) {
  if (range === 'below') return [0.01, 0.02, 0.03, 0.04, 0.05]
  if (range === 'zoom') {
    const ps = []
    for (let k = -4; k <= 4; k++) ps.push(round3(centre + k * 0.005))
    return ps.filter((p) => p > 0 && p < 0.5)
  }
  return [0.04, 0.06, 0.08, 0.1, 0.12, 0.14, 0.16, 0.18, 0.2]
}

// What the literature or a short derivation says the crossing should be.
export const EXPECTED = {
  'mwpm|bitflip': { p: 0.103, src: 'Wang, Harrington, Preskill 2003' },
  'mwpm|independent': { p: 0.103, src: 'each sector alone, Wang et al. 2003' },
  'mwpm|depolarizing': { p: 0.155, src: '10.3% × 3/2: each sector sees 2p/3' },
  'uf|bitflip': { p: 0.099, src: 'Delfosse and Nickerson 2017' },
  'uf|independent': { p: 0.099, src: 'each sector alone, Delfosse and Nickerson' },
}

export const PREDICTIONS = ['below 6%', '6% to 9%', '9% to 12%', '12% to 16%', 'above 16%', 'no crossing']

export const REPRO = { model: 'bitflip', decoder: 'mwpm', distances: [3, 5, 7], range: 'zoom', centre: 0.1, precision: 'careful' }


export const pct = (x, digits = 1) => `${(x * 100).toFixed(digits)}%`

// Crossings of each adjacent pair of distances, smallest first.
export function crossingsOf(points, distances) {
  const ds = [...distances].sort((a, b) => a - b)
  const out = []
  for (let i = 0; i + 1 < ds.length; i++) {
    const x = estimateCrossing(seriesOf(points, ds[i]), seriesOf(points, ds[i + 1]))
    if (x) out.push({ small: ds[i], big: ds[i + 1], ...x })
  }
  return out
}

// The crossing of the two largest distances that cross, the least biased by
// finite size.
export const headline = (crossings) => [...crossings].reverse().find((c) => c.p !== null) || null

// Lambda = p_L(d) / p_L(d + 2) for each p with at least MIN_FAILS failures in
// both: below that the ratio is noise (two failures against one is "2 ± 2").
export const MIN_FAILS = 10

// Lambda = p_L(d) / p_L(d + 2) for each p where both points qualify.
export function lambdasOf(points, distances) {
  const ds = [...distances].sort((a, b) => a - b)
  const rows = []
  for (let i = 0; i + 1 < ds.length; i++) {
    if (ds[i + 1] - ds[i] !== 2) continue
    for (const s of seriesOf(points, ds[i])) {
      const b = points.find((x) => x.d === ds[i + 1] && Math.abs(x.p - s.p) < 1e-12)
      const lam = b && s.fails >= MIN_FAILS && b.fails >= MIN_FAILS ? suppression(s, b) : null
      if (lam) rows.push({ p: s.p, small: ds[i], big: ds[i + 1], ...lam })
    }
  }
  return rows
}

export function configLabel(c) {
  return `${NOISE_MODELS[c.model].label}, ${DECODERS[c.decoder].label}, d = ${c.distances.join(' ')}, p ${c.range === 'zoom' ? `${pct(c.centre)} ± 2%` : RANGES[c.range].label}, ${PRECISIONS[c.precision].label.toLowerCase()}, seed ${c.seed}`
}

export function sweepCSV(config, points) {
  const head = 'noise_model,decoder,seed,distance,p,shots,failures,logical_rate,wilson_lo,wilson_hi,us_per_shot'
  const rows = [...points].sort((a, b) => a.d - b.d || a.p - b.p).map((q) => {
    const w = wilson(q.fails, q.shots)
    return [config.model, config.decoder, config.seed, q.d, q.p, q.shots, q.fails, w.rate.toFixed(6), w.lo.toFixed(6), w.hi.toFixed(6), ((q.ms * 1000) / q.shots).toFixed(1)].join(',')
  })
  return [head, ...rows].join('\n')
}

export function notebookSummary(config, points, crossings, lambdas) {
  const cross = headline(crossings)
  const lines = [
    `Setup: toric code, code capacity (perfect syndrome), ${NOISE_MODELS[config.model].label.toLowerCase()} noise, ${DECODERS[config.decoder].label} decoder, distances ${config.distances.join(', ')}, p from ${pct(Math.min(...config.ps))} to ${pct(Math.max(...config.ps))}, ${PRECISIONS[config.precision].blurb}, seed ${config.seed}.`,
  ]
  if (cross) lines.push(`Result: d = ${cross.small} and d = ${cross.big} cross at p = ${pct(cross.p, 2)} ± ${pct(cross.err, 2)} (1σ, linear interpolation between ${pct(cross.bracket[0])} and ${pct(cross.bracket[1])}).`)
  else lines.push('Result: no crossing in this range.')
  const lam = lambdas.find((l) => Math.abs(l.p - 0.03) < 1e-9) || lambdas[0]
  if (lam) lines.push(`Suppression: Λ(${lam.small}→${lam.big}) at p = ${pct(lam.p)} is ${lam.value.toFixed(2)} ± ${lam.err.toFixed(2)}.`)
  lines.push(`Points: ${points.length}, shots: ${points.reduce((a, q) => a + q.shots, 0).toLocaleString()}.`)
  return lines.join(' ')
}
