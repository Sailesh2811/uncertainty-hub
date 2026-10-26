import { describe, it, expect } from 'vitest'
import {
  swapOutcomes, swapDensity, bellDiagonal, bellWeights, werner, convolve, swapWerner, wernerParameter,
  fromWernerParameter, chainFidelity, bbpssw, bbpsswSimulate, dejmps, dejmpsSimulate,
  cnotTable, purifyTrace, roundsToReach, heraldedLink, bothReady, meanIdle, idleDecayFactor,
  simulateTwoLinks, nestedRepeater, costExponent, fidelityOf,
} from './repeaterMath.js'
import { densityOf, PAIRS, seededRng } from './densityMatrix.js'
import { swapFidelity, purifyOnce } from '../../components/chapters/figures/quantumNetworking.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

/** A random Bell-diagonal weight vector from a seeded rng. */
function randomWeights(rng) {
  const v = [rng(), rng(), rng(), rng()]
  const s = v.reduce((a, b) => a + b, 0)
  return v.map((x) => x / s)
}

describe('swapping, gate by gate', () => {
  it('each outcome has probability 1/4, leaves the same Bell state, and its correction gives Φ+', () => {
    const out = swapOutcomes()
    expect(out.map((o) => o.outcome)).toEqual(['Φ+', 'Ψ+', 'Φ−', 'Ψ−'])
    expect(out.map((o) => o.correction)).toEqual(['I', 'X', 'Z', 'X then Z'])
    for (const o of out) {
      close(o.probability, 0.25)
      expect(o.leftAs).toBe(o.outcome)
      close(o.fidelity, 1)
    }
  })

  it('a density-matrix swap of two Φ+ pairs gives Φ+ with equal outcome odds', () => {
    const bell = densityOf(PAIRS['Φ+'])
    const { rho, probabilities } = swapDensity(bell, bell)
    close(fidelityOf(rho), 1)
    probabilities.forEach((p) => close(p, 0.25))
  })
})

describe('noisy pairs', () => {
  it('the 16 by 16 swap equals the XOR convolution for random Bell-diagonal inputs', () => {
    const rng = seededRng(3)
    for (let t = 0; t < 5; t += 1) {
      const p = randomWeights(rng)
      const q = randomWeights(rng)
      const got = bellWeights(swapDensity(bellDiagonal(p), bellDiagonal(q)).rho)
      const want = convolve(p, q)
      got.forEach((g, k) => close(g, want[k]))
    }
  })

  it('the Werner formula follows, and matches the networking lesson', () => {
    close(convolve(werner(0.9), werner(0.8))[0], swapWerner(0.9, 0.8))
    close(swapWerner(0.9, 0.8), swapFidelity(0.9, 0.8))
    expect(swapWerner(0.9, 0.8)).toBeCloseTo(0.7267, 4)
    close(wernerParameter(0.9) * wernerParameter(0.8), wernerParameter(swapWerner(0.9, 0.8)))
    expect(wernerParameter(0.9)).toBeCloseTo(0.8667, 4)
    expect(wernerParameter(0.8)).toBeCloseTo(0.7333, 4)
    close(fromWernerParameter(wernerParameter(0.7)), 0.7)
    expect(swapWerner(0.9, 0.9)).toBeCloseTo(0.8133, 4)
  })

  it('chains of 0.95 links: 8 give 0.682, 16 give 0.499', () => {
    expect(chainFidelity(0.95, 8)).toBeCloseTo(0.682, 3)
    expect(chainFidelity(0.95, 16)).toBeCloseTo(0.499, 3)
  })

  it('phase-only noise: 0.9 Φ+ and 0.1 Φ− swapped twice gives 0.82', () => {
    close(convolve([0.9, 0, 0.1, 0], [0.9, 0, 0.1, 0])[0], 0.82)
  })
})

describe('BBPSSW', () => {
  it('the bilateral CNOT keeps x_i = x_j and returns (x_i, z_i ⊕ z_j)', () => {
    const t = cnotTable()
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        const keep = (i & 1) === (j & 1)
        expect(t[i][j].kept).toBe(keep)
        if (keep) expect(t[i][j].out).toBe(i ^ (j & 2))
      }
    }
    expect(t[0][2]).toMatchObject({ kept: true, out: 2 })
  })

  it('the closed form equals the explicit simulation, and the networking module', () => {
    for (const F of [0.3, 0.5, 0.6, 0.8, 0.95]) {
      const sim = bbpsswSimulate(F)
      close(sim.fidelity, bbpssw(F).fidelity)
      close(sim.success, bbpssw(F).success)
      close(purifyOnce(F).fidelity, bbpssw(F).fidelity)
    }
  })

  it('at 0.8: N = 0.7689, F\' = 0.8382; fixed point at 1/2 with N = 5/9', () => {
    expect(bbpssw(0.8).success).toBeCloseTo(0.7689, 4)
    expect(bbpssw(0.8).fidelity).toBeCloseTo(0.8382, 4)
    close(bbpssw(0.5).fidelity, 0.5)
    close(bbpssw(0.5).success, 5 / 9)
    expect(bbpssw(0.45).fidelity).toBeLessThan(0.45)
    expect(bbpssw(0.55).fidelity).toBeGreaterThan(0.55)
  })

  it('the kept pair before the twirl carries its error on Φ−', () => {
    const w = bbpsswSimulate(0.8).weights
    expect(w[0]).toBeCloseTo(0.8382, 4)
    expect(w[1]).toBeCloseTo(0.0116, 4)
    expect(w[2]).toBeCloseTo(0.1387, 4)
    expect(w[3]).toBeCloseTo(0.0116, 4)
  })

  it('to 0.95 from 0.8: 5 rounds, about 76 raw pairs', () => {
    expect(roundsToReach('bbpssw', 0.8, 0.95)).toBe(5)
    expect(purifyTrace('bbpssw', 0.8, 5)[5].pairs).toBeCloseTo(75.95, 1)
  })
})

describe('DEJMPS', () => {
  it('the closed map equals the simulation on random Bell-diagonal states', () => {
    const rng = seededRng(11)
    for (let t = 0; t < 6; t += 1) {
      const p = randomWeights(rng)
      const sim = dejmpsSimulate(p)
      const map = dejmps(p)
      close(sim.success, map.success)
      sim.weights.forEach((v, k) => close(v, map.weights[k]))
    }
  })

  it('from Werner 0.8: round 1 equals BBPSSW, round 2 gives 0.9436 against 0.8736', () => {
    const r1 = dejmps(werner(0.8))
    close(r1.weights[0], bbpssw(0.8).fidelity)
    expect(r1.weights[2]).toBeCloseTo(0.1387, 4)
    const r2 = dejmps(r1.weights)
    expect(r2.success).toBeCloseTo(0.7446, 4)
    expect(r2.weights[0]).toBeCloseTo(0.9436, 4)
    expect(bbpssw(bbpssw(0.8).fidelity).fidelity).toBeCloseTo(0.8736, 4)
  })

  it('to 0.99 from 0.8: DEJMPS 4 rounds (31.7 pairs), BBPSSW 10 (2917 pairs)', () => {
    expect(roundsToReach('dejmps', 0.8, 0.99)).toBe(4)
    expect(roundsToReach('bbpssw', 0.8, 0.99)).toBe(10)
    expect(purifyTrace('dejmps', 0.8, 4)[4].pairs).toBeCloseTo(31.67, 1)
    expect(purifyTrace('bbpssw', 0.8, 10)[10].pairs).toBeCloseTo(2916.9, 0)
  })
})

describe('heralded links', () => {
  it('50 km: p = 0.1, τ = 0.5 ms; 25 km: p = 0.316', () => {
    close(heraldedLink(50).p, 0.1)
    close(heraldedLink(50).attemptSeconds, 5e-4)
    expect(heraldedLink(25).p).toBeCloseTo(0.3162, 4)
  })

  it('two links: (3 − 2p)/(p(2 − p)), checked by seeded simulation', () => {
    expect(bothReady(0.1)).toBeCloseTo(14.74, 2)
    close(bothReady(1), 1)
    expect(meanIdle(0.1)).toBeCloseTo(9.47, 2)
    const sim = simulateTwoLinks(0.1, { trials: 20000, seed: 7 })
    expect(sim.meanMax).toBeCloseTo(14.62, 2)
    expect(Math.abs(sim.meanMax - bothReady(0.1))).toBeLessThan(0.3)
    for (const p of [0.3, 0.6]) {
      expect(Math.abs(simulateTwoLinks(p, { trials: 20000, seed: 5 }).meanMax - bothReady(p)) / bothReady(p)).toBeLessThan(0.02)
    }
  })

  it('the stored pair at 50 km and T = 10 ms keeps 0.679; the swap lands at 0.694', () => {
    const x = Math.exp(-heraldedLink(50).attemptSeconds / 0.01)
    const g = idleDecayFactor(0.1, x)
    expect(g).toBeCloseTo(0.679, 3)
    expect(Math.abs(simulateTwoLinks(0.1, { x }).meanDecay - g)).toBeLessThan(0.01)
    const stored = 0.25 + 0.7 * g
    expect(stored).toBeCloseTo(0.725, 3)
    expect(swapWerner(0.95, stored)).toBeCloseTo(0.694, 3)
    expect(swapWerner(0.95, 0.95)).toBeCloseTo(0.903, 3)
  })
})

describe('nested repeaters', () => {
  const base = { f0: 0.95, memoryMs: 1000, segmentKm: 25, protocol: 'bbpssw' }

  it('without purification: 0.903, 0.818, 0.681, 0.497, 0.332', () => {
    const t = nestedRepeater({ ...base, levels: 5, rounds: 0 }).trace.map((r) => r.fidelity)
    ;[0.903, 0.818, 0.681, 0.497, 0.332].forEach((v, i) => expect(t[i + 1]).toBeCloseTo(v, 3))
  })

  it('two BBPSSW rounds a level: level 1 is 0.903 then 0.949 for 10.0 pairs; five levels cost about 104,000', () => {
    const n = nestedRepeater({ ...base, levels: 5, rounds: 2 })
    expect(n.trace[1].afterSwap).toBeCloseTo(0.903, 3)
    expect(n.trace[1].fidelity).toBeCloseTo(0.949, 3)
    expect(n.trace[1].pairs).toBeCloseTo(10.0, 1)
    expect(n.rawPairs).toBeCloseTo(104447.6, 0)
    expect(n.fidelity).toBeCloseTo(0.945, 3)
    expect(n.totalKm).toBe(800)
    expect(n.directAttempts).toBeCloseTo(1e16, -12)
    for (let l = 2; l <= 5; l += 1) {
      const c = n.trace[l].pairs / n.trace[l - 1].pairs
      expect(c).toBeGreaterThan(10)
      expect(c).toBeLessThan(10.3)
    }
    expect(costExponent(10.1)).toBeCloseTo(3.3, 1)
    expect(costExponent(4)).toBe(2)
  })
})
