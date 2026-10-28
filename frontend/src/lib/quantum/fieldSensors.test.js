import { describe, it, expect } from 'vitest'
import {
  GAMMA_RAD, NV_SINGLE_CONTRAST, cwSensitivity, t2StarS, t2EchoS, ramseySensitivity, echoSensitivity,
  bestTau, ensembleSensitivity, nvSensitivity, SENSOR_RANGES,
  CS_HZ, SR_HZ, fractional, driftPerDay, ramseyFringe, fringeWidth, errorSignal, clockStability,
  CS_FOUNTAIN, SR_LATTICE, allanDeviation, allanCurve, logSlope, frequencyRecord, clockRecord,
  kEff, interferometerPhase, phasePerAccel, deltaGPerShot, deltaGAfter, heightForDeltaG, GRAVIMETER,
  sci, fmtSens,
} from './fieldSensors.js'

describe('NV magnetometry', () => {
  it('uses γ = 2π × 28.02 GHz/T', () => {
    expect(GAMMA_RAD).toBeCloseTo(1.7605e11, -7)
  })

  it('the diamond chapter CW example is 376 nT/√Hz', () => {
    expect(cwSensitivity() * 1e9).toBeCloseTo(376.2, 1)
  })

  it('Ramsey with C = 0.03 at τ = T2*/2 = 1 µs gives 312 nT/√Hz', () => {
    expect(t2StarS(1.1)).toBeCloseTo(2e-6, 12)
    expect(bestTau(2e-6)).toBeCloseTo(1e-6, 12)
    expect(ramseySensitivity(NV_SINGLE_CONTRAST, 1e-6, 2e-6) * 1e9).toBeCloseTo(312.2, 1)
    // the same with no decay is a factor e^{1/2} smaller
    expect(1e9 / (GAMMA_RAD * 0.03 * Math.sqrt(1e-6))).toBeCloseTo(189.3, 1)
  })

  it('the best wait is T/2: η there beats τ = T/4 and τ = T', () => {
    const at = (tau) => ramseySensitivity(0.03, tau, 2e-6)
    expect(at(1e-6)).toBeLessThan(at(0.5e-6))
    expect(at(1e-6)).toBeLessThan(at(2e-6))
  })

  it('purified diamond: T2* = 200 µs and Ramsey reaches 31.2 nT/√Hz', () => {
    expect(t2StarS(0.011)).toBeCloseTo(2e-4, 10)
    expect(ramseySensitivity(0.03, 1e-4, 2e-4) * 1e9).toBeCloseTo(31.2, 1)
  })

  it('echo: T2 = 60 µs in natural diamond, AC sensitivity 89.5 nT/√Hz at τ = 30 µs', () => {
    expect(t2EchoS(2e-6)).toBeCloseTo(60e-6, 10)
    expect(echoSensitivity(0.03, 30e-6, 60e-6) * 1e9).toBeCloseTo(89.5, 1)
    expect(nvSensitivity({ sequence: 'echo', tau: 30e-6 }).eta * 1e9).toBeCloseTo(89.5, 1)
  })

  it('an ensemble of n gains √n: 10⁶ NVs take 312 nT to 0.312 nT', () => {
    expect(ensembleSensitivity(312e-9, 1e6)).toBeCloseTo(312e-12, 15)
    expect(nvSensitivity({ tau: 1e-6, n: 1e6 }).eta * 1e9).toBeCloseTo(0.312, 3)
  })

  it('the comparison ranges are ordered and labelled', () => {
    expect(SENSOR_RANGES.map((r) => r.id)).toEqual(['nv1', 'nvn', 'squid', 'serf'])
    for (const r of SENSOR_RANGES) expect(r.lo).toBeLessThan(r.hi)
  })
})

describe('atomic clocks', () => {
  it('caesium is exactly 9,192,631,770 Hz and strontium about 46,700 times higher', () => {
    expect(CS_HZ).toBe(9192631770)
    expect(SR_HZ / CS_HZ).toBeCloseTo(46693, 0)
  })

  it('a 1 mHz offset on caesium is 1.09 × 10⁻¹³; 10⁻¹³ is 8.64 ns a day', () => {
    expect(fractional(1e-3) * 1e13).toBeCloseTo(1.088, 3)
    expect(driftPerDay(1e-13) * 1e9).toBeCloseTo(8.64, 6)
  })

  it('the fringe is 1 at zero detuning, ½ at 1/(4T), and its half width is 1/(2T)', () => {
    expect(ramseyFringe(0, 0.5)).toBeCloseTo(1, 12)
    expect(ramseyFringe(0.5, 0.5)).toBeCloseTo(0.5, 12)
    expect(fringeWidth(0.5)).toBe(1)
    expect(errorSignal(0, 0.5)).toBeCloseTo(0, 12)
    expect(errorSignal(0.05, 0.5)).toBeLessThan(0)
  })

  it('projection-noise limits: caesium fountain 4.24 × 10⁻¹⁴, strontium 2.35 × 10⁻¹⁷ at 1 s', () => {
    expect(clockStability(CS_FOUNTAIN) * 1e14).toBeCloseTo(4.24, 2)
    expect(clockStability(SR_LATTICE) * 1e17).toBeCloseTo(2.35, 2)
    expect(clockStability({ ...SR_LATTICE, tau: 100 }) * 1e18).toBeCloseTo(2.35, 2)
  })
})

describe('Allan deviation', () => {
  it('a constant offset has zero Allan deviation, a step between halves gives ½ × step / √(…)', () => {
    expect(allanDeviation(new Float64Array(64).fill(3), 4)).toBe(0)
    const y = [0, 0, 1, 1]
    // one pair at m = 2: averages 0 and 1, σ² = ½ × 1
    expect(allanDeviation(y, 2)).toBeCloseTo(Math.SQRT1_2, 12)
    expect(Number.isNaN(allanDeviation(y, 3))).toBe(true)
  })

  it('white frequency noise falls as τ^(−½)', () => {
    const c = allanCurve(frequencyRecord({ white: 1, seed: 3 }))
    expect(Math.abs(logSlope(c) + 0.5)).toBeLessThan(0.08)
    expect(c[0].sigma).toBeCloseTo(1, 1)
  })

  it('flicker noise is flat near its level, a random walk rises as τ^(+½)', () => {
    const f = allanCurve(frequencyRecord({ flicker: 1, seed: 3 })).slice(1, 8)
    expect(Math.abs(logSlope(f))).toBeLessThan(0.15)
    for (const p of f) expect(p.sigma).toBeGreaterThan(0.6)
    const w = allanCurve(frequencyRecord({ walk: 1, seed: 3 }))
    expect(Math.abs(logSlope(w) - 0.5)).toBeLessThan(0.12)
  })

  it('a strontium clock record starts at its projection noise and follows τ^(−½)', () => {
    const r = clockRecord({ ...SR_LATTICE, seed: 1 })
    const c = allanCurve(r.y, r.tau0)
    expect(r.white * 1e17).toBeCloseTo(2.35, 2)
    expect(c[0].sigma * 1e17).toBeCloseTo(2.36, 2)
    expect(logSlope(c)).toBeCloseTo(-0.52, 2)
  })
})

describe('atom interferometry', () => {
  it('rubidium k_eff = 4π/780 nm = 1.611 × 10⁷ per metre', () => {
    expect(kEff() / 1e7).toBeCloseTo(1.611, 3)
  })

  it('T = 0.1 s: 1.611 × 10⁵ rad per m/s², and 1.58 × 10⁶ rad for g = 9.81', () => {
    expect(phasePerAccel(0.1) / 1e5).toBeCloseTo(1.611, 3)
    expect(interferometerPhase(9.81, 0.1) / 1e6).toBeCloseTo(1.580, 3)
    expect(interferometerPhase(9.81, 0.2) / interferometerPhase(9.81, 0.1)).toBeCloseTo(4, 12)
  })

  it('C = 0.5, N = 10⁶, T = 0.1 s: 1.24 µGal a shot, 0.021 µGal after an hour', () => {
    expect(deltaGPerShot(GRAVIMETER) / 1e-8).toBeCloseTo(1.241, 3)
    expect(deltaGAfter({ ...GRAVIMETER, seconds: 3600 }) / 1e-8).toBeCloseTo(0.0207, 4)
    expect(heightForDeltaG(1e-8) * 100).toBeCloseTo(0.324, 3)
  })
})

describe('formatting', () => {
  it('writes scientific notation with a real minus and fields in their best unit', () => {
    expect(sci(clockStability(SR_LATTICE))).toBe('2.35 × 10⁻¹⁷')
    expect(sci(1.58e6)).toBe('1.58 × 10⁶')
    expect(sci(9.9999e-19)).toBe('1.00 × 10⁻¹⁸')
    expect(fmtSens(3.1216e-7)).toBe('312 nT/√Hz')
    expect(fmtSens(3.1216e-13)).toBe('312 fT/√Hz')
  })
})
