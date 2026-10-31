import { describe, it, expect } from 'vitest'
import {
  mValues, multiplicity, jLength, jSquared, raiseCoefficient, lowerCoefficient, coneAngleDeg, transverseSpread,
  jz, jx, jyReal, jPlus, jSquaredMatrix, commutator, commutatorResidual, matMul, matScale, maxDiff, identity,
  PAULI, deg, direction, probUpAlong, probUpAtAngle, sternGerlachChain, expectationS, larmorFrequency, precess,
  sxOfTime, pairSSquared, pairAnalysis, PAIR_STATES, COUPLED, singletCorrelation, singletOpposite, SPIN_ONE_SX,
  ylmSquared, ylmNorm, twoOrders, fracLabel, isAllowedJ, sameAxis,
} from './angularMomentum.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('the algebra', () => {
  it.each([0.5, 1, 1.5, 2, 2.5])('[Jx, Jy] = iJz and J² = j(j + 1) for j = %s', (j) => {
    expect(commutatorResidual(j)).toBeLessThan(1e-12)
    expect(maxDiff(jSquaredMatrix(j), matScale(identity(multiplicity(j)), jSquared(j)))).toBeLessThan(1e-12)
    // The other two cyclic relations, with Jy = −iY:
    // [Jy, Jz] = iJx  ⇔  [Y, Jz] = −Jx, and [Jz, Jx] = iJy = Y.
    expect(maxDiff(commutator(jyReal(j), jz(j)), matScale(jx(j), -1))).toBeLessThan(1e-12)
    expect(maxDiff(commutator(jz(j), jx(j)), jyReal(j))).toBeLessThan(1e-12)
  })

  it('J² commutes with every component', () => {
    for (const j of [0.5, 1, 1.5]) {
      const J2 = jSquaredMatrix(j)
      for (const c of [jx(j), jyReal(j), jz(j)]) expect(maxDiff(commutator(J2, c), c.map((r) => r.map(() => 0)))).toBeLessThan(1e-12)
    }
  })

  it('counts and ladder coefficients', () => {
    expect(mValues(1.5)).toEqual([1.5, 0.5, -0.5, -1.5])
    expect(multiplicity(2)).toBe(5)
    expect(isAllowedJ(1.5)).toBe(true)
    expect(isAllowedJ(0.75)).toBe(false)
    close(raiseCoefficient(1, 0), Math.SQRT2)
    close(raiseCoefficient(1, -1), Math.SQRT2)
    close(raiseCoefficient(1, 1), 0)
    close(raiseCoefficient(1.5, -1.5), Math.sqrt(3))
    close(raiseCoefficient(1.5, -0.5), 2)
    close(raiseCoefficient(1.5, 0.5), Math.sqrt(3))
    close(lowerCoefficient(0.5, 0.5), 1)
    close(raiseCoefficient(2, 0), Math.sqrt(6))
    expect(jPlus(0.5)).toEqual([[0, 1], [0, 0]])
  })

  it('lengths, cone angles and the spread', () => {
    close(jLength(0.5), Math.sqrt(3) / 2)
    expect(jLength(0.5)).toBeCloseTo(0.866, 3)
    expect(jLength(2)).toBeCloseTo(2.449, 3)
    expect(coneAngleDeg(0.5)).toBeCloseTo(54.7, 1)
    expect(coneAngleDeg(1)).toBeCloseTo(45, 6)
    expect(coneAngleDeg(2)).toBeCloseTo(35.3, 1)
    close(transverseSpread(0.5, 0.5), 0.5)
    close(transverseSpread(1, 1), 1)
  })

  it('the spin-one Sx matrix', () => {
    const r = Math.SQRT1_2
    expect(maxDiff(SPIN_ONE_SX, [[0, r, 0], [r, 0, r], [0, r, 0]])).toBeLessThan(1e-12)
  })
})

describe('spin one half', () => {
  it('the Pauli matrices: S = σ/2, σ² = 1, eigenvalues ±1', () => {
    expect(maxDiff(jx(0.5), matScale(PAULI.x, 0.5))).toBeLessThan(1e-12)
    expect(maxDiff(jyReal(0.5), matScale(PAULI.yReal, 0.5))).toBeLessThan(1e-12)
    expect(maxDiff(jz(0.5), matScale(PAULI.z, 0.5))).toBeLessThan(1e-12)
    expect(maxDiff(matMul(PAULI.x, PAULI.x), identity(2))).toBeLessThan(1e-12)
    // σy² = (−i Y)² = −Y² = 1.
    expect(maxDiff(matScale(matMul(PAULI.yReal, PAULI.yReal), -1), identity(2))).toBeLessThan(1e-12)
    close(jSquared(0.5), 0.75)
  })

  it('measurement along another axis: cos²(α/2)', () => {
    close(probUpAtAngle(deg(90)), 0.5)
    close(probUpAtAngle(deg(60)), 0.75)
    close(probUpAtAngle(deg(120)), 0.25)
    close(probUpAtAngle(deg(180)), 0)
    close(probUpAlong(direction(deg(90), 0), direction(0)), 0.5)
    close(probUpAlong(direction(deg(60), 0), direction(0)), 0.75)
    const s = expectationS(deg(90), 0)
    close(s[0], 0.5)
    close(s[2], 0)
  })

  it('Stern-Gerlach chains', () => {
    close(sternGerlachChain(0, [0]), 1)
    close(sternGerlachChain(0, [deg(90)]), 0.5)
    // z, then x, then z again: a quarter comes out on the + exit.
    close(sternGerlachChain(0, [deg(90), 0]), 0.25)
    close(sternGerlachChain(0, [deg(90), deg(180)]), 0.25)
    // Without the middle analyser, nothing reaches z−.
    close(sternGerlachChain(0, [deg(180)]), 0)
    // Three steps of 60° to flip.
    close(sternGerlachChain(0, [deg(60), deg(120), deg(180)]), 0.75 ** 3)
    expect(0.75 ** 3).toBeCloseTo(0.422, 3)
  })
})

describe('precession', () => {
  it('Larmor frequencies', () => {
    expect(larmorFrequency('electron', 1) / 1e9).toBeCloseTo(28.0, 1)
    expect(larmorFrequency('proton', 1) / 1e6).toBeCloseTo(42.58, 2)
    expect(larmorFrequency('proton', 50e-6)).toBeCloseTo(2129, 0)
    expect(larmorFrequency('electron', 0.1) / 1e9).toBeCloseTo(2.80, 2)
    expect(1 / larmorFrequency('proton', 1) * 1e9).toBeCloseTo(23.5, 1)
    expect(1 / larmorFrequency('electron', 1) * 1e12).toBeCloseTo(35.7, 1)
  })

  it('the azimuth turns, the polar angle stays', () => {
    const p = precess(deg(90), 0, 2 * Math.PI, 0.25)
    close(p.theta, deg(90))
    close(p.phi, Math.PI / 2)
    close(sxOfTime(2 * Math.PI, 0), 0.5)
    close(sxOfTime(2 * Math.PI, 0.25), 0)
    close(sxOfTime(2 * Math.PI, 0.5), -0.5)
  })
})

describe('two spin halves', () => {
  it('S² has eigenvalues 2 (three times) and 0 (once)', () => {
    const S2 = pairSSquared()
    for (const k of ['t1', 't0', 'tm']) {
      const v = COUPLED[k].amps
      const Sv = S2.map((r) => r.reduce((s, x, i) => s + x * v[i], 0))
      for (let i = 0; i < 4; i += 1) close(Sv[i], 2 * v[i])
    }
    const v = COUPLED.singlet.amps
    const Sv = S2.map((r) => r.reduce((s, x, i) => s + x * v[i], 0))
    for (let i = 0; i < 4; i += 1) close(Sv[i], 0)
  })

  it('a product state is half triplet, half singlet', () => {
    const a = pairAnalysis(PAIR_STATES.updown.amps)
    close(a.pTriplet, 0.5)
    close(a.pSinglet, 0.5)
    close(a.s2, 1)
    close(a.sz, 0)
    const u = pairAnalysis(PAIR_STATES.upup.amps)
    close(u.pTriplet, 1)
    close(u.s2, 2)
    close(u.sz, 1)
    const s = pairAnalysis(PAIR_STATES.singlet.amps)
    close(s.pSinglet, 1)
    close(s.s2, 0)
    const t = pairAnalysis(PAIR_STATES.triplet0.amps)
    close(t.s2, 2)
    close(t.sz, 0)
  })

  it('both spins along one axis: the singlet is always opposite, ↑↓ only along z', () => {
    for (const b of [0, 30, 90, 150]) close(sameAxis(PAIR_STATES.singlet.amps, deg(b)).opposite, 1)
    close(sameAxis(PAIR_STATES.updown.amps, 0).opposite, 1)
    close(sameAxis(PAIR_STATES.updown.amps, deg(90)).opposite, 0.5)
    close(sameAxis(PAIR_STATES.updown.amps, deg(45)).E, -0.5)
    close(sameAxis(PAIR_STATES.upup.amps, 0).opposite, 0)
    close(sameAxis(PAIR_STATES.triplet0.amps, deg(90)).opposite, 0)
  })

  it('the singlet anticorrelates along every axis', () => {
    close(singletCorrelation(0), -1)
    close(singletCorrelation(deg(90)), 0)
    close(singletOpposite(0), 1)
    close(singletOpposite(deg(60)), 0.75)
    close(singletOpposite(deg(90)), 0.5)
  })
})

describe('orbital angular momentum', () => {
  it('every |Y|² up to l = 2 is normalised', () => {
    for (const [l, m] of [[0, 0], [1, 0], [1, 1], [2, 0], [2, 1], [2, 2]]) expect(ylmNorm(l, m)).toBeCloseTo(1, 5)
  })

  it('Y10 vanishes at the equator and Y11 at the poles', () => {
    close(ylmSquared(1, 0, Math.PI / 2), 0)
    close(ylmSquared(1, 1, 0), 0)
    close(ylmSquared(0, 0, 1), 1 / (4 * Math.PI))
    // Y20 has its nodes where 3cos²θ = 1: θ = 54.7°.
    expect((Math.acos(1 / Math.sqrt(3)) * 180) / Math.PI).toBeCloseTo(54.7, 1)
    close(ylmSquared(2, 0, Math.acos(1 / Math.sqrt(3))), 0)
  })
})

describe('rotations do not commute', () => {
  it('z-hat ends at (0, −1, 0) one way and (1, 0, 0) the other at 90°', () => {
    const r = twoOrders(deg(90))
    r.xThenY.forEach((x, i) => close(x, [0, -1, 0][i]))
    r.yThenX.forEach((x, i) => close(x, [1, 0, 0][i]))
    close(r.gap, Math.SQRT2)
  })

  it('small rotations nearly commute', () => {
    expect(twoOrders(deg(45)).gap).toBeCloseTo(0.293, 3)
    expect(twoOrders(deg(10)).gap).toBeLessThan(0.006)
    close(twoOrders(0).gap, 0)
  })
})

describe('labels', () => {
  it('prints halves', () => {
    expect([0.5, -0.5, 1.5, -1.5, 1, 0, -2].map(fracLabel)).toEqual(['½', '−½', '3/2', '−3/2', '1', '0', '−2'])
  })
})
