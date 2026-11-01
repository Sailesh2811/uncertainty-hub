import { describe, it, expect } from 'vitest'
import {
  fockDist, coherentDist, thermalDist, squeezedVacuumDist, stats, g2Of, g2Fock, G2_COHERENT, G2_THERMAL,
  g2SqueezedVacuum, varianceThermal, varianceSqueezed, squeezedMean, squeezedVarX, squeezedVarP, squeezedVarAt,
  dbBelowVacuum, squeezingDb, rFromDb, afterLoss, survivingDb, antiSqueezingDb, maxSurvivingDb, thinned,
  coherentMean, describe as describeState, relativeNoise, thermalOccupation, VACUUM_VAR,
} from './lightStates.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('photon-number distributions', () => {
  it('every distribution sums to 1', () => {
    for (const d of [fockDist(3, 20), coherentDist(2, 80), thermalDist(4, 400), squeezedVacuumDist(1, 400)]) {
      close(stats(d).total, 1, 6)
    }
  })

  it('the numerical moments agree with the closed forms', () => {
    for (const nbar of [0.5, 1, 4]) {
      const s = stats(thermalDist(nbar, 600))
      close(s.mean, nbar, 6)
      close(s.variance, varianceThermal(nbar), 5)
      close(g2Of(thermalDist(nbar, 600)), G2_THERMAL, 5)
    }
    for (const a of [1, 2, 3]) {
      const s = stats(coherentDist(a, 120))
      close(s.mean, a * a, 6)
      close(s.variance, a * a, 6)
      close(g2Of(coherentDist(a, 120)), G2_COHERENT, 6)
    }
    for (const n of [1, 2, 4, 10]) close(g2Of(fockDist(n, 20)), g2Fock(n), 12)
    for (const r of [0.3, 0.6907755, 1]) {
      const d = squeezedVacuumDist(r, 600)
      const s = stats(d)
      close(s.mean, squeezedMean(r), 6)
      close(s.variance, varianceSqueezed(r), 5)
      close(g2Of(d), g2SqueezedVacuum(r), 5)
    }
  })

  it('a squeezed vacuum holds only even photon numbers', () => {
    const d = squeezedVacuumDist(1, 20)
    for (let k = 1; k < d.length; k += 2) expect(d[k]).toBe(0)
    close(d[0], 1 / Math.cosh(1), 12)
    close(d[2], (Math.tanh(1) ** 2 * 0.5) / Math.cosh(1), 12)
  })

  it('g2(0) is 2, 1 and 1 − 1/n for thermal, coherent and Fock light', () => {
    expect(G2_THERMAL).toBe(2)
    expect(G2_COHERENT).toBe(1)
    expect(g2Fock(1)).toBe(0)
    expect(g2Fock(2)).toBe(0.5)
    expect(g2Fock(0)).toBeNull()
  })

  it('coherent shot noise falls as one over root n̄', () => {
    close(relativeNoise(100, 100), 0.1)
    close(relativeNoise(1e6, 1e6), 0.001)
  })
})

describe('quadratures and squeezing', () => {
  it('a coherent state sits at √2 |α| from the origin with vacuum noise', () => {
    close(coherentMean(2, 0).x, 2 * Math.SQRT2)
    close(coherentMean(2, Math.PI / 2).p, 2 * Math.SQRT2)
    const s = describeState('coherent', 2)
    expect(s.varX).toBe(VACUUM_VAR)
    expect(s.varP).toBe(VACUUM_VAR)
  })

  it('squeezing keeps the product of the variances at the vacuum value ¼', () => {
    for (const r of [0, 0.5, 1, 2]) close(squeezedVarX(r) * squeezedVarP(r), 0.25, 12)
    close(squeezedVarAt(0.7, 0, 0), squeezedVarX(0.7), 12)
    close(squeezedVarAt(0.7, 0, Math.PI / 2), squeezedVarP(0.7), 12)
  })

  it('dB and r convert both ways: 6 dB is r = 0.691, 1 is 8.69 dB', () => {
    close(rFromDb(6), 0.6908, 4)
    close(squeezingDb(rFromDb(6)), 6, 12)
    close(squeezingDb(1), 8.686, 3)
    close(dbBelowVacuum(squeezedVarX(rFromDb(6))), 6, 12)
  })

  it('loss replaces the lost light with vacuum', () => {
    close(afterLoss(squeezedVarX(1), 1), squeezedVarX(1), 12)
    close(afterLoss(squeezedVarX(1), 0), 0.5, 12)
    close(survivingDb(rFromDb(6), 0.9), 4.867, 3)
    close(survivingDb(rFromDb(6), 0.6), 2.591, 3)
    close(antiSqueezingDb(rFromDb(6), 0.6), 4.454, 3)
    close(maxSurvivingDb(0.6), 3.979, 3)
    close(maxSurvivingDb(0.9), 10, 9)
    // No input beats the ceiling.
    for (const db of [3, 6, 10, 15, 30]) expect(survivingDb(rFromDb(db), 0.6)).toBeLessThan(maxSurvivingDb(0.6))
  })

  it('loss thins photon numbers but leaves g2(0) unchanged', () => {
    const th = thinned(thermalDist(4, 300), 0.5)
    close(stats(th).mean, 2, 6)
    close(g2Of(th), 2, 5)
    const f = thinned(fockDist(1, 4), 0.5)
    close(f[0], 0.5)
    close(f[1], 0.5)
    expect(g2Of(f)).toBe(0)
    close(g2Of(thinned(coherentDist(2, 80), 0.3)), 1, 6)
    close(g2Of(thinned(squeezedVacuumDist(0.69, 300), 0.5)), g2SqueezedVacuum(0.69), 5)
  })
})

describe('thermal light', () => {
  it('microwaves at room temperature are full of photons, light is not', () => {
    expect(thermalOccupation(5e9, 300)).toBeCloseTo(1249.7, 1)
    expect(thermalOccupation(5e14, 300)).toBeLessThan(1e-30)
  })
})
