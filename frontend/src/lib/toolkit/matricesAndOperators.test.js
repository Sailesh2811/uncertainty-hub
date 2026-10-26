import { describe, it, expect } from 'vitest'
import {
  C, mat, X, Y, Z, H, S, T, I2, GATES, SHEAR, SYM, rotation,
  matVec, matMul, adjoint, trace, det2, isHermitian, isUnitary, eigen, eigenvalues, eigenvalueOf,
  expectation, readings, commutator, pauliProduct, csqrt, cmul, cabs, maxDiff, normalise, fmt, fmtC, fmtKet,
} from './matricesAndOperators.js'

/*
 * The general rules, checked on many matrices rather than on the chapter's
 * worked examples (the chapter test pins those).
 */

function seeded(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32 - 0.5
  }
}

const randomMatrix = (rng) => mat([[C(rng(), rng()), C(rng(), rng())], [C(rng(), rng()), C(rng(), rng())]])

describe('complex helpers', () => {
  it('csqrt squares back', () => {
    for (const z of [C(4), C(-1), C(0, 2), C(-3, -4)]) {
      expect(maxDiff([cmul(csqrt(z), csqrt(z))], [z])).toBeLessThan(1e-12)
    }
  })
})

describe('products and adjoints', () => {
  const rng = seeded(7)
  it('matMul is associative and agrees with acting twice', () => {
    for (let k = 0; k < 20; k += 1) {
      const A = randomMatrix(rng)
      const B = randomMatrix(rng)
      const v = [C(rng(), rng()), C(rng(), rng())]
      expect(maxDiff(matVec(matMul(A, B), v), matVec(A, matVec(B, v)))).toBeLessThan(1e-12)
      expect(maxDiff(adjoint(matMul(A, B)), matMul(adjoint(B), adjoint(A)))).toBeLessThan(1e-12)
    }
  })

  it('knows which gates are Hermitian and which are unitary', () => {
    expect(Object.keys(GATES).filter((k) => isHermitian(GATES[k]))).toEqual(['I', 'X', 'Y', 'Z', 'H'])
    expect(Object.keys(GATES).every((k) => isUnitary(GATES[k]))).toBe(true)
    expect(isUnitary(SHEAR)).toBe(false)
    expect(isUnitary(rotation(37))).toBe(true)
    expect(maxDiff(matMul(X, X), I2)).toBeLessThan(1e-12)
  })
})

describe('eigenvalues and eigenvectors', () => {
  const rng = seeded(11)
  it('satisfy Av = λv, and the eigenvalues add to the trace and multiply to the determinant', () => {
    for (let k = 0; k < 30; k += 1) {
      const A = randomMatrix(rng)
      const { pairs } = eigen(A)
      for (const { value, vector } of pairs) {
        expect(maxDiff(matVec(A, vector), vector.map((z) => cmul(value, z)))).toBeLessThan(1e-9)
        expect(cabs(vector[0]) ** 2 + cabs(vector[1]) ** 2).toBeCloseTo(1, 12)
      }
      const [l1, l2] = eigenvalues(A)
      expect(maxDiff([C(l1.re + l2.re, l1.im + l2.im)], [trace(A)])).toBeLessThan(1e-9)
      expect(maxDiff([cmul(l1, l2)], [det2(A)])).toBeLessThan(1e-9)
    }
  })

  it('handles diagonal matrices, repeated eigenvalues and shears', () => {
    expect(eigen(I2).pairs.map((p) => p.value.re)).toEqual([1, 1])
    expect(eigen(I2).defective).toBe(false)
    expect(eigen(SHEAR).defective).toBe(true)
    expect(eigen(mat([[-1, 0], [0, 2]])).pairs.map((p) => p.value.re)).toEqual([2, -1])
    expect(eigenvalueOf(SYM, [C(1), C(1)]).re).toBeCloseTo(3, 12)
    expect(eigenvalueOf(SYM, [C(1), C(0)])).toBeNull()
  })

  it('Hermitian matrices have real eigenvalues; Y has (1, i)/√2 for +1', () => {
    for (const A of [X, Y, Z, H, SYM]) for (const p of eigen(A).pairs) expect(Math.abs(p.value.im)).toBeLessThan(1e-12)
    expect(fmtKet(eigen(Y).pairs[0].vector)).toBe('(0.707, 0.707i)')
  })
})

describe('expectation values and commutators', () => {
  const rng = seeded(3)
  it('⟨ψ|A|ψ⟩ equals Σ λ p for Hermitian A on random states', () => {
    for (let k = 0; k < 20; k += 1) {
      const psi = normalise([C(rng(), rng()), C(rng(), rng())])
      for (const A of [X, Y, Z, H]) {
        const e = expectation(A, psi)
        expect(Math.abs(e.im)).toBeLessThan(1e-12)
        expect(readings(A, psi).mean).toBeCloseTo(e.re, 10)
      }
    }
  })

  it('the Pauli table is closed, and different Paulis anticommute', () => {
    for (const p of 'XYZ') for (const q of 'XYZ') {
      expect(pauliProduct(p, q)).not.toBeNull()
      if (p !== q) expect(maxDiff(commutator(GATES[p], GATES[q]), matMul(GATES[p], GATES[q]).map((row) => row.map((z) => C(2 * z.re, 2 * z.im))))).toBeLessThan(1e-12)
    }
    expect(maxDiff(commutator(S, T), [[C(0), C(0)], [C(0), C(0)]])).toBeLessThan(1e-12)
  })
})

describe('formatting', () => {
  it('uses a real minus sign and never prints −0', () => {
    expect(fmt(-0.28)).toBe('−0.280')
    expect(fmt(-1e-9)).toBe('0.000')
    expect(fmtC(C(0, -1))).toBe('−1.000i')
    expect(fmtC(C(0.5, -0.5))).toBe('0.500 − 0.500i')
  })
})
