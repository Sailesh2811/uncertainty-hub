import { describe, it, expect } from 'vitest'
import {
  mulberry32, sampleErrors, emptyErrors, syndrome, toDual, matchDefects, pairWeight,
  singleShot, decode, logicalOutcome, monteCarloBatch, wilson, estimateCrossing, suppression,
  createSweep, stepSweep, sweepPoints, seriesOf, sweepProgress,
  epsAt, patchQubits, surgeryCost, distanceFor, WILLOW_EPS3, WILLOW,
} from './surfaceCode.js'

const DECS = ['mwpm', 'uf', 'greedy']

function oneError(L, kind, r, c) {
  const e = emptyErrors(L)
  e[kind][r][c] = 1
  return e
}

function sweepOnce(config) {
  const sw = createSweep(config)
  while (!sw.done) stepSweep(sw, 1e9)
  return sweepPoints(sw)
}

describe('geometry', () => {
  it('a single X error lights the two faces it borders', () => {
    expect(syndrome(...Object.values(oneError(5, 'eH', 2, 3)), 5)).toEqual([[1, 3], [2, 3]])
    expect(syndrome(...Object.values(oneError(5, 'eV', 2, 3)), 5)).toEqual([[2, 2], [2, 3]])
    // wraps the torus
    expect(syndrome(...Object.values(oneError(5, 'eH', 0, 0)), 5)).toEqual([[0, 0], [4, 0]])
  })

  it('a loop of errors round the torus has no syndrome and is a logical error', () => {
    const L = 5
    const e = emptyErrors(L)
    for (let c = 0; c < L; c++) e.eV[2][c] = 1 // crosses every column: winds one way
    expect(syndrome(e.eH, e.eV, L)).toEqual([])
    expect(singleShot(L, e, 'mwpm').fail).toBe(true)
    const f = emptyErrors(L)
    for (let r = 0; r < L; r++) f.eH[r][1] = 1 // winds the other way
    expect(syndrome(f.eH, f.eV, L)).toEqual([])
    expect(singleShot(L, f, 'mwpm').fail).toBe(true)
  })

  it('a stabiliser (a vertex star) is not a logical error', () => {
    const L = 5
    const e = emptyErrors(L)
    const r = 2, c = 2
    e.eH[r][c] = 1; e.eH[r][c - 1] = 1; e.eV[r][c] = 1; e.eV[r - 1][c] = 1
    expect(syndrome(e.eH, e.eV, L)).toEqual([])
    expect(logicalOutcome(e.eH, e.eV, emptyErrors(L).eH, emptyErrors(L).eV, L).fail).toBe(false)
  })

  it('toDual turns the vertex-star syndrome of Z errors into a face syndrome', () => {
    const L = 5
    const rng = mulberry32(3)
    for (let t = 0; t < 20; t++) {
      const z = sampleErrors(L, 0.2, rng)
      const stars = []
      for (let r = 0; r < L; r++) {
        for (let c = 0; c < L; c++) {
          const s = z.eH[r][c] ^ z.eH[r][(c - 1 + L) % L] ^ z.eV[r][c] ^ z.eV[(r - 1 + L) % L][c]
          if (s) stars.push([(r - 1 + L) % L, (c - 1 + L) % L])
        }
      }
      stars.sort((a, b) => a[0] - b[0] || a[1] - b[1])
      const dual = toDual(z, L)
      expect(syndrome(dual.eH, dual.eV, L)).toEqual(stars)
    }
  })
})

describe('decoders', () => {
  it.each(DECS)('%s corrects every single error at d = 3 and 5', (dec) => {
    for (const L of [3, 5]) {
      for (const kind of ['eH', 'eV']) {
        for (let r = 0; r < L; r++) {
          for (let c = 0; c < L; c++) {
            const shot = singleShot(L, oneError(L, kind, r, c), dec)
            expect(shot.fail).toBe(false)
          }
        }
      }
    }
  })

  it.each(['mwpm', 'uf'])('%s corrects every pair of errors at d = 5', (dec) => {
    const L = 5
    const edges = []
    for (const kind of ['eH', 'eV']) for (let r = 0; r < L; r++) for (let c = 0; c < L; c++) edges.push([kind, r, c])
    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const e = emptyErrors(L)
        e[edges[i][0]][edges[i][1]][edges[i][2]] = 1
        e[edges[j][0]][edges[j][1]][edges[j][2]] = 1
        expect(singleShot(L, e, dec).fail).toBe(false)
      }
    }
  })

  it('every correction clears the syndrome', () => {
    const rng = mulberry32(11)
    for (const dec of DECS) {
      for (let t = 0; t < 40; t++) {
        const L = 7
        const e = sampleErrors(L, 0.12, rng)
        const D = syndrome(e.eH, e.eV, L)
        const { cH, cV } = decode(D, L, dec)
        const after = syndrome(e.eH.map((row, r) => row.map((v, c) => v ^ cH[r][c])), e.eV.map((row, r) => row.map((v, c) => v ^ cV[r][c])), L)
        expect(after).toEqual([])
      }
    }
  })

  it('the blossom matcher finds the same minimum weight as networkx', () => {
    // Reference: networkx.max_weight_matching(maxcardinality=True) on the same
    // 120 syndromes (seed 2026, p = 0.12, L = 5, 7, 9, empty ones skipped).
    // All 120 agreed; the weights are pinned here.
    const NX = [7, 5, 7, 4, 3, 4, 6, 4, 6, 5, 2, 3, 5, 5, 6, 4, 6, 4, 7, 4, 4, 5, 7, 6, 3, 5, 6, 3, 8, 5, 5, 6, 4, 5, 5, 5, 6, 7, 3, 6, 11, 9, 11, 8, 12, 9, 13, 8, 10, 12, 13, 11, 11, 10, 6, 13, 13, 6, 13, 10, 12, 11, 13, 11, 10, 10, 12, 6, 11, 13, 9, 10, 12, 11, 13, 10, 11, 14, 12, 10, 18, 18, 16, 20, 15, 18, 19, 20, 19, 18, 17, 16, 17, 16, 18, 19, 18, 19, 16, 14, 20, 16, 18, 17, 20, 17, 15, 17, 10, 16, 13, 16, 17, 20, 18, 15, 21, 18, 15, 17]
    const rng = mulberry32(2026)
    const got = []
    let greedyHeavier = 0
    for (const L of [5, 7, 9]) {
      for (let k = 0; k < 40; k++) {
        const e = sampleErrors(L, 0.12, rng)
        const D = syndrome(e.eH, e.eV, L)
        if (!D.length) continue
        const w = pairWeight(D, matchDefects(D, L, 'mwpm'), L)
        const g = pairWeight(D, matchDefects(D, L, 'greedy'), L)
        expect(g).toBeGreaterThanOrEqual(w)
        if (g > w) greedyHeavier++
        got.push(w)
      }
    }
    expect(got).toEqual(NX)
    expect(greedyHeavier).toBe(76)
  })

  it('p = 0 never fails', () => {
    for (const dec of DECS) expect(monteCarloBatch(5, 0, dec, 50, 'depolarizing', mulberry32(1))).toBe(0)
  })
})

describe('statistics', () => {
  it('Wilson interval matches a hand calculation', () => {
    // k = 5, n = 100, z = 1: centre 0.055/1.01, half sqrt(0.0005)/1.01
    const w = wilson(5, 100)
    expect(w.rate).toBe(0.05)
    expect(w.lo).toBeCloseTo(0.032316, 5)
    expect(w.hi).toBeCloseTo(0.076594, 5)
    expect(wilson(0, 200).hi).toBeGreaterThan(0)
  })

  it('finds a crossing on synthetic lines', () => {
    const ps = [0.08, 0.09, 0.1, 0.11, 0.12]
    const n = 1e6
    const small = ps.map((p) => ({ p, shots: n, fails: Math.round(n * (0.2 + 2 * (p - 0.1))) }))
    const big = ps.map((p) => ({ p, shots: n, fails: Math.round(n * (0.2 + 4 * (p - 0.1))) }))
    const x = estimateCrossing(small, big)
    expect(x.p).toBeCloseTo(0.1, 4)
    expect(x.err).toBeLessThan(0.001)
    expect(estimateCrossing(small, small.map((s) => ({ ...s, fails: s.fails - 1000 }))).side).toBe('above')
  })

  it('suppression factor and its error', () => {
    const s = suppression({ fails: 100, shots: 1000 }, { fails: 25, shots: 1000 })
    expect(s.value).toBeCloseTo(4, 10)
    expect(s.err).toBeCloseTo(4 * Math.sqrt(1 / 100 + 1 / 25), 10)
    expect(suppression({ fails: 3, shots: 10 }, { fails: 0, shots: 10 })).toBeNull()
  })
})

describe('sweeps', () => {
  it('a result does not depend on how the run was chunked', () => {
    const config = { distances: [3, 5], ps: [0.05, 0.1], model: 'independent', decoder: 'uf', seed: 42, targetFails: 30, maxShots: 600 }
    const whole = sweepOnce(config)
    const sw = createSweep(config)
    let t = 0
    const clock = () => (t += 1) // every batch "costs" more than the budget
    let steps = 0
    while (!sw.done) { stepSweep(sw, 0.5, clock); steps++ }
    expect(steps).toBeGreaterThan(4)
    const strip = (pts) => pts.map((q) => [q.d, q.p, q.fails, q.shots])
    expect(strip(sweepPoints(sw))).toEqual(strip(whole))
    expect(sweepProgress(sw)).toBe(1)
  })

  it('stops a point at the failure target or the shot cap', () => {
    const pts = sweepOnce({ distances: [3], ps: [0.02, 0.15], model: 'bitflip', decoder: 'mwpm', seed: 1, targetFails: 50, maxShots: 1000 })
    const [low, high] = pts
    expect(low.shots).toBe(1000)
    expect(low.fails).toBeLessThan(50)
    expect(high.fails).toBeGreaterThanOrEqual(50)
    expect(high.shots).toBeLessThan(1000)
  })
})

// The studio's published comparison. Small distances bias the crossing low
// (the 10.3% is the large-d limit), so the bands are wide enough for d = 3, 5.
describe('reproduction', () => {
  const ps = [0.08, 0.09, 0.1, 0.11, 0.12]
  const run = (decoder, model, grid = ps) => {
    const pts = sweepOnce({ distances: [3, 5], ps: grid, model, decoder, seed: 7, targetFails: 1e9, maxShots: 3000 })
    return estimateCrossing(seriesOf(pts, 3), seriesOf(pts, 5))
  }

  it('MWPM under bit flips crosses near 10.3% (Wang, Harrington, Preskill)', () => {
    const x = run('mwpm', 'bitflip')
    expect(x.p).toBeGreaterThan(0.09)
    expect(x.p).toBeLessThan(0.11)
  })

  it('union-find crosses a little lower (paper: 9.9% at large d)', () => {
    const x = run('uf', 'bitflip')
    expect(x.p).toBeGreaterThan(0.085)
    expect(x.p).toBeLessThan(0.102)
  })

  it('greedy matching crosses far lower', () => {
    const x = run('greedy', 'bitflip', [0.03, 0.05, 0.07, 0.09])
    expect(x.p).toBeGreaterThan(0.03)
    expect(x.p).toBeLessThan(0.08)
  })

  it('depolarizing noise moves the crossing in p up by about 3/2', () => {
    const x = run('mwpm', 'depolarizing', [0.13, 0.15, 0.17])
    expect(x.p).toBeGreaterThan(0.14)
    expect(x.p).toBeLessThan(0.165)
  })
})

describe('lattice surgery cost model', () => {
  it('reproduces the Willow numbers it is built from', () => {
    expect(epsAt(7, WILLOW_EPS3, WILLOW.lambda)).toBeCloseTo(0.00143, 12)
    expect(epsAt(5, WILLOW_EPS3, WILLOW.lambda)).toBeCloseTo(0.00143 * 2.14, 12)
    expect(patchQubits(7)).toBe(97)
  })

  it('a CNOT at d = 7 on Willow numbers', () => {
    const c = surgeryCost({ d: 7, eps3: WILLOW_EPS3, lambda: WILLOW.lambda, cnots: 1 })
    expect(c.patchRounds).toBe(42)
    expect(c.perCnot).toBeCloseTo(1 - (1 - 0.00143) ** 42, 12) // 0.0583
    expect(c.qubits).toBe(291)
    expect(c.rounds).toBe(14)
  })

  it('finds the distance for a target, or none when Lambda is too small', () => {
    const r = distanceFor({ eps3: WILLOW_EPS3, lambda: WILLOW.lambda, cnots: 1e6 })
    expect(r.total).toBeLessThanOrEqual(0.01)
    const smaller = surgeryCost({ d: r.d - 2, eps3: WILLOW_EPS3, lambda: WILLOW.lambda, cnots: 1e6 })
    expect(smaller.total).toBeGreaterThan(0.01)
    expect(distanceFor({ eps3: 0.03, lambda: 1.04, cnots: 1e6 })).toBeNull()
  })
})
