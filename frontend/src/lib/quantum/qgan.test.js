import { describe, it, expect } from 'vitest'
import {
  targetDist, generatorProbs, totalVariation, shiftGradient, train, sampleProbs, groverRudolphAngles,
  groverRudolphProbs, exactLoaderCnots, payoffScaled, expectedPayoff, ancillaProbAfter, twoQubitA,
  twoQubitQ, scheduleFor, oracleCalls, mlae, estimatorSweep, noisyP1, mulberry32, czCount, naiveBias,
} from './qgan.js'

// numpy default_rng(0).normal(0, 0.3, 9): the code track's starting angles.
const THETA0 = [0.03771906632801799, -0.039631458987390566, 0.1921267951329846, 0.03147003514591191, -0.16070081194833327, 0.10847851647284541, 0.39120001353904116, 0.2841242889387726, -0.21112057074209778]
const LOGNORMAL = [0.1090831185022583, 0.33383459993412484, 0.2634988730382293, 0.1495108729146745, 0.07669550456580117, 0.03834348241272912, 0.019234546853110063, 0.009799001779072714]

describe('target and generator', () => {
  it('the log-normal target matches the code track', () => {
    targetDist('lognormal').forEach((v, i) => expect(v).toBeCloseTo(LOGNORMAL[i], 14))
  })

  it('the generator gives the probabilities Qiskit printed for the start angles', () => {
    const p = generatorProbs(THETA0, 2)
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
    expect(p[0]).toBeCloseTo(0.944, 3)
    expect(totalVariation(LOGNORMAL, p)).toBeCloseTo(0.835, 3)
  })

  it('all angles zero leaves |000>', () => {
    expect(generatorProbs(new Array(9).fill(0), 2)[0]).toBeCloseTo(1, 12)
  })

  it('a single RY(pi) on qubit 1 with nothing else moves the state to bin 2', () => {
    const t = [0, Math.PI, 0, 0, 0, 0]
    expect(generatorProbs(t, 1)[2]).toBeCloseTo(1, 12)
  })

  it('the parameter-shift gradient equals a finite difference', () => {
    const f = [0.3, -1, 2, 0.5, 0, 1, -0.4, 0.8]
    const g = shiftGradient(THETA0, 2, f)
    const E = (t) => generatorProbs(t, 2).reduce((s, v, x) => s + v * f[x], 0)
    g.forEach((gi, i) => {
      const up = THETA0.slice(); up[i] += 1e-6
      const dn = THETA0.slice(); dn[i] -= 1e-6
      expect(gi).toBeCloseTo((E(up) - E(dn)) / 2e-6, 7)
    })
  })
})

describe('adversarial training', () => {
  it('reproduces the code track: TV 0.003545 after 300 epochs from the same start', () => {
    const r = train(LOGNORMAL, 2, THETA0)
    expect(r.tv[r.tv.length - 1]).toBeCloseTo(0.003545017483016168, 9)
    expect(r.calls).toBe(300 * 19)
  })

  it('one layer cannot fit the symmetric normal target; two can', () => {
    const pr = targetDist('normal')
    expect(train(pr, 1, THETA0.slice(0, 6)).tv.at(-1)).toBeCloseTo(0.15903832793636574, 9)
    expect(train(pr, 2, THETA0).tv.at(-1)).toBeLessThan(0.01)
  })

  it('one layer does fit the bimodal target', () => {
    expect(train(targetDist('bimodal'), 1, THETA0.slice(0, 6)).tv.at(-1)).toBeLessThan(0.03)
  })

  it('shot noise leaves a floor', () => {
    const exact = train(LOGNORMAL, 2, THETA0).tv.at(-1)
    const noisy = train(LOGNORMAL, 2, THETA0, 300, { shots: 64, rng: mulberry32(3) }).tv.at(-1)
    expect(noisy).toBeGreaterThan(3 * exact)
  })

  it('sampleProbs is a normalised histogram', () => {
    const h = sampleProbs([0.5, 0.5, 0, 0], 1000, mulberry32(1))
    expect(h.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
    expect(h[2]).toBe(0)
  })
})

describe('exact loading', () => {
  it('Grover-Rudolph reproduces the target exactly', () => {
    const a = groverRudolphAngles(LOGNORMAL)
    expect(a.map((l) => l.length)).toEqual([1, 2, 4])
    expect(a[0][0]).toBeCloseTo(0.7787, 4)
    expect(totalVariation(groverRudolphProbs(a), LOGNORMAL)).toBeLessThan(1e-14)
  })
  it('costs 2^n - 2 CNOTs as uniformly controlled rotations', () => {
    expect([3, 4, 5, 10].map(exactLoaderCnots)).toEqual([6, 14, 30, 1022])
    expect(czCount(2)).toBe(6)
  })
})

describe('pricing', () => {
  const trained = train(LOGNORMAL, 2, THETA0).theta
  const pg = generatorProbs(trained, 2)

  it('prices the call from the target and from the generator', () => {
    expect(expectedPayoff(LOGNORMAL, 150)).toBeCloseTo(7.9415, 4)
    expect(expectedPayoff(pg, 150)).toBeCloseTo(7.9839, 4)
    expect(payoffScaled(150).max).toBe(90)
  })

  it('the circuit puts E[payoff]/max on the ancilla, and Q^m gives sin^2((2m+1) theta)', () => {
    const { f, max } = payoffScaled(150)
    const a = pg.reduce((s, v, x) => s + v * f[x], 0)
    expect(ancillaProbAfter(trained, 2, 150, 0) * max).toBeCloseTo(7.9839, 4)
    const th = Math.asin(Math.sqrt(a))
    for (const m of [1, 2, 4, 8]) expect(ancillaProbAfter(trained, 2, 150, m)).toBeCloseTo(Math.sin((2 * m + 1) * th) ** 2, 10)
  })

  it('gate counts match Qiskit transpile: A 14, Q 42 at two layers', () => {
    expect(twoQubitA(2)).toBe(14)
    expect(twoQubitQ(2)).toBe(42)
  })

  it('schedules and oracle calls', () => {
    expect(scheduleFor(3)).toEqual([0, 1, 2, 4])
    expect(oracleCalls(scheduleFor(5), 100)).toBe(6800)
  })

  it('noise pulls the ancilla toward 1/2', () => {
    expect(noisyP1(0.1, 0, 2, 0)).toBeCloseTo(0.1, 12)
    expect(noisyP1(0.1, 16, 2, 0.01)).toBeGreaterThan(0.4)
  })

  it('MLAE beats sampling at equal oracle calls on an ideal device', () => {
    const { f } = payoffScaled(150)
    const a = pg.reduce((s, v, x) => s + v * f[x], 0)
    const rows = estimatorSweep(a, 90, { layers: 2, reps: 60, rng: mulberry32(9) })
    const last = rows.at(-1)
    expect(last.calls).toBe(6800)
    expect(last.mlae).toBeLessThan(0.5 * last.sampling)
    const one = mlae(a, { kmax: 3, shots: 100, layers: 2, rng: mulberry32(2) })
    expect(Math.abs(one.value - a) * 90).toBeLessThan(1)
  })

  it('at 1% CNOT error plain sampling beats the deepest schedule, and ignoring noise costs 2.5 at 0.5%', () => {
    const { f } = payoffScaled(150)
    const a = pg.reduce((s, v, x) => s + v * f[x], 0)
    const rows = estimatorSweep(a, 90, { layers: 2, eps: 0.01, reps: 60, rng: mulberry32(4) })
    expect(rows.at(-1).sampling).toBeLessThan(rows.at(-1).mlae)
    expect(naiveBias(a, 2, 0.005) * 90).toBeCloseTo(2.54, 1)
  })
})
