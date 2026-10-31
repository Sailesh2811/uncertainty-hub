import { describe, it, expect } from 'vitest'
import {
  PHI0, KJ_GHZ_PER_MV, BCS_RATIO, MATERIALS, solvedRatio, gapRatio, gap0Ev, gapEv, pairBreakingGhz, qpFactor,
  dosRatio, nisCurrent, sisOnsetMv, londonDepth, lambdaAt, fieldInside, kappa, glType, KAPPA_SPLIT, orderParameter, hc2,
  vortexDensity, vortexSpacing, vortexLattice, fieldPerQuantum, josephsonGhz, shapiroSpacingUv, josephsonInductance,
  ejGhz, icAmbegaokar, icRnMv, rcsjVoltage, overdampedV, ivCurve, switchCurrent, retrapCurrent, stepRange,
  squidIc, tunableEj, tunableF01, kineticInductance,
} from './superconductivity.js'
import { ejFromIc, f01 } from '../../components/chapters/figures/transmonMath.js'
import { AL_GAP_UEV } from '../../components/chapters/figures/scMath.js'

const fix = (v, d) => v.toFixed(d)

describe('constants', () => {
  it('the flux quantum and the Josephson constant', () => {
    expect(fix(PHI0 * 1e15, 3)).toBe('2.068')
    expect(fix(KJ_GHZ_PER_MV, 1)).toBe('483.6')
  })
})

describe('BCS', () => {
  it('the solved gap equation gives Δ(0) = 1.764 kTc, the weak-coupling ratio π e^(−γ)', () => {
    expect(fix(BCS_RATIO, 3)).toBe('1.764')
    expect(Math.abs(solvedRatio() - BCS_RATIO)).toBeLessThan(1e-3)
  })

  it('Δ(T)/Δ(0) is flat at low T, falls near Tc, and is zero at Tc', () => {
    expect(fix(gapRatio(0), 3)).toBe('1.000')
    expect(fix(gapRatio(0.2), 3)).toBe('1.000')
    expect(fix(gapRatio(0.5), 3)).toBe('0.957')
    expect(fix(gapRatio(0.9), 3)).toBe('0.526')
    expect(gapRatio(1)).toBe(0)
    // Near Tc the BCS gap goes as 1.74 √(1 − t).
    expect(gapRatio(0.99) / Math.sqrt(0.01)).toBeGreaterThan(1.7)
    expect(gapRatio(0.99) / Math.sqrt(0.01)).toBeLessThan(1.8)
    for (let t = 0.05; t < 1; t += 0.05) expect(gapRatio(t)).toBeLessThanOrEqual(gapRatio(t - 0.05) + 1e-9)
  })

  it('material gaps and pair-breaking frequencies', () => {
    const al = gap0Ev(MATERIALS.Al.Tc)
    expect(fix(al * 1e6, 1)).toBe('179.4')
    // Agrees with the 180 µeV Superconducting Chip uses, to a third of a percent.
    expect(Math.abs(al * 1e6 - AL_GAP_UEV) / AL_GAP_UEV).toBeLessThan(0.004)
    expect(fix(pairBreakingGhz(al), 1)).toBe('86.7')
    expect(fix(gap0Ev(MATERIALS.Nb.Tc) * 1e6, 1)).toBe('1406.0')
    expect(fix(pairBreakingGhz(gap0Ev(MATERIALS.Nb.Tc)), 1)).toBe('679.9')
    expect(fix(gap0Ev(MATERIALS.NbTiN.Tc) * 1e6, 1)).toBe('2128.0')
    expect(fix(pairBreakingGhz(gap0Ev(MATERIALS.NbTiN.Tc)), 1)).toBe('1029.1')
    expect(fix(gapEv(MATERIALS.Al.Tc, 0.5 * MATERIALS.Al.Tc) * 1e6, 1)).toBe('171.6')
    expect(fix(al / (8.617333262e-5 * 0.02), 1)).toBe('104.1')
    expect(fix(qpFactor(al, 0.02) * 1e46, 1)).toBe('6.4')
  })
})

describe('density of states and tunnelling', () => {
  it('pile-up at the gap edge and the NIS current', () => {
    expect(dosRatio(0.5)).toBe(0)
    expect(fix(dosRatio(1.1), 3)).toBe('2.400')
    expect(fix(dosRatio(2), 3)).toBe('1.155')
    expect(nisCurrent(0.9)).toBe(0)
    expect(fix(nisCurrent(2), 3)).toBe('1.732')
    expect(Math.round((nisCurrent(2) / 2) * 100)).toBe(87)
    expect(fix(sisOnsetMv(gap0Ev(MATERIALS.Al.Tc)), 3)).toBe('0.359')
    expect(fix(sisOnsetMv(gap0Ev(MATERIALS.Nb.Tc)), 3)).toBe('2.812')
  })
})

describe('London and Ginzburg-Landau', () => {
  it('penetration depths and field profiles', () => {
    expect(fix(londonDepth(1e29) * 1e9, 1)).toBe('16.8')
    expect(fix(londonDepth(2.5e28) * 1e9, 1)).toBe('33.6')
    expect(fix(fieldInside(50, londonDepth(1e29) * 1e9), 3)).toBe('0.051')
    expect(fix(lambdaAt(1, 0.5), 3)).toBe('1.033')
    expect(fix(lambdaAt(1, 0.9), 3)).toBe('1.705')
    expect(fix(lambdaAt(MATERIALS.Nb.lambda, 0.9), 1)).toBe('66.5')
    expect(fix(fieldInside(50, MATERIALS.Nb.lambda), 3)).toBe('0.277')
    expect(fix(fieldInside(50, lambdaAt(MATERIALS.Nb.lambda, 0.9)), 3)).toBe('0.472')
    expect(fix(fieldInside(50, MATERIALS.Al.lambda), 3)).toBe('0.044')
    expect(fix(fieldInside(50, MATERIALS.NbTiN.lambda), 3)).toBe('0.819')
  })

  it('κ sorts type I from type II, and NbTiN has a high Bc2', () => {
    expect(fix(KAPPA_SPLIT, 3)).toBe('0.707')
    const k = Object.fromEntries(Object.entries(MATERIALS).map(([key, m]) => [key, kappa(m)]))
    expect([fix(k.Al, 3), fix(k.Pb, 3), fix(k.Nb, 3), fix(k.NbTiN, 1)]).toEqual(['0.010', '0.446', '1.026', '62.5'])
    expect([glType(k.Al), glType(k.Pb), glType(k.Nb), glType(k.NbTiN)]).toEqual(['Type I', 'Type I', 'Type II', 'Type II'])
    expect(orderParameter(0, 10)).toBe(0)
    expect(orderParameter(1e4, 10)).toBeCloseTo(1, 9)
    expect(fix(hc2(4e-9), 1)).toBe('20.6')
  })
})

describe('flux and vortices', () => {
  it('densities, spacings, counts', () => {
    expect(fix(vortexDensity(1e-3) * 1e-12, 3)).toBe('0.484')
    expect(fix(vortexSpacing(1e-3) * 1e6, 2)).toBe('1.55')
    expect(fix(vortexDensity(50e-6) * 1e-12, 4)).toBe('0.0242')
    expect(fix(vortexDensity(50e-6) * 1e-10, 2)).toBe('2.42')
    expect(Math.round(vortexDensity(50e-6) * 1e-6 / 10) * 10).toBe(24180)
    expect(fix(vortexSpacing(50e-6) * 1e6, 2)).toBe('6.91')
    expect(fix(vortexSpacing(10e-3) * 1e6, 2)).toBe('0.49')
    expect(vortexLattice(1e-3, 10e-6)).toHaveLength(42)
    expect(Math.round(vortexDensity(1e-3) * 1e-10)).toBe(48)
    expect(vortexLattice(50e-6, 10e-6)).toHaveLength(2)
    expect(vortexLattice(10e-3, 10e-6)).toHaveLength(480)
    expect(fix(fieldPerQuantum(1e-10) * 1e6, 1)).toBe('20.7')
    expect(fix(fieldPerQuantum(1e-6) * 1e9, 2)).toBe('2.07')
  })
})

describe('Josephson', () => {
  it('frequencies, steps, inductance and energy agree with transmonMath and scMath', () => {
    expect(fix(josephsonGhz(10), 3)).toBe('4.836')
    expect(fix(josephsonGhz(20), 2)).toBe('9.67')
    expect(fix(shapiroSpacingUv(10), 2)).toBe('20.68')
    expect(Math.round(1 / (shapiroSpacingUv(10) * 1e-6) / 10) * 10).toBe(48360)
    expect(fix(josephsonInductance(30e-9) * 1e9, 2)).toBe('10.97')
    expect(fix(ejGhz(30e-9), 2)).toBe('14.90')
    expect(fix(ejFromIc(30), 2)).toBe('14.90')
    expect(fix(icRnMv(AL_GAP_UEV * 1e-6), 3)).toBe('0.283')
    expect(fix(icAmbegaokar(10), 1)).toBe('28.3')
  })

  it('the overdamped RCSJ integration agrees with √(i² − 1)', () => {
    expect(fix(overdampedV(1.5), 3)).toBe('1.118')
    expect(fix(overdampedV(2), 3)).toBe('1.732')
    expect(overdampedV(0.8)).toBe(0)
    for (const i of [1.5, 2, 2.5]) expect(Math.abs(rcsjVoltage({ i, average: 200 }).v - overdampedV(i))).toBeLessThan(0.005)
    expect(Math.abs(rcsjVoltage({ i: 0.6 }).v)).toBeLessThan(1e-6)
  })

  it('Shapiro steps lock the voltage to whole multiples of Ω', () => {
    const one = ivCurve({ iac: 1 })
    expect(stepRange(one.up, 0)).toEqual([0, 0.75])
    expect(stepRange(one.up, 1)).toEqual([1, 1.65])
    expect(stepRange(one.up, 2)).toEqual([2.2, 2.35])
    const at = (c, i) => c.up[Math.round(i / 0.05)][1]
    expect([fix(at(one, 1.2), 3), fix(at(one, 1.6), 3), fix(at(one, 1.8), 3)]).toEqual(['1.000', '1.000', '1.417'])
    const half = ivCurve({ iac: 0.5 })
    expect(stepRange(half.up, 0)).toEqual([0, 0.9])
    expect(stepRange(half.up, 1)).toEqual([1.25, 1.55])
  })

  it('an underdamped junction is hysteretic', () => {
    const u = ivCurve({ beta: 4 })
    expect(switchCurrent(u.up)).toBe(1.05)
    expect(retrapCurrent(u.down)).toBe(0.6)
    const k = Math.round(0.8 / 0.05)
    expect([fix(Math.abs(u.up[k][1]), 3), fix(u.down[k][1], 3)]).toEqual(['0.000', '0.737'])
    expect(switchCurrent(ivCurve({}).up)).toBe(1.05)
  })
})

describe('devices', () => {
  it('the SQUID and the tunable transmon', () => {
    expect(squidIc(0)).toBe(1)
    expect(fix(squidIc(0.25), 3)).toBe('0.707')
    expect(squidIc(0.5)).toBeCloseTo(0, 12)
    expect(fix(squidIc(0.5, 0.2), 3)).toBe('0.200')
    expect(fix(squidIc(0.5, 0.5), 3)).toBe('0.500')
    expect(fix(squidIc(1.3), 6)).toBe(fix(squidIc(0.3), 6))
    expect(fix(tunableF01(20, 0.25, 0), 3)).toBe('6.075')
    expect(tunableF01(20, 0.25, 0)).toBe(f01(20, 0.25))
    expect(fix(tunableEj(20, 0.25), 2)).toBe('14.14')
    expect(fix(tunableF01(20, 0.25, 0.25), 3)).toBe('5.068')
    expect(tunableF01(20, 0.25, 0.5)).toBeNull()
    expect(fix(tunableEj(20, 0.5, 0.2) / 0.25, 1)).toBe('16.0')
    expect(fix(tunableF01(20, 0.25, 0.5, 0.2), 3)).toBe('2.578')
    expect(fix(tunableEj(20, 0.5, 0.5) / 0.25, 1)).toBe('40.0')
    expect(fix(tunableF01(20, 0.25, 0.5, 0.5), 3)).toBe('4.222')
  })

  it('kinetic inductance of an NbTiN film', () => {
    expect(fix(gap0Ev(14) * 1e3, 3)).toBe('2.128')
    expect(fix(kineticInductance(100, gap0Ev(14)) * 1e12, 2)).toBe('9.85')
  })

  it('the Tc ratio of niobium to aluminium', () => {
    expect(fix(MATERIALS.Nb.Tc / MATERIALS.Al.Tc, 1)).toBe('7.8')
  })
})
