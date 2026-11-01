import { describe, it, expect } from 'vitest'
import {
  C_FIBRE, roundTime, fibreEta, linkSuccess, roundSuccess, linkWait, bothRounds, pairWait,
  expDecay, gaussDecay, gaussOneOverE, qubitFidelity,
  GAMMA_RB, chi, eitTransmission, groupDelay, groupDelayIdeal, windowFwhm, delayBandwidth,
  groupVelocity, photonicShare, pulseLengthInside, EIT_EXAMPLE, EXAMPLE,
  afcEchoTime, afcEffectiveDepth, afcToothFactor, afcForward, afcBackward, afcForwardMax, afcTeeth,
  dlczCross, dlczMultiShare, thermal, dlczRate, TAU, C_LIGHT,
} from './memories.js'

const fix = (v, d) => v.toFixed(d)

describe('why a repeater waits', () => {
  it('times one heralding round at L0/c in fibre', () => {
    expect(C_FIBRE).toBe(2e8)
    expect(roundTime(100)).toBeCloseTo(5e-4, 12)
    expect(roundTime(1000)).toBeCloseTo(5e-3, 12)
  })

  it('sends one photon over half the link', () => {
    expect(fix(fibreEta(50), 4)).toBe('0.1000')
    expect(fix(linkSuccess(EXAMPLE.L0, EXAMPLE.eta0), 4)).toBe('0.0500')
    expect(roundSuccess(0.05, 1)).toBeCloseTo(0.05, 12)
  })

  it('waits 10 ms for one 100 km link and 14.9 ms for two', () => {
    expect(fix(linkWait(100, 0.5) * 1e3, 2)).toBe('10.00')
    expect(fix(pairWait(100, 0.5) * 1e3, 1)).toBe('14.9')
    expect(fix(bothRounds(0.05), 1)).toBe('29.7')
    // Small-q limit 3/(2q).
    expect(bothRounds(1e-6) * 1e-6).toBeCloseTo(1.5, 5)
    // Exact against a direct sum of P(max > k).
    let s = 0
    for (let k = 0; k < 5000; k += 1) s += 1 - (1 - (1 - 0.05) ** k) ** 2
    expect(bothRounds(0.05)).toBeCloseTo(s, 6)
  })

  it('grows steeply with link length and shrinks with modes', () => {
    expect(fix(pairWait(50, 0.5) * 1e3, 2)).toBe('2.30')
    expect(fix(pairWait(200, 0.5) * 1e3, 0)).toBe('300')
    expect(fix(pairWait(100, 0.5, 100) * 1e3, 3)).toBe('0.506')
  })
})

describe('figures of merit', () => {
  it('keeps 86 % after the pair wait at τ = 100 ms and 23 % at 10 ms', () => {
    const t = pairWait(100, 0.5)
    expect(fix(expDecay(t, 0.1), 2)).toBe('0.86')
    expect(fix(expDecay(t, 0.01), 2)).toBe('0.23')
  })

  it('Gaussian dephasing starts slower and ends faster than exponential', () => {
    const s = TAU * 1e6
    expect(fix(gaussOneOverE(s) * 1e9, 0)).toBe('159')
    expect(fix(gaussDecay(100e-9, s), 2)).toBe('0.67')
    expect(fix(expDecay(100e-9, 1 / s), 2)).toBe('0.53')
    expect(fix(gaussDecay(200e-9, s), 2)).toBe('0.21')
    expect(fix(expDecay(200e-9, 1 / s), 2)).toBe('0.28')
  })

  it('a noise count costs fidelity', () => {
    expect(fix(qubitFidelity(0.5, 0.01), 3)).toBe('0.990')
    expect(fix(qubitFidelity(0.1, 0.01), 3)).toBe('0.955')
    expect(qubitFidelity(1, 0)).toBe(1)
  })
})

describe('EIT', () => {
  const X = EIT_EXAMPLE
  it('uses the Rb D2 coherence decay, 2π × 3.03 MHz', () => {
    expect(fix(GAMMA_RB / TAU / 1e6, 2)).toBe('3.03')
  })

  it('is a Lorentzian of depth e^−d with no control', () => {
    expect(eitTransmission(0, 20, { gamma: GAMMA_RB, omegaC: 0 })).toBeCloseTo(Math.exp(-20), 15)
    expect(eitTransmission(GAMMA_RB, 20, { gamma: GAMMA_RB, omegaC: 0 })).toBeCloseTo(Math.exp(-10), 12)
    const [re, im] = chi(0, { gamma: 1, omegaC: 0 })
    expect([re, im]).toEqual([1, 0])
  })

  it('is fully transparent on resonance with the control on and γ21 = 0', () => {
    expect(eitTransmission(0, 20, X)).toBe(1)
  })

  it('a ground coherence decay of 2π × 10 kHz leaves 0.56, 0.91, 0.98', () => {
    const g21 = TAU * 10e3
    expect([2, 5, 10].map((f) => fix(eitTransmission(0, 20, { ...X, gamma21: g21, omegaC: TAU * f * 1e6 }), 2)))
      .toEqual(['0.56', '0.91', '0.98'])
  })

  it('delays the pulse by 2dγ/Ωc²: 0.772 µs at Ωc = 2π × 5 MHz', () => {
    expect(fix(groupDelayIdeal(X.d, X.gamma, X.omegaC) * 1e6, 3)).toBe('0.772')
    expect(groupDelay(X.d, X) / groupDelayIdeal(X.d, X.gamma, X.omegaC)).toBeCloseTo(1, 6)
    expect(fix(groupDelayIdeal(X.d, X.gamma, TAU * 2e6) * 1e6, 2)).toBe('4.83')
    expect(fix(groupDelayIdeal(X.d, X.gamma, TAU * 10e6) * 1e6, 3)).toBe('0.193')
  })

  it('narrows the window as the control weakens, and keeps the product fixed', () => {
    const w = (f) => windowFwhm(X.d, X.gamma, TAU * f * 1e6) / TAU / 1e6
    expect([fix(w(2), 3), fix(w(5), 3), fix(w(10), 2)]).toEqual(['0.123', '0.767', '3.07'])
    for (const f of [2, 5, 10]) {
      const prod = groupDelayIdeal(X.d, X.gamma, TAU * f * 1e6) * w(f) * 1e6
      expect(fix(prod, 3)).toBe('0.593')
    }
    expect(fix(delayBandwidth(20) / TAU, 3)).toBe('0.593')
    expect(fix(delayBandwidth(20), 2)).toBe('3.72')
    expect(fix(delayBandwidth(80) / delayBandwidth(20), 1)).toBe('2.0')
  })

  it('checks the window width against the transmission curve', () => {
    const half = windowFwhm(X.d, X.gamma, X.omegaC) / 2
    expect(eitTransmission(half, X.d, X)).toBeCloseTo(0.5, 2)
  })

  it('slows light to 12.9 km/s in a 1 cm cloud; photonic share 4.3 × 10⁻⁵', () => {
    const tg = groupDelayIdeal(X.d, X.gamma, X.omegaC)
    const vg = groupVelocity(X.L, tg)
    expect(fix(vg / 1e3, 1)).toBe('12.9')
    expect(photonicShare(vg).toExponential(1)).toBe('4.3e-5')
    expect(fix(pulseLengthInside(1e-6, vg) * 100, 2)).toBe('1.29')
    expect(fix(1e-6 * C_LIGHT, 0)).toBe('300')
  })
})

describe('atomic frequency comb', () => {
  it('echoes at 1/Δ: 1 µs for 1 MHz teeth; 100 teeth in 100 MHz', () => {
    expect(afcEchoTime(1e6)).toBe(1e-6)
    expect(afcTeeth(100e6, 1e6)).toBe(100)
    expect(afcEffectiveDepth(8, 4)).toBe(2)
  })

  it('forward recall peaks at d/F = 2 and never passes 54 %', () => {
    expect(fix(4 * Math.exp(-2), 3)).toBe('0.541')
    expect(fix(afcToothFactor(4), 3)).toBe('0.646')
    expect(fix(afcForwardMax(4), 3)).toBe('0.350')
    expect(afcForward(8, 4)).toBeCloseTo(afcForwardMax(4), 12)
    expect(afcForward(7.9, 4)).toBeLessThan(afcForward(8, 4))
    expect(afcForward(8.1, 4)).toBeLessThan(afcForward(8, 4))
    expect(fix(afcForwardMax(10), 3)).toBe('0.505')
    expect(fix(afcForward(20, 4), 3)).toBe('0.109')
  })

  it('backward recall grows towards e^(−7/F²)', () => {
    expect(fix(afcBackward(8, 4), 3)).toBe('0.483')
    expect(fix(afcBackward(20, 4), 3)).toBe('0.637')
    expect(fix(afcBackward(20, 10), 3)).toBe('0.697')
    expect(afcBackward(1000, 4)).toBeCloseTo(afcToothFactor(4), 10)
  })
})

describe('DLCZ', () => {
  it('trades rate for purity', () => {
    expect(dlczCross(0.01)).toBe(101)
    expect(fix(dlczCross(0.05), 0)).toBe('21')
    expect(fix(dlczMultiShare(0.01), 4)).toBe('0.0099')
    expect(fix(dlczMultiShare(0.05), 3)).toBe('0.048')
    expect(fix(dlczRate(0.01, 0.5, 1e6), 0)).toBe('5000')
    // The share is P(n ≥ 2) / P(n ≥ 1) of thermal statistics.
    const p = 0.05
    const atLeast1 = 1 - thermal(0, p)
    const atLeast2 = atLeast1 - thermal(1, p)
    expect(atLeast2 / atLeast1).toBeCloseTo(dlczMultiShare(p), 12)
  })
})
