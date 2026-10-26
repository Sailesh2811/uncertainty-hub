import { describe, it, expect } from 'vitest'
import {
  cx, I, add, mul, conj, abs, abs2, argDeg, naiveArgDeg, quadrant, expi, fromPolar, div, powersOf,
  quarterTurns, interference, crossTerm, equalInterference, relativePhaseState, withGlobalPhase,
  outcomeProbs, plusProb, fmt, fmtC, fmtDeg,
} from './complexNumbers.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const same = (z, w, d = 9) => { close(z.re, w.re, d); close(z.im, w.im, d) }

describe('complex arithmetic', () => {
  it('i² = −1 and the powers of i cycle with period four', () => {
    same(mul(I, I), cx(-1, 0))
    same(mul(mul(I, I), I), cx(0, -1))
    same(powersOf(cx(1, 0), I, 4)[4], cx(1, 0))
  })

  it('adds part by part and multiplies by FOIL', () => {
    same(add(cx(2, 3), cx(1, -1)), cx(3, 2))
    same(mul(cx(1, 2), cx(3, -1)), cx(5, 5))
    same(mul(cx(2, 1), cx(2, -1)), cx(5, 0))
  })

  it('multiplying by i is a quarter turn', () => {
    const [z, iz, i2z, i3z] = quarterTurns(cx(3, 2))
    same(z, cx(3, 2))
    same(iz, cx(-2, 3))
    same(i2z, cx(-3, -2))
    same(i3z, cx(2, -3))
    close(argDeg(iz) - argDeg(z), 90)
    close(abs(iz), abs(z))
  })

  it('length and angle, with atan2 quadrants', () => {
    close(abs(cx(3, 4)), 5)
    close(argDeg(cx(3, 4)), 53.13010235, 6)
    close(abs(cx(-1, -1)), Math.SQRT2)
    close(argDeg(cx(-1, -1)), -135)
    close(naiveArgDeg(cx(-1, -1)), 45)
    close(argDeg(cx(-3, 4)), 126.86989765, 6)
    close(naiveArgDeg(cx(-3, 4)), -53.13010235, 6)
    close(argDeg(I), 90)
    close(argDeg(cx(-1, 0)), 180)
    expect(quadrant(cx(-1, -1))).toBe(3)
    expect(quadrant(cx(-3, 4))).toBe(2)
    expect(quadrant(cx(0, 1))).toBe(0)
    same(fromPolar(2, 60), cx(1, Math.sqrt(3)))
  })

  it('Euler: e^{iθ} sits on the unit circle; e^{i90°} = i, e^{i180°} = −1; lengths multiply, angles add', () => {
    for (const t of [0, 1, 37, 90, 200]) close(abs(expi(t)), 1)
    close(abs(expi((1 * 180) / Math.PI)), 1)
    same(expi(90), I)
    same(expi(180), cx(-1, 0))
    const p = mul(fromPolar(2, 30), fromPolar(3, 60))
    same(p, cx(0, 6))
    close(abs(p), 6)
    close(argDeg(p), 90)
    same(powersOf(cx(1, 0), expi(45), 8)[4], cx(-1, 0))
    same(powersOf(cx(1, 0), expi(45), 8)[8], cx(1, 0))
  })

  it('the conjugate, z z̄ = |z|², and division', () => {
    same(conj(cx(3, 4)), cx(3, -4))
    same(mul(cx(3, 4), conj(cx(3, 4))), cx(25, 0))
    close(abs2(cx(3, 4)), 25)
    same(div(cx(5, 5), cx(1, 2)), cx(3, -1))
    same(div(cx(1, 0), I), cx(0, -1))
    expect(() => div(cx(1, 0), cx(0, 0))).toThrow()
  })
})

describe('phase and interference', () => {
  it('a global phase changes no probability, a relative phase changes |α + β|²/2', () => {
    const s = relativePhaseState(0)
    const g = withGlobalPhase(s, 90)
    close(outcomeProbs(g)[0], 0.5)
    close(plusProb(g), 1)
    for (const [phi, p] of [[0, 1], [90, 0.5], [180, 0]]) {
      const st = relativePhaseState(phi)
      close(outcomeProbs(st)[0], 0.5)
      close(outcomeProbs(st)[1], 0.5)
      close(plusProb(st), p)
    }
    close(outcomeProbs(withGlobalPhase([cx(0.6, 0), cx(0, 0.8)], 40))[0], 0.36)
  })

  it('two equal arrows: |z1 + z2|² = 2r²(1 + cos Δ)', () => {
    close(interference(cx(1, 0), cx(1, 0)), 4)
    close(interference(cx(1, 0), I), 2)
    close(interference(cx(1, 0), expi(120)), 1)
    close(interference(cx(1, 0), cx(-1, 0)), 0)
    close(interference(cx(0.6, 0), fromPolar(0.6, 180)), 0)
    close(equalInterference(1, 60), 3)
    close(interference(cx(1, 0), expi(60)), 3)
    close(crossTerm(cx(1, 0), I), 0)
    close(abs2(add(scale2(0.5), scale2(0.5))), 1)
  })
})

const scale2 = (x) => cx(x, 0)

describe('formatting', () => {
  it('uses a true minus and never prints −0', () => {
    expect(fmt(-0.0001)).toBe('0.000')
    expect(fmt(-2)).toBe('−2.000')
    expect(fmtC(cx(-1, -1e-17))).toBe('−1.000 + 0.000i')
    expect(fmtC(cx(3, -4))).toBe('3.000 − 4.000i')
    expect(fmtDeg(-180)).toBe('180.0°')
  })
})
