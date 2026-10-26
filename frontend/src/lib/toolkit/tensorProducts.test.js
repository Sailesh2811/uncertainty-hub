import { describe, it, expect } from 'vitest'
import { simulate } from '../quantum/simulator.js'
import {
  c, STATES, GATES, CNOT, kronVec, kronMat, matVec, matMul, maxDiff, normSquared, dimension, productNumbers,
  stateBytes, factorDet, factorise, isProduct, twoQubitState, gateOnQubit, labelQubits, BELL, concurrence, fmt,
  bitLabel, LABELS_2, cabs,
} from './tensorProducts.js'

const re = (v) => v.map((z) => z.re)
const R = Math.SQRT1_2

describe('vectors', () => {
  it('(a, b) ⊗ (c, d) = (ac, ad, bc, bd)', () => {
    expect(re(kronVec([2, 3], [5, 7]))).toEqual([10, 14, 15, 21])
    expect(re(kronVec(STATES['|0⟩'], STATES['|1⟩']))).toEqual([0, 1, 0, 0])
    expect(LABELS_2.map((_, i) => bitLabel(i, 2))).toEqual(LABELS_2)
  })

  it('|+⟩ ⊗ |0⟩ and (0.6, 0.8) ⊗ |+⟩, lengths multiply', () => {
    const v = kronVec(STATES['|+⟩'], STATES['|0⟩'])
    expect(re(v)[0]).toBeCloseTo(R, 12)
    expect(re(v)[2]).toBeCloseTo(R, 12)
    const w = re(kronVec([0.6, 0.8], STATES['|+⟩']))
    expect(w[0]).toBeCloseTo(0.424, 3)
    expect(w[3]).toBeCloseTo(0.566, 3)
    expect(normSquared(kronVec([0.6, 0.8], STATES['|+⟩']))).toBeCloseTo(1, 12)
    expect(re(kronVec(STATES['|+⟩'], STATES['|1⟩']))[3]).toBeCloseTo(0.707, 3)
  })

  it('dimensions: 2^n amplitudes, 2n for separate qubits, 16 bytes each', () => {
    expect(dimension(3)).toBe(8)
    expect(dimension(10)).toBe(1024)
    expect(dimension(30)).toBe(1073741824)
    expect(productNumbers(30)).toBe(60)
    expect(stateBytes(30)).toBe(17179869184)
    expect(stateBytes(30) / 2 ** 30).toBe(16)
  })
})

describe('matrices', () => {
  it('X ⊗ I is the block matrix [[0, I], [I, 0]]', () => {
    const M = kronMat(GATES.X, GATES.I)
    expect(M.map(re)).toEqual([[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 0, 0], [0, 1, 0, 0]])
    expect(kronMat(GATES.I, GATES.X).map(re)).toEqual([[0, 1, 0, 0], [1, 0, 0, 0], [0, 0, 0, 1], [0, 0, 1, 0]])
    // X ⊗ I takes |01⟩ to |11⟩.
    expect(re(matVec(M, [0, 1, 0, 0]))).toEqual([0, 0, 0, 1])
  })

  it('mixed product: (A ⊗ B)(a ⊗ b) = Aa ⊗ Bb, and (A ⊗ B)(C ⊗ D) = AC ⊗ BD', () => {
    const lhs = matVec(kronMat(GATES.X, GATES.H), kronVec(STATES['|0⟩'], STATES['|0⟩']))
    const rhs = kronVec(matVec(GATES.X, STATES['|0⟩']), matVec(GATES.H, STATES['|0⟩']))
    expect(maxDiff(lhs, rhs)).toBeLessThan(1e-12)
    expect(re(lhs).map((x) => Number(x.toFixed(3)))).toEqual([0, 0, 0.707, 0.707])
    const prod = matMul(kronMat(GATES.X, GATES.I), kronMat(GATES.I, GATES.H))
    expect(maxDiff(prod, kronMat(GATES.X, GATES.H))).toBeLessThan(1e-12)
    for (const A of Object.values(GATES)) for (const B of Object.values(GATES)) {
      const l = matMul(kronMat(A, B), kronMat(GATES.H, GATES.S))
      expect(maxDiff(l, kronMat(matMul(A, GATES.H), matMul(B, GATES.S)))).toBeLessThan(1e-12)
    }
  })

  it('CNOT turns the product |+⟩ ⊗ |0⟩ into the Bell state, which does not factor', () => {
    const out = matVec(CNOT, kronVec(STATES['|+⟩'], STATES['|0⟩']))
    expect(maxDiff(out, BELL)).toBeLessThan(1e-12)
    expect(isProduct(out)).toBe(false)
  })
})

describe('the factor test', () => {
  it('product states give 0 and are split back into their factors', () => {
    const s = [0.36, 0.48, 0.48, 0.64]
    expect(cabs(factorDet(s))).toBeLessThan(1e-12)
    const f = factorise(s)
    expect(re(f.first).map((x) => Number(x.toFixed(3)))).toEqual([0.6, 0.8])
    expect(re(f.second).map((x) => Number(x.toFixed(3)))).toEqual([0.6, 0.8])
    expect(maxDiff(kronVec(f.first, f.second), s.map((x) => c(x)))).toBeLessThan(1e-12)
    expect(factorDet([0.5, 0.5, 0.5, 0.5]).re).toBe(0)
    for (const a of Object.values(STATES)) for (const b of Object.values(STATES)) {
      const v = kronVec(a, b)
      expect(cabs(factorDet(v))).toBeLessThan(1e-12)
      const g = factorise(v)
      expect(maxDiff(kronVec(g.first, g.second), v)).toBeLessThan(1e-12)
    }
    // A product with a zero first row.
    expect(re(factorise([0, 0, 0.6, 0.8]).first)).toEqual([0, 1])
  })

  it('the Bell state gives 1/2, (½, ½, ½, −½) gives −1/2', () => {
    expect(factorDet(BELL).re).toBeCloseTo(0.5, 12)
    expect(factorDet([0.5, 0.5, 0.5, -0.5]).re).toBeCloseTo(-0.5, 12)
    expect(factorise(BELL)).toBeNull()
    expect(concurrence(BELL)).toBeCloseTo(1, 12)
    // cos θ |00⟩ + sin θ |11⟩ gives ½ sin 2θ; 30° gives 0.433.
    const t = Math.PI / 6
    expect(factorDet([Math.cos(t), 0, 0, Math.sin(t)]).re).toBeCloseTo(0.433, 3)
  })
})

describe('ordering', () => {
  it('q0 = |+⟩, q1 = |1⟩: textbook 01 and 11, Qiskit 10 and 11', () => {
    const tb = re(twoQubitState(STATES['|+⟩'], STATES['|1⟩'], 'textbook')).map((x) => Number(x.toFixed(3)))
    const qk = re(twoQubitState(STATES['|+⟩'], STATES['|1⟩'], 'qiskit')).map((x) => Number(x.toFixed(3)))
    expect(tb).toEqual([0, 0.707, 0, 0.707])
    expect(qk).toEqual([0, 0, 0.707, 0.707])
    expect(labelQubits('qiskit')).toEqual(['q1', 'q0'])
  })

  it("the 'qiskit' order is exactly what the app's simulator produces", () => {
    const presets = { '|0⟩': '|0>', '|1⟩': '|1>', '|+⟩': '|+>', '|−⟩': '|->', '|+i⟩': '|i>' }
    for (const [k0, p0] of Object.entries(presets)) for (const [k1, p1] of Object.entries(presets)) {
      const { amplitudes } = simulate({ numQubits: 2, gates: [], inits: [p0, p1] })
      const ours = twoQubitState(STATES[k0], STATES[k1], 'qiskit')
      LABELS_2.forEach((label, i) => {
        expect(amplitudes[label].real).toBeCloseTo(ours[i].re, 12)
        expect(amplitudes[label].imag).toBeCloseTo(ours[i].im, 12)
      })
    }
  })

  it('X on qubit 0 is X ⊗ I in the textbook and I ⊗ X in Qiskit order', () => {
    expect(maxDiff(gateOnQubit(GATES.X, 0, 'textbook'), kronMat(GATES.X, GATES.I))).toBe(0)
    expect(maxDiff(gateOnQubit(GATES.X, 0, 'qiskit'), kronMat(GATES.I, GATES.X))).toBe(0)
    expect(maxDiff(gateOnQubit(GATES.H, 1, 'qiskit'), kronMat(GATES.H, GATES.I))).toBe(0)
  })

  it('formats with a real minus sign and an i', () => {
    expect(fmt(-0.5)).toBe('−0.500')
    expect(fmt(c(0, R))).toBe('0.707i')
    expect(fmt(c(0.5, -0.5))).toBe('0.500 − 0.500i')
    expect(fmt(-1e-9)).toBe('0.000')
  })
})
