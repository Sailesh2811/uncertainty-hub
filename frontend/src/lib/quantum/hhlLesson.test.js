import { describe, it, expect } from 'vitest'
import {
  qubitsFor, normalise, eigSym, conditionNumber, matrixFromEigen, classicalSolve, expectation,
  idealHhl, hhlRun, successAt, repetitions, worstCaseSuccess, hhlCost, optimalCost,
  conjugateGradientCost, readoutRuns, WORKED_2, WORKED_4, ENCODE_EXAMPLE,
} from './hhlLesson.js'
import { hhl } from './hhl.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('linear algebra', () => {
  it('diagonalises a symmetric matrix: A u = λ u, unit vectors, ascending', () => {
    for (const A of [WORKED_2.A, WORKED_4.A, [[1.2, 0.5], [0.5, 0.8]]]) {
      const { lam, vec } = eigSym(A)
      lam.forEach((l, j) => {
        const Au = A.map((row) => row.reduce((s, a, k) => s + a * vec[j][k], 0))
        Au.forEach((v, i) => close(v, l * vec[j][i], 10))
        close(Math.hypot(...vec[j]), 1, 12)
      })
      expect([...lam]).toEqual([...lam].sort((x, y) => x - y))
    }
  })

  it('builds a 2x2 from its eigenvalues; 1 and 3 at 45° is [[2, 1], [1, 2]]', () => {
    const A = matrixFromEigen(1, 3)
    close(A[0][0], 2); close(A[0][1], 1); close(A[1][1], 2)
    close(conditionNumber(A), 3)
    close(conditionNumber([[0.5, 0], [0, 2]]), 4)
  })

  it('counts the qubits for amplitude encoding', () => {
    expect(qubitsFor(4)).toBe(2)
    expect(qubitsFor(1000)).toBe(10)
    expect(qubitsFor(1024)).toBe(10)
    expect(qubitsFor(2 ** 20)).toBe(20)
    expect(normalise(ENCODE_EXAMPLE).map((v) => +v.toFixed(12))).toEqual([0.8, 0.4, 0.4, 0.2])
  })
})

describe('the worked 2x2 system', () => {
  it('classical: x = (2/3, −1/3), |x⟩ = (2, −1)/√5, ⟨Z⟩ = 0.6', () => {
    const cl = classicalSolve(WORKED_2.A, WORKED_2.b)
    close(cl.x[0], 2 / 3); close(cl.x[1], -1 / 3)
    close(cl.xState[0], 2 / Math.sqrt(5)); close(cl.xState[1], -1 / Math.sqrt(5))
    close(Math.hypot(...cl.x), Math.sqrt(5) / 3)
    close(expectation(cl.xState, [[1, 0], [0, -1]]), 0.6)
    close(cl.lam[0], 1); close(cl.lam[1], 3)
    close(cl.beta[0], Math.SQRT1_2); close(cl.beta[1], Math.SQRT1_2)
  })

  it('ideal HHL: amplitudes 0.707 and 0.236, success 5/9, kept vector is x', () => {
    const r = idealHhl(WORKED_2.A, WORKED_2.b, 1)
    close(r.ancilla[0], 1); close(r.ancilla[1], 1 / 3)
    close(r.amps[0], Math.SQRT1_2); close(r.amps[1], Math.SQRT1_2 / 3)
    close(r.pSuccess, 5 / 9)
    close(r.kept[0], 2 / 3); close(r.kept[1], -1 / 3)
    close(r.fidelity, 1)
  })

  it('the finite register run: bars of 0.5 at 1 and 3, success 0.556, fidelity 1', () => {
    const r = hhlRun(WORKED_2.A, WORKED_2.b, WORKED_2)
    expect(r.register.map((p) => +p.toFixed(12))).toEqual([0, 0.5, 0, 0.5])
    expect(r.readings).toEqual([0, 1, 2, 3].map((v) => expect.closeTo(v, 12)))
    close(r.pAnc, 5 / 9); close(r.fidelity, 1); close(r.pClean, 5 / 9); close(r.fidClean, 1)
    close(r.out[0], 0.894427191); close(r.out[1], -0.4472135955)
  })

  it('C = 0.5 keeps the answer and costs runs; C = 2 clips and bends it', () => {
    const low = hhlRun(WORKED_2.A, WORKED_2.b, { ...WORKED_2, C: 0.5 })
    expect(low.pAnc).toBeCloseTo(0.139, 3)
    close(low.fidelity, 1)
    const high = hhlRun(WORKED_2.A, WORKED_2.b, { ...WORKED_2, C: 2 })
    expect(high.pAnc).toBeCloseTo(0.722, 3)
    expect(high.fidelity).toBeCloseTo(0.931, 3)
  })

  it('agrees with the project simulator in lib/quantum/hhl.js', () => {
    for (const [l1, l2, n] of [[1, 2.5, 2], [1, 2.5, 3], [0.75, 3.25, 3]]) {
      const A = matrixFromEigen(l1, l2)
      const mine = hhlRun(A, [1, 0], { n, t: Math.PI / 2, C: 0.5 })
      const theirs = hhl({ a: A[0][0], c: A[0][1], d: A[1][1], beta: 0, n, t: Math.PI / 2, C: 0.5 })
      close(mine.pAnc, theirs.pAnc, 10)
      close(mine.fidelity, theirs.fidAnc, 10)
      close(mine.pClean, theirs.pKeep, 10)
      close(mine.fidClean, theirs.fidKeep, 10)
    }
  })

  it('an eigenvalue between grid values: 2.5 with n = 2 gives 0.969, n = 3 gives 1', () => {
    const A = matrixFromEigen(1, 2.5)
    const two = hhlRun(A, [1, 0], { n: 2, t: Math.PI / 2, C: 1 })
    expect(two.fidelity).toBeCloseTo(0.969, 3)
    expect(two.pAnc).toBeCloseTo(0.614, 3)
    expect(two.register.map((p) => +p.toFixed(3))).toEqual([0.037, 0.537, 0.213, 0.213])
    const three = hhlRun(A, [1, 0], { n: 3, t: Math.PI / 2, C: 1 })
    close(three.fidelity, 1)
    expect(three.pAnc).toBeCloseTo(0.58, 9)
  })
})

describe('the worked 4x4 system', () => {
  it('eigenvalues 1, 2, 3, 4; b = |00⟩ has β = ½ each', () => {
    const { lam } = eigSym(WORKED_4.A)
    lam.forEach((l, i) => close(l, i + 1))
    classicalSolve(WORKED_4.A, WORKED_4.b).beta.forEach((b) => close(Math.abs(b), 0.5))
  })

  it('success 0.356 and fidelity 1 with three register qubits; 0.607 with two', () => {
    const ideal = idealHhl(WORKED_4.A, WORKED_4.b, 1)
    close(ideal.pSuccess, (1 + 1 / 4 + 1 / 9 + 1 / 16) / 4)
    expect(ideal.pSuccess).toBeCloseTo(0.356, 3)
    const r = hhlRun(WORKED_4.A, WORKED_4.b, WORKED_4)
    close(r.pAnc, ideal.pSuccess); close(r.fidelity, 1)
    const short = hhlRun(WORKED_4.A, WORKED_4.b, { ...WORKED_4, n: 2 })
    expect(short.fidelity).toBeCloseTo(0.607, 3)
  })
})

describe('condition number and cost', () => {
  it('success w + (1 − w)/κ², worst case 1/κ²', () => {
    close(worstCaseSuccess(3), 1 / 9)
    close(successAt(10, 0), 0.01)
    close(successAt(3, 0.5), 0.5 + 0.5 / 9)
    close(successAt(1, 0.3), 1)
  })

  it('runs: 9 plain and 2.3 amplified at κ = 3; 10,000 and 79 at κ = 100; 7.8 at κ = 10', () => {
    close(repetitions(1 / 9).plain, 9)
    expect(repetitions(1 / 9).amplified).toBeCloseTo(2.31, 2)
    close(repetitions(1e-4).plain, 1e4, 6)
    expect(Math.round(repetitions(1e-4).amplified)).toBe(79)
    expect(repetitions(0.01).amplified).toBeCloseTo(7.84, 2)
  })

  it('the three formulas at N = 2^20, s = 4, κ = 100, ε = 0.01', () => {
    const args = { N: 2 ** 20, s: 4, kappa: 100, eps: 0.01 }
    close(hhlCost(args), 3.2e8, 0)
    expect(optimalCost(args) / 1e4).toBeCloseTo(3.684, 3)
    expect(conjugateGradientCost(args) / 1e8).toBeCloseTo(1.932, 3)
    expect(Math.round(hhlCost(args) / optimalCost(args) / 1000)).toBe(9)
    expect(conjugateGradientCost(args) / optimalCost(args)).toBeGreaterThan(5000)
  })

  it('readout: ⟨Z⟩ = 0.6 to 0.01 takes 6,400 kept and 11,520 total runs', () => {
    const r = readoutRuns(0.6, 5 / 9, 0.01)
    close(r.kept, 6400, 6)
    close(r.total, 11520, 6)
  })
})
