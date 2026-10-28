import { describe, it, expect } from 'vitest'
import {
  C, ket, KET0, KET1, PLUS, MINUS, PLUS_I, MINUS_I, inner, innerNoConj, norm, normalise, fromAngles,
  BASES, angleBasis, coordinates, squaredOverlaps, project, isOrthonormal, addVec, scaleVec, vecLength,
  fmt, fmtC, cabs2,
} from './vectorsAndKets.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('vectors and kets', () => {
  it('adds and scales arrows, and measures them', () => {
    expect(addVec([2, 1], [1, 3])).toEqual([3, 4])
    expect(scaleVec(2, [2, 1])).toEqual([4, 2])
    close(vecLength([3, 4]), 5)
  })

  it('takes the conjugate of the bra', () => {
    const phi = ket(1, C(0, 1))
    const z = inner(phi, phi)
    close(z.re, 2)
    close(z.im, 0)
    close(innerNoConj(phi, phi).re, 0)
    const w = inner(phi, ket(C(0, 1), 1))
    close(w.re, 0)
    close(w.im, 0)
    const v = inner(ket(C(1, 1), 2), ket(3, C(0, 1)))
    close(v.re, 3)
    close(v.im, -1)
  })

  it('swapping the two sides conjugates the answer', () => {
    const a = ket(C(1, 1), 2)
    const b = ket(3, C(0, 1))
    const ab = inner(a, b)
    const ba = inner(b, a)
    close(ab.re, ba.re)
    close(ab.im, -ba.im)
  })

  it('normalises', () => {
    close(norm(ket(1, 1)), Math.SQRT2)
    const n = normalise(ket(1, 1))
    close(n[0].re, Math.SQRT1_2)
    close(norm(n), 1)
    close(norm(ket(3, C(0, 4))), 5)
    close(norm(ket(C(1, 1), 2)), Math.sqrt(6))
    expect(normalise(ket(0, 0))).toEqual(ket(0, 0))
  })

  it('has orthonormal Z, X and Y bases', () => {
    for (const b of [[KET0, KET1], [PLUS, MINUS], [PLUS_I, MINUS_I], angleBasis(30).vectors]) {
      expect(isOrthonormal(b)).toBe(true)
    }
    expect(isOrthonormal([ket(1, 1), ket(1, -1)])).toBe(false)
    expect(isOrthonormal([KET0, PLUS])).toBe(false)
  })

  it('writes |0⟩ in the X basis as (|+⟩ + |−⟩)/√2', () => {
    const [p, m] = coordinates(KET0, BASES.X.vectors)
    close(p.re, Math.SQRT1_2)
    close(m.re, Math.SQRT1_2)
  })

  it('gives ψ = (0.6, 0.8) its coordinates and squared overlaps', () => {
    const psi = ket(0.6, 0.8)
    const [p, m] = coordinates(psi, BASES.X.vectors)
    close(p.re, 1.4 / Math.SQRT2)
    close(m.re, -0.2 / Math.SQRT2)
    const [pp, pm] = squaredOverlaps(psi, BASES.X.vectors)
    close(pp, 0.98)
    close(pm, 0.02)
    const proj = project(psi, PLUS)
    close(proj[0].re, 0.7)
    close(proj[1].re, 0.7)
  })

  it('builds a state from its angles', () => {
    const s = fromAngles(60, 0)
    close(s[0].re, Math.sqrt(3) / 2)
    close(s[1].re, 0.5)
    close(squaredOverlaps(s, BASES.X.vectors)[0], (2 + Math.sqrt(3)) / 4)
    close(squaredOverlaps(fromAngles(60, 90), BASES.X.vectors)[0], 0.5)
    close(squaredOverlaps(s, angleBasis(30).vectors)[0], 1)
    close(cabs2(fromAngles(60, 90)[1]), 0.25)
  })

  it('formats with a real minus sign', () => {
    expect(fmt(-0.0001)).toBe('0.000')
    expect(fmt(-0.5)).toBe('−0.500')
    expect(fmtC(C(3, -1))).toBe('3.000 − 1.000i')
    expect(fmtC(C(0, 0.8))).toBe('0.800i')
    expect(fmtC(C(0.6, 0))).toBe('0.600')
  })
})
