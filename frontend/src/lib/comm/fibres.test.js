import { describe, it, expect } from 'vitest'
import {
  C, criticalAngle, numericalAperture, acceptanceAngle, indexContrast, rayAtLaunch,
  slabModes, slabField, vNumber, cutoffWavelength, modeCount, modeFieldDiameter, V_CUTOFF, FIBRES,
  attenuation, rayleigh, infrared, lossMinimum, transmitted,
  modalSpread, gradedSpread, bitRateLimit, dispersionD, DISPERSION, chromaticSpread, beta2,
  dispersionLength, gaussianBroadening, propagatePulse, pmdSpread, randomWalkMean, pmdWalk, pmdAverage,
  tdm, BANDS, gridChannels, thz, nmOf, wdmCapacity, GRID_ANCHOR, WDM_COMPONENTS,
} from './fibres.js'

const fix = (v, d) => v.toFixed(d)

describe('rays', () => {
  it('Snell at the boundary: NA, acceptance and critical angle agree with each other', () => {
    expect(fix(numericalAperture(1.48, 1.46), 4)).toBe('0.2425')
    expect(fix(acceptanceAngle(1.48, 1.46), 1)).toBe('14.0')
    expect(fix(criticalAngle(1.48, 1.46), 1)).toBe('80.6')
    expect(fix(indexContrast(1.48, 1.46), 4)).toBe('0.0134')
    // A ray launched exactly at the acceptance angle meets the wall exactly at the critical angle.
    const r = rayAtLaunch(1.48, 1.46, acceptanceAngle(1.48, 1.46))
    expect(r.atWall).toBeCloseTo(criticalAngle(1.48, 1.46), 8)
    expect(rayAtLaunch(1.48, 1.46, 10).guided).toBe(true)
    expect(rayAtLaunch(1.48, 1.46, 20).guided).toBe(false)
    expect(fix(rayAtLaunch(1.48, 1.46, 10).atWall, 1)).toBe('83.3')
    expect(fix(rayAtLaunch(1.48, 1.46, 20).atWall, 1)).toBe('76.6')
  })
})

describe('the slab waveguide', () => {
  it('counts ⌊Vs/π⌋ + 1 modes at every thickness, and each mode satisfies its boundary condition', () => {
    for (let d = 0.5; d <= 20; d += 0.5) {
      const s = slabModes(d, 1.48, 1.46, 1.55)
      expect(s.count, `d = ${d}`).toBe(Math.floor(s.Vs / Math.PI) + 1)
      for (const m of s.modes) {
        expect(m.neff).toBeGreaterThan(1.46)
        expect(m.neff).toBeLessThan(1.48)
        expect(m.u * m.u + m.w * m.w).toBeCloseTo(s.Vh * s.Vh, 8)
        const lhs = m.even ? m.u * Math.tan(m.u) : -m.u / Math.tan(m.u)
        expect(lhs).toBeCloseTo(m.w, 6)
      }
      // Effective indices fall with mode number.
      for (let i = 1; i < s.modes.length; i += 1) expect(s.modes[i].neff).toBeLessThan(s.modes[i - 1].neff)
    }
  })

  it('the quoted slabs: 1, 2 and 4 modes at 1, 4 and 10 µm; Vs 3.93 at 4 µm', () => {
    expect(slabModes(1, 1.48, 1.46, 1.55).count).toBe(1)
    expect(slabModes(4, 1.48, 1.46, 1.55).count).toBe(2)
    expect(slabModes(10, 1.48, 1.46, 1.55).count).toBe(4)
    const s4 = slabModes(4, 1.48, 1.46, 1.55)
    expect(fix(s4.Vs, 2)).toBe('3.93')
    expect(s4.modes.map((m) => fix(m.neff, 4))).toEqual(['1.4746', '1.4618'])
  })

  it('the field is continuous at the core boundary and decays outside', () => {
    const d = 4
    for (const m of slabModes(d, 1.48, 1.46, 1.55).modes) {
      expect(slabField(m, d / 2 - 1e-9, d)).toBeCloseTo(slabField(m, d / 2 + 1e-9, d), 6)
      expect(Math.abs(slabField(m, 3 * d, d))).toBeLessThan(Math.abs(slabField(m, d, d)))
    }
  })
})

describe('the step-index fibre', () => {
  it('the illustrative single-mode fibre: V 1.99 and 2.36, cut-off 1285 nm, mode field 10.4 µm', () => {
    const { a, NA } = FIBRES.smf
    expect(fix(vNumber(a, 1.55, NA), 2)).toBe('1.99')
    expect(fix(vNumber(a, 1.31, NA), 2)).toBe('2.36')
    expect(fix(vNumber(a, 0.85, NA), 2)).toBe('3.64')
    expect(Math.round(cutoffWavelength(a, NA) * 1000)).toBe(1285)
    expect(vNumber(a, cutoffWavelength(a, NA), NA)).toBeCloseTo(V_CUTOFF, 10)
    expect(fix(modeFieldDiameter(a, vNumber(a, 1.55, NA)), 1)).toBe('10.4')
  })

  it('multimode counts: 683 modes in a 50 µm core and about 2,018 in a 62.5 µm core at 850 nm', () => {
    expect(fix(vNumber(25, 0.85, 0.2), 2)).toBe('36.96')
    expect(Math.round(modeCount(vNumber(25, 0.85, 0.2)))).toBe(683)
    expect(Math.round(modeCount(vNumber(31.25, 0.85, 0.275)))).toBe(2018)
    expect(modeCount(2)).toBe(1)
  })
})

describe('attenuation', () => {
  it('the model: 1.63, 0.29, 0.168 dB/km; water peak 0.73 against 0.23; minimum near 1546 nm', () => {
    expect(fix(attenuation(0.85), 2)).toBe('1.63')
    expect(fix(attenuation(1.31), 2)).toBe('0.29')
    expect(fix(attenuation(1.55), 3)).toBe('0.168')
    expect(fix(attenuation(1.383), 2)).toBe('0.73')
    expect(fix(attenuation(1.383, { water: false }), 2)).toBe('0.23')
    const min = lossMinimum()
    expect(Math.round(min.lambda * 1000)).toBe(1546)
    // Rayleigh falls as λ⁻⁴: half at 1550 against 1310, sixteen times at 775 against 1550.
    expect(fix(rayleigh(1.31) / rayleigh(1.55), 2)).toBe('1.96')
    expect(rayleigh(0.775) / rayleigh(1.55)).toBeCloseTo(16, 10)
    expect(fix(rayleigh(1.55), 3)).toBe('0.147')
    expect(infrared(1.7)).toBeGreaterThan(infrared(1.55) * 10)
  })

  it('100 km at 0.168 dB/km leaves 2.1%; 200 km leaves 4.4 × 10⁻⁴', () => {
    expect(fix(transmitted(attenuation(1.55), 100), 3)).toBe('0.021')
    expect(fix(transmitted(0.168, 200) * 1e4, 1)).toBe('4.4')
  })
})

describe('dispersion', () => {
  it('modal: 66.3 ns per km, about 7.5 Mb/s; graded 0.111 ns, about 600 times less', () => {
    expect(fix(modalSpread(1.48, 1.46, 1) * 1e9, 1)).toBe('66.3')
    expect(fix(bitRateLimit(modalSpread(1.48, 1.46, 1)) / 1e6, 1)).toBe('7.5')
    expect(fix(gradedSpread(1.48, 1.46, 1) * 1e9, 3)).toBe('0.111')
    expect(fix(bitRateLimit(gradedSpread(1.48, 1.46, 1)) / 1e9, 1)).toBe('4.5')
    expect(Math.round(modalSpread(1.48, 1.46, 1) / gradedSpread(1.48, 1.46, 1) / 100) * 100).toBe(600)
    expect(fix(bitRateLimit(modalSpread(1.48, 1.46, 2)) / 1e6, 1)).toBe('3.8')
  })

  it('chromatic: D 17.46 at 1550, zero at 1310 and in dispersion-shifted fibre at 1550; 175 ps and 2.9 Gb/s', () => {
    expect(fix(dispersionD(1550), 2)).toBe('17.46')
    expect(dispersionD(1310)).toBeCloseTo(0, 12)
    expect(dispersionD(1550, DISPERSION.dsf)).toBeCloseTo(0, 12)
    expect(dispersionD(1625)).toBeGreaterThan(dispersionD(1550))
    const sp = chromaticSpread(dispersionD(1550), 100, 0.1)
    expect(fix(sp * 1e12, 1)).toBe('174.6')
    expect(fix(bitRateLimit(sp) / 1e9, 2)).toBe('2.86')
    expect(fix(chromaticSpread(dispersionD(1550), 100, 0.01) * 1e12, 1)).toBe('17.5')
    // The signal's own spectrum at 10 Gb/s near 1550 nm: λ²B/c ≈ 0.08 nm; 80 km of it spreads 112 ps.
    const dl = ((1550e-9) ** 2 * 10e9) / C * 1e9
    expect(fix(dl, 2)).toBe('0.08')
    expect(Math.round(chromaticSpread(dispersionD(1550), 80, 0.08) * 1e12)).toBe(112)
  })

  it('a Gaussian pulse: β2 −22.27 ps²/km, L_D 28.1 km, and the numerical width matches √(1 + (L/L_D)²)', () => {
    const b2 = beta2(dispersionD(1550), 1550)
    expect(fix(b2, 2)).toBe('-22.27')
    const LD = dispersionLength(25, b2)
    expect(fix(LD, 1)).toBe('28.1')
    for (const L of [25, 50, 100]) {
      const run = propagatePulse(25, b2, L)
      expect(run.ratio).toBeCloseTo(gaussianBroadening(L, LD), 3)
      // Energy is conserved.
      const sum = (I) => I.reduce((s, x) => s + x, 0)
      expect(sum(run.output) / sum(run.input)).toBeCloseTo(1, 6)
    }
    expect([25, 50, 100].map((L) => fix(gaussianBroadening(L, LD), 2))).toEqual(['1.34', '2.04', '3.70'])
    const fig = propagatePulse(25, b2, 50, { N: 256, span: 1600 })
    expect(fix(Math.max(...fig.output), 2)).toBe('0.49')
  })

  it('PMD: 1 ps over 100 km, 10 ps over 10,000 km; the walk averages δ√(8N/(3π))', () => {
    expect(pmdSpread(0.1, 100)).toBeCloseTo(1, 12)
    expect(pmdSpread(0.1, 10000)).toBeCloseTo(10, 12)
    expect(fix(randomWalkMean(100), 1)).toBe('9.2')
    expect(Math.abs(pmdAverage(100, 1) / randomWalkMean(100) - 1)).toBeLessThan(0.05)
    expect(Math.abs(pmdAverage(400, 1) / randomWalkMean(400) - 1)).toBeLessThan(0.05)
    expect([1, 2, 3].map((s) => fix(pmdWalk(100, 1, s).at(-1), 1))).toEqual(['12.1', '10.5', '8.7'])
  })
})

describe('multiplexing', () => {
  it('TDM: four 2.5 Gb/s give 10 Gb/s, a 100 ps slot and a 400 ps frame; sixteen give 40 Gb/s and 25 ps', () => {
    const t = tdm(4, 2.5e9)
    expect(t.aggregate).toBe(10e9)
    expect(t.bitSlot * 1e12).toBeCloseTo(100, 9)
    expect(t.frame * 1e12).toBeCloseTo(400, 9)
    expect(tdm(16, 2.5e9).bitSlot * 1e12).toBeCloseTo(25, 9)
  })

  it('the ITU grid: C band 4.38 THz with 44, 87 and 351 channels; L band 71 and 142; anchor 1552.5 nm', () => {
    expect(fix(thz(1530) - thz(1565), 2)).toBe('4.38')
    expect(fix(thz(1565) - thz(1625), 2)).toBe('7.07')
    expect([fix(thz(1565), 2), fix(thz(1530), 2)]).toEqual(['191.56', '195.94'])
    expect([100, 50, 12.5].map((s) => gridChannels(BANDS.C, s).length)).toEqual([44, 87, 351])
    expect([100, 50].map((s) => gridChannels(BANDS.L, s).length)).toEqual([71, 142])
    expect(fix(nmOf(GRID_ANCHOR), 1)).toBe('1552.5')
    for (const f of gridChannels(BANDS.C, 50)) expect(Math.round((f - GRID_ANCHOR) / 0.05) * 0.05 + GRID_ANCHOR).toBeCloseTo(f, 9)
  })

  it('capacity: 87 × 200 Gb/s = 17.4 Tb/s; 44 × 10 Gb/s = 440 Gb/s', () => {
    expect(wdmCapacity(87, 100, true)).toBe(17400)
    expect(wdmCapacity(44, 10)).toBe(440)
    expect(WDM_COMPONENTS.map((c) => c.name)).toContain('Erbium-doped fibre amplifier (EDFA)')
  })
})
