import { describe, it, expect } from 'vitest'
import {
  BAD,
  GOOD,
  JOBS,
  STANDARDS,
  TARGET,
  closest,
  coords,
  det,
  dist,
  latticePoint,
  latticePoints,
  norm,
  roundOff,
  sieveBits,
} from './qpathLattice'

const near = (x, v, tol = 1e-9) => Math.abs(x - v) <= tol

describe('the Q-Path lattice', () => {
  it('GOOD and BAD are two bases of the same lattice', () => {
    expect(det(GOOD)).toBe(10)
    expect(det(BAD)).toBe(10)
    expect(latticePoint(GOOD, 2, 2)).toEqual([4, 8])
    expect(latticePoint(BAD, -2, 2)).toEqual([4, 8])
    // every BAD point has whole GOOD coordinates and the other way round
    for (const { point } of latticePoints(BAD, 3)) {
      const [m, n] = coords(GOOD, point)
      expect(near(m, Math.round(m))).toBe(true)
      expect(near(n, Math.round(n))).toBe(true)
    }
    for (const { point } of latticePoints(GOOD, 3)) {
      const [m, n] = coords(BAD, point)
      expect(near(m, Math.round(m))).toBe(true)
      expect(near(n, Math.round(n))).toBe(true)
    }
  })

  it('the good arrows are short and the bad ones long', () => {
    expect(near(norm(GOOD[0]), Math.sqrt(10))).toBe(true)
    expect(near(norm(GOOD[1]), Math.sqrt(10))).toBe(true)
    expect(near(norm(BAD[0]), Math.sqrt(50))).toBe(true)
    expect(near(norm(BAD[1]), Math.sqrt(130))).toBe(true)
  })

  it('coords inverts latticePoint', () => {
    for (const B of [GOOD, BAD]) {
      for (let m = -3; m <= 3; m++) {
        for (let n = -3; n <= 3; n++) {
          const [cm, cn] = coords(B, latticePoint(B, m, n))
          expect(near(cm, m)).toBe(true)
          expect(near(cn, n)).toBe(true)
        }
      }
    }
  })

  it('the closest lattice point to the target is [4, 8] at distance 1', () => {
    const c = closest(GOOD, TARGET)
    expect(c.point).toEqual([4, 8])
    expect(near(c.dist, 1)).toBe(true)
    expect(closest(BAD, TARGET).point).toEqual([4, 8])
    expect(near(dist(TARGET, [4, 8]), 1)).toBe(true)
  })

  it('round-off finds it with the good basis and misses with the bad one', () => {
    const good = roundOff(GOOD, TARGET)
    expect(good.point).toEqual([4, 8])
    expect(good.m).toBe(2)
    expect(good.n).toBe(2)
    expect(near(good.raw[0], 1.9)).toBe(true)
    expect(near(good.raw[1], 1.7)).toBe(true)
    const bad = roundOff(BAD, TARGET)
    expect(bad.point).toEqual([9, 13])
    expect(near(dist(bad.point, TARGET), 7.81, 0.005)).toBe(true)
    expect(near(bad.raw[0], -1.3)).toBe(true)
    expect(near(bad.raw[1], 1.5)).toBe(true)
  })

  it('the sieve exponents at dimension 500', () => {
    const b = sieveBits(500)
    expect(near(b.classical, 146)).toBe(true)
    expect(near(b.quantum, 132.5)).toBe(true)
    expect(b.quantum).toBeLessThan(b.classical)
  })

  it('the three standards each have a distinct job and every job a standard', () => {
    expect(STANDARDS.map((s) => s.fips)).toEqual(['FIPS 203', 'FIPS 204', 'FIPS 205'])
    const jobs = STANDARDS.map((s) => s.job)
    expect(new Set(jobs).size).toBe(3)
    for (const j of JOBS) expect(jobs).toContain(j.key)
  })
})
