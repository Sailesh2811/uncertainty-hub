import { describe, expect, it } from 'vitest'
import {
  TEXTBOOK_T, eig2, maxOffDiagonal, classical, lamHat, clockTop, rotation, qpeProbs, hhl,
  cnotCount, noisyOutcomes, zError, clockSweep, sampleRun, shotsNeeded,
} from './hhl.js'

// A tiny seeded generator, as in bell.test.js.
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const TEXTBOOK = { a: 1, c: -1 / 3, d: 1, beta: 0, n: 2, t: TEXTBOOK_T, C: 2 / 3 }
const OFFGRID = { a: 1.2, c: 0.5, d: 0.8, beta: 0, n: 3, t: TEXTBOOK_T, C: 0.4 }
const ILL = { a: 1, c: 0.9, d: 1, beta: (40 * Math.PI) / 180, n: 4, t: (2 * Math.PI) / 2.1, C: 0.1 }
const WRAP = { a: 1.2, c: 0.5, d: 0.8, beta: 0.3, n: 3, t: (2 * Math.PI) / 1.2, C: 0.4 }

describe('classical side', () => {
  it('diagonalises a symmetric 2x2', () => {
    const { lam, vec } = eig2(1.2, 0.5, 0.8)
    for (let j = 0; j < 2; j++) {
      const [u0, u1] = vec[j]
      expect(1.2 * u0 + 0.5 * u1).toBeCloseTo(lam[j] * u0, 12)
      expect(0.5 * u0 + 0.8 * u1).toBeCloseTo(lam[j] * u1, 12)
      expect(Math.hypot(u0, u1)).toBeCloseTo(1, 12)
    }
    expect(lam[0]).toBeLessThan(lam[1])
  })

  it('solves the textbook system by hand: x = (9/8)(1, 1/3), kappa 2, <Z> 0.8', () => {
    const cl = classical(TEXTBOOK)
    expect(cl.lam[0]).toBeCloseTo(2 / 3, 12)
    expect(cl.lam[1]).toBeCloseTo(4 / 3, 12)
    expect(cl.xRaw[0]).toBeCloseTo(9 / 8, 12)
    expect(cl.xRaw[1]).toBeCloseTo(3 / 8, 12)
    expect(cl.kappa).toBeCloseTo(2, 12)
    expect(cl.z).toBeCloseTo(0.8, 12)
  })

  it('keeps the smallest eigenvalue above the floor at the largest allowed c', () => {
    const c = maxOffDiagonal(1.5, 0.6, 0.05)
    expect(eig2(1.5, c, 0.6).lam[0]).toBeCloseTo(0.05, 12)
  })
})

describe('the clock', () => {
  it('reads the textbook eigenvalues exactly on levels 1 and 2', () => {
    expect(lamHat(1, 2, TEXTBOOK_T)).toBeCloseTo(2 / 3, 12)
    expect(lamHat(2, 2, TEXTBOOK_T)).toBeCloseTo(4 / 3, 12)
    expect(clockTop(TEXTBOOK_T)).toBeCloseTo(8 / 3, 12)
    expect(hhl(TEXTBOOK).clock.map((p) => +p.toFixed(12))).toEqual([0, 0.5, 0.5, 0])
  })

  it('spreads an off-grid eigenvalue over neighbouring levels, and the spread sums to 1', () => {
    const p = qpeProbs(0.3, 3) // N phi = 2.4
    expect(p.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12)
    expect(p.indexOf(Math.max(...p))).toBe(2)
    expect(p[2]).toBeLessThan(0.9)
    expect(p[3]).toBeGreaterThan(0.05)
  })

  it('turns the ancilla by C / lamHat, not at all on level 0, and clips at 1', () => {
    expect(rotation(2, TEXTBOOK_T, 2 / 3)).toEqual([0, 1, 0.5, 1 / 3].map((v, i) => (i ? expect.closeTo(v, 12) : 0)))
    const f = rotation(3, TEXTBOOK_T, 1)
    expect(f[1]).toBe(1) // C / lamHat(1) = 3 would be an impossible sine
    expect(f[4]).toBeCloseTo(0.75, 12)
  })
})

describe('the circuit, against Qiskit statevectors', () => {
  // Numbers printed by Qiskit 1.x Statevector for the code track's circuit
  // (RY(2 beta) prep, controlled UnitaryGate powers, IQFT, UCRYGate, inverse).
  const cases = [
    ['textbook', TEXTBOOK, { keep: [0.5625, 0.0625], anc: [0.5625, 0.0625], fidKeep: 1, fidAnc: 1 }],
    ['off-grid', OFFGRID, { keep: [0.1850360108, 0.0553431671], anc: [0.2009778252, 0.0776464405], fidKeep: 0.9966231783, fidAnc: 0.9562486908 }],
    ['ill-conditioned', ILL, { keep: [0.0079477688, 0.0000836299], anc: [0.01325915, 0.005146561], fidKeep: 0.8849615499, fidAnc: 0.554400259 }],
    ['wrapped', WRAP, { keep: [0.8100512768, 0.0889598844], anc: [0.8250671091, 0.0952863348], fidKeep: 0.7556971095, fidAnc: 0.7501301284 }],
  ]
  for (const [name, params, q] of cases) {
    it(`matches the ${name} case`, () => {
      const r = hhl(params)
      r.keep.forEach((v, s) => expect(v).toBeCloseTo(q.keep[s], 9))
      r.anc.forEach((v, s) => expect(v).toBeCloseTo(q.anc[s], 9))
      expect(r.fidKeep).toBeCloseTo(q.fidKeep, 9)
      expect(r.fidAnc).toBeCloseTo(q.fidAnc, 9)
      expect(r.pAnc).toBeCloseTo(q.anc[0] + q.anc[1], 9)
    })
  }

  it('recovers the textbook solution with the right signs', () => {
    const r = hhl(TEXTBOOK)
    expect(r.xKeep[0]).toBeCloseTo(0.75 / Math.sqrt(0.625), 12)
    expect(r.xKeep[1]).toBeCloseTo(0.25 / Math.sqrt(0.625), 12)
    expect(r.zKeep).toBeCloseTo(0.8, 12)
  })

  it('flags a wrapped largest eigenvalue and a clipped rotation', () => {
    expect(hhl(WRAP).wrapped).toBe(true)
    expect(hhl(OFFGRID).wrapped).toBe(false)
    expect(hhl({ ...OFFGRID, C: 2 / 3 }).clipped).toBe(true)
    expect(hhl(OFFGRID).clipped).toBe(false)
  })

  it('hits the 1/kappa^2 floor when b lies along the largest eigenvector and C = lam_min', () => {
    // A = [[1, c], [c, 1]] has u_max = (1, 1)/sqrt 2; a fine clock reads both
    // eigenvalues almost exactly, so P(kept) -> (C / lam_max)^2 = 1 / kappa^2.
    const c = 0.6 // eigenvalues 0.4 and 1.6 sit on levels 3 and 12 of a 4-qubit clock covering 0 to 32/15
    const r = hhl({ a: 1, c, d: 1, beta: Math.PI / 4, n: 4, t: (2 * Math.PI * 15) / 32, C: 0.4 })
    expect(r.kappa).toBeCloseTo(4, 12)
    expect(r.pKeep).toBeCloseTo(1 / 16, 9)
  })
})

describe('hardware model', () => {
  it('counts CNOTs as Qiskit does for a generic A', () => {
    expect([2, 3, 4, 5, 6].map(cnotCount)).toEqual([22, 38, 68, 104, 166])
  })

  it('computes the ancilla-0 branch as Qiskit does', () => {
    const r = hhl(OFFGRID)
    expect(r.keep0[0]).toBeCloseTo(0.5757386988, 9)
    expect(r.keep0[1]).toBeCloseTo(0.0790215072, 9)
    // Both branches together account for every clock-0 outcome of an exact estimate.
    const t = hhl(TEXTBOOK)
    expect(t.keep0[0] + t.keep0[1] + t.pKeep).toBeCloseTo(1, 12)
  })

  it('leaves an ideal device alone', () => {
    const o = noisyOutcomes(hhl(TEXTBOOK), 0)
    expect(o.z).toBeCloseTo(0.8, 12)
    expect(o.pKept).toBeCloseTo(0.625, 12)
  })

  it('matches the flip model written in Python (code step 4)', () => {
    const o = noisyOutcomes(hhl(TEXTBOOK), 0.01)
    expect(o.F0).toBeCloseTo(0.99 ** 22, 12)
    expect(o.pKept).toBeCloseTo(0.555441, 6)
    expect(o.z).toBeCloseTo(0.75454, 5)
  })

  it('finds n = 5 best for the off-grid system at 1% CNOT error and 10,000 shots', () => {
    const rows = clockSweep(OFFGRID, 0.01, 10000)
    const best = rows.reduce((b, r) => (r.rms < b.rms ? r : b))
    expect(best.n).toBe(5)
    expect(best.rms).toBeCloseTo(0.059766, 5)
    expect(rows.find((r) => r.n === 2).rms).toBeCloseTo(0.326862, 5)
  })

  it('lets ancilla flips swamp an ill-conditioned run', () => {
    const r = hhl({ ...ILL, n: 5 })
    const o = noisyOutcomes(r, 0.01)
    expect(r.pKeep).toBeLessThan(0.01)
    expect(o.pKept).toBeGreaterThan(3 * r.pKeep)
    expect(Math.abs(o.z - r.z)).toBeGreaterThan(0.5)
  })

  it('splits the error into bias and shot noise', () => {
    const e = zError(hhl(TEXTBOOK), 0, 1000)
    expect(e.bias).toBeCloseTo(0, 12)
    expect(e.sd).toBeCloseTo(Math.sqrt(0.36 / 625), 12)
  })
})

describe('shots', () => {
  it('estimates <Z> within its error bar, and keeps about P(kept) of the shots', () => {
    const r = hhl(TEXTBOOK)
    const s = sampleRun(r, 20000, mulberry32(7))
    expect(Math.abs(s.kept / 20000 - 0.625)).toBeLessThan(0.015)
    expect(Math.abs(s.z - 0.8)).toBeLessThan(4 * s.se)
    expect(s.se).toBeCloseTo(Math.sqrt((1 - s.z * s.z) / s.kept), 12)
  })

  it('needs (1 - z^2) / (eps^2 P) shots', () => {
    expect(shotsNeeded(0.8, 0.625, 0.01)).toBeCloseTo(5760, 6)
  })
})
