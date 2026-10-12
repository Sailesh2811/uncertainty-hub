// The barren-plateau numerics, pinned against Qiskit, against hand-derived
// closed forms, and against the code track's own printed numbers.

import { describe, expect, it } from 'vitest'
import {
  TILT, applyRot, ansatzState, costsAt, costsOf, czCount, depthOneVariance, formatDuration,
  haarVariance, halvingsPer, lightCone, measureWithShots, mulberry32, noiseFactor, normalSignChance,
  sampleGradients, shiftGradient, shotEstimate, shotsNeeded, sliceCoeffs, smallAngleLimit, summarise,
  sweepDepth, varianceWithError,
} from './plateau.js'

// The circuit code step 1 draws from numpy's default_rng(0): n = 4, L = 6.
const QISKIT_CIRCUIT = {
  n: 4,
  layers: 6,
  axes: Int8Array.from([2, 1, 1, 0, 0, 0, 0, 0, 0, 2, 1, 2, 1, 1, 2, 2, 1, 1, 1, 2, 0, 2, 2, 0]),
  theta: Float64Array.from([
    5.387229952967957, 0.211024393292467, 4.584560380312186, 1.103676814493511,
    5.423513122375916, 3.402101183476623, 1.883145347011512, 2.655822137761696,
    0.177937741645331, 0.780894856830198, 4.213657469038928, 4.066411630084061,
    3.866578690716086, 2.410717171632864, 6.265654816724269, 6.16277018936132,
    4.307387324343837, 4.086956167564611, 4.325638382299154, 2.443665376792867,
    0.848836375408127, 4.533244938408841, 3.300898560042767, 1.949307194183868,
  ]),
}

const rel = (a, b) => Math.abs(a - b) / Math.abs(b)

describe('the simulator', () => {
  it('matches the Qiskit statevector costs for the code-track circuit', () => {
    const [g, loc] = costsAt(QISKIT_CIRCUIT)
    expect(g).toBeCloseTo(0.3703231136548304, 12)
    expect(loc).toBeCloseTo(-0.368172218604488, 12)
    const { re, im } = ansatzState(QISKIT_CIRCUIT)
    expect(re.reduce((s, r, i) => s + r * r + im[i] * im[i], 0)).toBeCloseTo(1, 12)
  })

  it('rotations follow exp(-i t P / 2) on one qubit', () => {
    // RY(pi/4 + t)|0>: <Z> = cos(pi/4 + t). RX(t) on that: <Z> = cos(pi/4) cos t.
    for (const t of [0.3, 1.7, -2.2]) {
      const re = new Float64Array([1, 0]); const im = new Float64Array(2)
      applyRot(re, im, 0, 1, TILT)
      const re2 = re.slice(); const im2 = im.slice()
      applyRot(re, im, 0, 1, t)
      expect(costsOf({ re, im })[1]).toBeCloseTo(Math.cos(TILT + t), 12)
      applyRot(re2, im2, 0, 0, t)
      expect(costsOf({ re: re2, im: im2 })[1]).toBeCloseTo(Math.cos(TILT) * Math.cos(t), 12)
      applyRot(re2, im2, 0, 2, t) // a Z rotation never changes <Z>
      expect(costsOf({ re: re2, im: im2 })[1]).toBeCloseTo(Math.cos(TILT) * Math.cos(t), 12)
    }
  })
})

describe('the gradient', () => {
  it('reproduces the code track: shift rule, finite difference and the sinusoid', () => {
    const g = shiftGradient(QISKIT_CIRCUIT)
    expect(g.global).toBeCloseTo(0.010809680402115496, 12)
    expect(g.local).toBeCloseTo(-0.2175238229527691, 12)
    const t0 = QISKIT_CIRCUIT.theta[0]
    const h = 1e-5
    const fd = (costsAt(QISKIT_CIRCUIT, t0 + h)[0] - costsAt(QISKIT_CIRCUIT, t0 - h)[0]) / (2 * h)
    expect(Math.abs(fd - g.global)).toBeLessThan(1e-9)

    const { A, B, C } = sliceCoeffs(QISKIT_CIRCUIT, 0)
    expect(A).toBeCloseTo(0.31977340620451045, 12)
    expect(B).toBeCloseTo(0.040022366952351146, 12)
    expect(C).toBeCloseTo(-0.03271593277350021, 12)
    for (let k = 0; k < 16; k++) {
      const t = (k / 16) * 2 * Math.PI
      expect(costsAt(QISKIT_CIRCUIT, t)[0]).toBeCloseTo(A + B * Math.cos(t) + C * Math.sin(t), 12)
    }
    expect(-B * Math.sin(t0) + C * Math.cos(t0)).toBeCloseTo(g.global, 12)
  })
})

describe('the closed forms against the sampler', () => {
  const rng = mulberry32(7)

  it('a deep circuit reaches the 2-design variance for both costs', () => {
    const s = summarise(sampleGradients(4, 40, 'random', 1500, rng))
    expect(haarVariance(4)).toBeCloseTo(16 / 765, 12)
    expect(rel(s.global.variance, haarVariance(4))).toBeLessThan(0.12)
    expect(rel(s.local.variance, haarVariance(4))).toBeLessThan(0.15)
    expect(Math.abs(s.global.mean)).toBeLessThan(4 * Math.sqrt(haarVariance(4) / 1500))
  })

  it('one layer: local stays at 1/4, global is (1/4)(5/12)^(n-1) with no entanglement', () => {
    for (const n of [3, 6]) {
      const s = summarise(sampleGradients(n, 1, 'random', 3000, rng))
      expect(rel(s.local.variance, 0.25)).toBeLessThan(0.08)
      expect(rel(s.global.variance, depthOneVariance(n).global)).toBeLessThan(0.15)
    }
  })

  it('a local cost loses its advantage as the circuit deepens', () => {
    const rows = sweepDepth(6, 'random', 300, rng, [1, 4, 32])
    expect(rows[0].local.variance).toBeGreaterThan(0.2)
    expect(rows[2].local.variance).toBeLessThan(rows[0].local.variance / 5)
    expect(rows[2].local.variance).toBeLessThan(3 * haarVariance(6))
  })

  it('small angles rescue the local cost, not the global one', () => {
    const ns = [2, 4, 6]
    const rows = ns.map((n) => summarise(sampleGradients(n, 12, 'small', 600, rng)))
    expect(rel(rows[2].local.variance, smallAngleLimit(6).local)).toBeLessThan(0.25)
    const h = halvingsPer(ns, rows.map((r) => r.global.variance))
    expect(h).toBeGreaterThan(0.75)
    expect(h).toBeLessThan(1.25)
    expect(Math.abs(halvingsPer(ns, rows.map((r) => r.local.variance)))).toBeLessThan(0.15)
  })

  it('variance and its standard error are the population formulas', () => {
    const v = varianceWithError([1, -1, 1, -1])
    expect(v.mean).toBe(0)
    expect(v.variance).toBe(1)
    expect(v.se).toBe(0)
    expect(halvingsPer([2, 3, 4], [0.25, 0.125, 0.0625])).toBeCloseTo(1, 12)
  })
})

describe('hardware', () => {
  it('counts what the code track prints', () => {
    expect(czCount(4, 8)).toBe(24)
    expect(noiseFactor(0.01, 4, 8)).toBeCloseTo(0.786, 3)
    expect(lightCone(8, 3)).toBe(3)
    expect(lightCone(4, 12)).toBe(4)
    expect(shotsNeeded(haarVariance(8))).toBeCloseTo(1535.98, 2)
    expect(shotsNeeded(haarVariance(50))).toBeGreaterThan(6.7e15)
    expect(formatDuration(0.307)).toBe('0.31 s')
    expect(formatDuration(1258)).toBe('21 min')
    expect(formatDuration(1.36e12)).toBe('4.3e4 years')
  })

  it('shot estimates are unbiased with variance (1 - c^2)/S', () => {
    const rng = mulberry32(3)
    const xs = Array.from({ length: 4000 }, () => shotEstimate(0.4, 100, rng))
    const v = varianceWithError(xs)
    expect(v.mean).toBeCloseTo(0.4, 2)
    expect(rel(v.variance, 0.84 / 100)).toBeLessThan(0.08)
  })

  it('more shots get more signs right, noise gets fewer, and the normal guess is optimistic', () => {
    const rng = mulberry32(11)
    const batch = sampleGradients(8, 12, 'random', 300, rng)
    const sd = Math.sqrt(summarise(batch).global.variance)
    const at100 = measureWithShots(batch, 0, 100, 1, rng)
    const at10k = measureWithShots(batch, 0, 10000, 1, rng)
    expect(at10k).toBeGreaterThan(at100 + 0.2)
    expect(at100).toBeLessThan(normalSignChance(sd, 100))
    const noisy = measureWithShots(batch, 0, 10000, noiseFactor(0.02, 8, 12), rng)
    expect(noisy).toBeLessThan(at10k - 0.1)
  })
})
