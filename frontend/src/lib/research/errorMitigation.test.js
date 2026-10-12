import { describe, it, expect, vi } from 'vitest'
import {
  exactMz, exactSeries, trajectory, runPoint, fitLinear, fitExponential, pecGamma, rateFor,
  lightConeGates, ringEdges, mulberry32, createPoint, stepPoint, summarisePoint,
} from './errorMitigation.js'
import { createSweep, stepSweep, scoreSweep, sweepCSV } from './mitigationBench.js'

vi.setConfig({ testTimeout: 60000 })

const mean = (cfg, mode, gain, count, seed) => {
  const rng = mulberry32(seed)
  const vals = []
  for (let i = 0; i < count; i++) {
    const r = trajectory(cfg, rng, mode, gain)
    vals.push(mode === 'pec' ? pecGamma(cfg.n, cfg.steps, cfg.p2, cfg.learnScale ?? 1) * r.sign * r.value : r.value)
  }
  const m = vals.reduce((a, v) => a + v, 0) / count
  const se = Math.sqrt(vals.reduce((a, v) => a + (v - m) ** 2, 0) / (count - 1) / count)
  return { m, se }
}

describe('the circuit', () => {
  it('matches Qiskit statevector Mz', () => {
    // Qiskit: rzz(-pi/2) on the ring, then rx(theta_h), Mz = mean <Z_q> (scratch rs22/ref.py).
    expect(exactMz(8, 5, 0.6)).toBeCloseTo(0.75256104, 7)
    expect(exactMz(12, 5, 0.6)).toBeCloseTo(0.75247384, 7)
    expect(exactMz(6, 20, 1.0)).toBeCloseTo(0.57049143, 7)
  })

  it('is Clifford-trivial at theta_h = 0: Mz stays 1', () => {
    expect(exactSeries(8, 6, 0).every((v) => Math.abs(v - 1) < 1e-12)).toBe(true)
  })

  it('a trajectory with no noise measures the exact value on average', () => {
    const { m, se } = mean({ n: 6, steps: 4, thetaH: 0.6, p2: 0, shotsPerTrajectory: 8 }, 'noisy', 1, 3000, 1)
    expect(Math.abs(m - exactMz(6, 4, 0.6))).toBeLessThan(4 * se)
  })

  it('counts the ring and the light cone', () => {
    expect(ringEdges(6)).toHaveLength(6)
    expect(lightConeGates(12, 1)).toBe(2)
    expect(lightConeGates(12, 5)).toBe(10 + 8 + 6 + 4 + 2)
  })
})

// Aer density_matrix with the same channel: for each bond after each RZZ
// layer, the 15 two-qubit Paulis fire independently, each with probability
// (1 - exp(-2 G r)) / 2, r = rate for p2 / 15 (scratch rs22/ref.py).
// n = 6, 4 steps, theta_h = 0.6, p2 = 3%.
describe('noise against an exact density matrix (Aer)', () => {
  const cfg = { n: 6, steps: 4, thetaH: 0.6, p2: 0.03, shotsPerTrajectory: 8 }
  it.each([[1, 0.549705], [1.2, 0.514178], [1.6, 0.450407]])('gain %s', (G, ref) => {
    const { m, se } = mean(cfg, 'noisy', G, 12000, 7)
    expect(Math.abs(m - ref)).toBeLessThan(4 * se)
  })

  it('PEC with the true model is unbiased; with a model learned at half the rate it equals gain 0.5', () => {
    const exact = mean({ ...cfg, learnScale: 1 }, 'pec', 1, 20000, 3)
    expect(Math.abs(exact.m - 0.772551)).toBeLessThan(4 * exact.se)
    const half = mean({ ...cfg, learnScale: 0.5 }, 'pec', 1, 20000, 4)
    expect(Math.abs(half.m - 0.650808)).toBeLessThan(4 * half.se)
  })

  it('the PEC cost is gamma = exp(2 sum of rates)', () => {
    expect(pecGamma(6, 4, 0.03)).toBeCloseTo(Math.exp(2 * 4 * 6 * 15 * rateFor(0.03)), 12)
    expect(pecGamma(12, 5, 0.01)).toBeCloseTo(3.32, 2)
  })
})

describe('extrapolation', () => {
  it('both fits recover planted lines and exponentials', () => {
    const lin = [1, 1.2, 1.6].map((G) => ({ G, mean: 0.9 - 0.2 * G, se: 0.01 }))
    expect(fitLinear(lin).value).toBeCloseTo(0.9, 10)
    const ex = [1, 1.2, 1.6].map((G) => ({ G, mean: 0.8 * Math.exp(-0.3 * G), se: 0.01 }))
    expect(fitExponential(ex).value).toBeCloseTo(0.8, 10)
  })

  it('refuses an exponential through points at zero', () => {
    expect(fitExponential([1, 1.2, 1.6].map((G) => ({ G, mean: 0.001, se: 0.01 })))).toBeNull()
  })
})

// The studio's comparison rows.
describe('reproduction', () => {
  it('Kim et al. Fig. 3a in miniature: mitigation removes the bias the raw value carries', () => {
    const r = runPoint({ n: 8, steps: 5, thetaH: 0.6, p2: 0.01, shots: 20000, seed: 1 })
    expect(r.exact - r.raw.mean).toBeGreaterThan(10 * r.raw.se)
    expect(Math.abs(r.zneExp.value - r.exact)).toBeLessThan(3 * r.zneExp.se)
    expect(Math.abs(r.pec.mean - r.exact)).toBeLessThan(3 * r.pec.se)
  })

  it('the sweep scores each method against the exact curve', () => {
    const sw = createSweep({ axis: 'theta', n: 6, steps: 5, thetaH: 0.6, error: 'kim', learn: 'exact', eps: 0, budget: 'quick', seed: 2 })
    while (!sw.done) stepSweep(sw, 1e9)
    const s = scoreSweep(sw.points)
    expect(s.raw.within).toBeLessThan(s.pec.within)
    expect(sw.points).toHaveLength(9)
    const csv = sweepCSV(sw.config, sw.points).split('\n')
    expect(csv[0].split(',')).toHaveLength(23)
    expect(csv[1].startsWith('theta,0.0000,6,5,0.0000,0.01,1,0,2000,2,1.000000,')).toBe(true)
  })

  it('a result does not depend on how the run was chunked', () => {
    const cfg = { n: 6, steps: 3, thetaH: 0.4, p2: 0.02, shots: 400, seed: 5 }
    const whole = runPoint(cfg)
    const pt = createPoint(cfg)
    let t = 0
    while (!pt.done) stepPoint(pt, 3, () => (t += 1))
    expect(summarisePoint(pt)).toEqual(whole)
  })
})
