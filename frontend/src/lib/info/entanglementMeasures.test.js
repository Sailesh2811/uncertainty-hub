import { describe, it, expect } from 'vitest'
import {
  phiPlus, partialPair, classicalCoins, productState, werner, dampedHalf, depolarisedHalf, deg,
  ptEigenvalues, negativity, logNegativity, isPpt, entanglementEntropy, concurrence, eofFromC,
  entanglementOfFormation, chshMax, fidelityPhiPlus, witnessValue, wernerClosedForms, applyLocal, LOCAL_OPS,
  filterOnce, bbpsswRound, distill, visibilityOfF, measuresOf, binaryEntropy, WERNER_ENTANGLED, WERNER_CHSH,
  PAIRS, densityOf,
} from './entanglementMeasures.js'
import { ketKron, KETS, mixEnsemble, applyUnitary, kron, identity } from '../quantum/densityMatrix.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('pure pairs', () => {
  it('every measure agrees on cos(θ/2)|00⟩ + sin(θ/2)|11⟩', () => {
    for (const t of [0, 15, 30, 45, 60, 75, 90]) {
      const r = partialPair(deg(t))
      const a = Math.cos(deg(t) / 2)
      const b = Math.sin(deg(t) / 2)
      close(entanglementEntropy(r), binaryEntropy(a * a))
      close(concurrence(r), 2 * a * b, 7)
      close(negativity(r), a * b, 7)
      // For a pure state E_F is the entanglement entropy.
      close(entanglementOfFormation(r), entanglementEntropy(r), 6)
    }
  })

  it('Φ+ is one ebit by every measure', () => {
    const m = measuresOf(phiPlus())
    close(m.entropyA, 1)
    close(m.concurrence, 1, 7)
    close(m.eof, 1, 6)
    close(m.negativity, 0.5)
    close(m.logNegativity, 1)
    close(m.chsh, 2 * Math.SQRT2)
    expect(m.pt.map((v) => Number(v.toFixed(9)))).toEqual([-0.5, 0.5, 0.5, 0.5])
  })

  it('product states score zero everywhere', () => {
    const m = measuresOf(productState())
    expect(m.entangled).toBe(false)
    close(m.concurrence, 0, 7)
    close(m.negativity, 0)
    close(m.entropyA, 0)
  })
})

describe('mixed states', () => {
  it('the classical coins have S(A) = 1 and no entanglement', () => {
    const m = measuresOf(classicalCoins())
    close(m.entropyA, 1)
    close(m.entropyAB, 1)
    close(m.concurrence, 0, 7)
    close(m.negativity, 0)
    expect(isPpt(classicalCoins())).toBe(true)
    close(m.chsh, 2)
  })

  it('every separable mixture of products passes the partial transpose test', () => {
    const states = ['|0>', '|1>', '|+>', '|->', '|+i>', '|-i>']
    for (let i = 0; i < states.length; i += 1) {
      const mix = mixEnsemble([
        { p: 0.3, psi: ketKron(KETS[states[i]], KETS[states[(i + 1) % 6]]) },
        { p: 0.7, psi: ketKron(KETS[states[(i + 2) % 6]], KETS[states[(i + 5) % 6]]) },
      ])
      expect(isPpt(mix)).toBe(true)
      close(concurrence(mix), 0, 7)
    }
  })

  it('the Werner pair matches its closed forms at every visibility', () => {
    for (let v = 0; v <= 1.0001; v += 0.05) {
      const r = werner(v)
      const cf = wernerClosedForms(v)
      close(ptEigenvalues(r)[0], cf.ptMin)
      close(negativity(r), cf.negativity)
      close(concurrence(r), cf.concurrence, 6)
      close(fidelityPhiPlus(r), cf.fidelity)
      close(chshMax(r), cf.chsh, 7)
      close(witnessValue(r), 0.5 - cf.fidelity)
    }
    close(WERNER_ENTANGLED, 1 / 3)
    close(WERNER_CHSH, 1 / Math.SQRT2)
  })

  it('depolarizing one half of Φ+ with strength p is the Werner pair v = 1 − p', () => {
    for (const p of [0.1, 0.25, 0.5, 0.8]) {
      const a = depolarisedHalf(p)
      const b = werner(1 - p)
      for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) close(a[i][j][0], b[i][j][0])
    }
  })

  it('damping one half of Φ+ leaves concurrence √(1 − p)', () => {
    for (const p of [0, 0.19, 0.36, 0.5, 0.75, 1]) close(concurrence(dampedHalf(p)), Math.sqrt(1 - p), 6)
  })

  it('log-negativity is log₂(1 + 2N)', () => {
    close(logNegativity(werner(0.5)), Math.log2(1.25))
  })
})

describe('LOCC', () => {
  it('a local unitary changes no measure, but it changes the fidelity to Φ+', () => {
    const r = partialPair(deg(60))
    const u = applyLocal(r, 'unitary')
    close(concurrence(u), concurrence(r), 7)
    close(negativity(u), negativity(r))
    close(entanglementEntropy(u), entanglementEntropy(r))
    expect(fidelityPhiPlus(u)).toBeLessThan(0.1)
  })

  it('local noise and local measurement never raise a measure', () => {
    for (const t of [20, 60, 90]) {
      const r = partialPair(deg(t))
      for (const op of Object.keys(LOCAL_OPS)) {
        const after = applyLocal(r, op)
        expect(concurrence(after)).toBeLessThanOrEqual(concurrence(r) + 1e-9)
        expect(negativity(after)).toBeLessThanOrEqual(negativity(r) + 1e-9)
      }
      close(concurrence(applyLocal(r, 'measure')), 0, 7)
    }
  })

  it('the filter succeeds with probability 2 sin²(θ/2) and loses entanglement on average', () => {
    const f = filterOnce(deg(60))
    close(f.success, 0.5)
    expect(f.afterAverage).toBeLessThan(f.before)
    // The filtered state really is Φ+: (diag(b/a, 1) ⊗ I) on a|00⟩ + b|11⟩ gives b|00⟩ + b|11⟩.
    const a = Math.cos(deg(30))
    const b = Math.sin(deg(30))
    const M = [[[b / a, 0], [0, 0]], [[0, 0], [1, 0]]]
    const out = applyUnitary(partialPair(deg(60)), kron(M, identity(2)))
    const norm = out[0][0][0] + out[1][1][0] + out[2][2][0] + out[3][3][0]
    close(norm, f.success)
    close(fidelityPhiPlus(out.map((row) => row.map(([re, im]) => [re / norm, im / norm]))), 1)
  })
})

describe('distillation', () => {
  it('one BBPSSW round from F = 0.75 gives 0.788 with success 0.722', () => {
    const r = bbpsswRound(0.75)
    expect(r.F).toBeCloseTo(0.7885, 4)
    expect(r.success).toBeCloseTo(0.7222, 4)
  })

  it('F = 1/2 is a fixed point, and above it the fidelity rises every round', () => {
    close(bbpsswRound(0.5).F, 0.5)
    for (const F0 of [0.55, 0.75, 0.9]) {
      const run = distill(F0, 6)
      for (let i = 1; i < run.length; i += 1) expect(run[i].F).toBeGreaterThan(run[i - 1].F)
    }
    expect(bbpsswRound(0.45).F).toBeLessThan(0.45)
  })

  it('the yield is the product of success over two per round', () => {
    const run = distill(0.75, 2)
    close(run[2].yield, (run[1].success / 2) * (run[2].success / 2))
  })

  it('visibility and fidelity convert both ways', () => {
    close(visibilityOfF(fidelityPhiPlus(werner(0.6))), 0.6)
  })
})

describe('the Wootters formula on a state it was not written for', () => {
  it('agrees with the X-state formula 2 max(0, |ρ03| − √(ρ11 ρ22))', () => {
    const r = dampedHalf(0.36)
    const x = 2 * Math.max(0, Math.hypot(...r[0][3]) - Math.sqrt(r[1][1][0] * r[2][2][0]))
    close(concurrence(r), x, 6)
    close(eofFromC(0.8), binaryEntropy(0.8))
    close(densityOf(PAIRS['Φ+'])[0][3][0], 0.5)
  })
})
