import { describe, it, expect } from 'vitest'
import {
  GATES, truthTable, halfAdder, fullAdder, rippleAdd, rippleGateCount, toBits, toNumber, bitString,
  priorityEncoder4, decoder2to4, srLatch, shiftRegister, ticks,
  resonance, seriesQ, parallelQ, bandwidth, seriesImpedance, rlcResponse, lorentzGain, rcCorner, rcLowPass, dB,
  thermalVoltage, diodeCurrent, diodeVoltage, voltsPerDecade, rectifier, rectifierTrace,
  invertingGain, nonInvertingGain, noiseGain, closedLoopBandwidth, gainAt, tiaOutput, tiaBandwidth,
  gaussian, logSpace, readings, toCsv, fitResonance, minus3dB,
} from './electronics.js'
import { seededRng } from '../quantum/densityMatrix.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('logic', () => {
  it('has the six truth tables', () => {
    expect(truthTable(GATES.AND).map((r) => r.out)).toEqual([0, 0, 0, 1])
    expect(truthTable(GATES.OR).map((r) => r.out)).toEqual([0, 1, 1, 1])
    expect(truthTable(GATES.XOR).map((r) => r.out)).toEqual([0, 1, 1, 0])
    expect(truthTable(GATES.NAND).map((r) => r.out)).toEqual([1, 1, 1, 0])
    expect(truthTable(GATES.NOR).map((r) => r.out)).toEqual([1, 0, 0, 0])
    expect(truthTable(GATES.NOT, 1).map((r) => r.out)).toEqual([1, 0])
  })

  it('adds every pair of 2-bit numbers correctly with a ripple adder', () => {
    for (let a = 0; a < 4; a += 1) {
      for (let b = 0; b < 4; b += 1) expect(rippleAdd(toBits(a, 2), toBits(b, 2)).value).toBe(a + b)
    }
    for (let a = 0; a < 2; a += 1) for (let b = 0; b < 2; b += 1) for (let c = 0; c < 2; c += 1) {
      const r = fullAdder(a, b, c)
      expect(r.sum + 2 * r.carry).toBe(a + b + c)
    }
    expect(halfAdder(1, 1)).toEqual({ sum: 0, carry: 1 })
    expect(rippleGateCount(2)).toBe(7)
    expect(rippleGateCount(4)).toBe(17)
  })

  it('3 + 2 is 101, and bits read most significant first', () => {
    const r = rippleAdd(toBits(3, 2), toBits(2, 2))
    expect(bitString([...r.sum, r.carry])).toBe('101')
    expect(r.carries).toEqual([0, 0, 1])
    expect(toNumber([1, 0, 1])).toBe(5)
  })

  it('encodes the highest active input and decodes back', () => {
    expect(priorityEncoder4([0, 1, 1, 0])).toMatchObject({ index: 2, code: [0, 1], valid: 1 })
    expect(priorityEncoder4([0, 0, 0, 0]).valid).toBe(0)
    for (let k = 0; k < 4; k += 1) expect(decoder2to4(toBits(k, 2))[k]).toBe(1)
  })

  it('latches, refuses S = R = 1, and shifts 1, 0, 1, 1 into 1011', () => {
    expect(srLatch(1, 0, 0).q).toBe(1)
    expect(srLatch(0, 0, 1).q).toBe(1)
    expect(srLatch(0, 1, 1).q).toBe(0)
    expect(srLatch(1, 1, 0).invalid).toBe(true)
    expect(shiftRegister([1, 0, 1, 1]).map(bitString)).toEqual(['0000', '0001', '0010', '0101', '1011'])
    expect(ticks(20e-9, 250e6)).toBeCloseTo(5, 9)
  })
})

describe('RLC and RC', () => {
  it('10 µH and 1 nF resonate at 1.59 MHz; 10 Ω gives Q 10 and 159 kHz', () => {
    const f0 = resonance(10e-6, 1e-9)
    expect(f0 / 1e6).toBeCloseTo(1.5915, 4)
    close(seriesQ(10, 10e-6, 1e-9), 10)
    close(seriesQ(20, 10e-6, 1e-9), 5)
    close(seriesQ(50, 10e-6, 1e-9), 2)
    expect(bandwidth(f0, 10) / 1e3).toBeCloseTo(159.15, 2)
    close(parallelQ(1e4, 10e-6, 1e-9), 100)
    const z = seriesImpedance(10, 10e-6, 1e-9, f0)
    close(z.mag, 10, 6)
    close(rlcResponse(10, 10e-6, 1e-9, f0).gain, 1, 9)
  })

  it('the RLC response equals the Lorentz form, and is 1/√2 at f0 ± half the bandwidth (in log)', () => {
    const f0 = resonance(10e-6, 1e-9)
    for (const f of [0.5e6, 1.2e6, 2e6, 4e6]) close(rlcResponse(10, 10e-6, 1e-9, f).gain, lorentzGain(f, f0, 10), 9)
    const Q = 10
    const hi = f0 * (Math.sqrt(1 + 1 / (4 * Q * Q)) + 1 / (2 * Q))
    const lo = f0 * (Math.sqrt(1 + 1 / (4 * Q * Q)) - 1 / (2 * Q))
    close(lorentzGain(hi, f0, Q), Math.SQRT1_2, 9)
    close(lorentzGain(lo, f0, Q), Math.SQRT1_2, 9)
    close(hi - lo, f0 / Q, 6)
  })

  it('1 kΩ and 100 nF: corner 1.59 kHz, −3.01 dB and −45° there, −20.0 dB and −84.3° ten times above', () => {
    const fc = rcCorner(1e3, 100e-9)
    expect(fc).toBeCloseTo(1591.55, 2)
    expect(dB(rcLowPass(fc, fc).gain)).toBeCloseTo(-3.01, 2)
    close(rcLowPass(fc, fc).phaseDeg, -45)
    expect(dB(rcLowPass(10 * fc, fc).gain)).toBeCloseTo(-20.04, 2)
    expect(rcLowPass(10 * fc, fc).phaseDeg).toBeCloseTo(-84.29, 2)
  })
})

describe('diodes', () => {
  it('VT is 25.85 mV; 1 mA needs 0.655 V; each decade adds 59.5 mV', () => {
    expect(thermalVoltage(300) * 1e3).toBeCloseTo(25.85, 2)
    expect(diodeVoltage(1e-3)).toBeCloseTo(0.6548, 4)
    expect(diodeVoltage(9.3e-3)).toBeCloseTo(0.7124, 4)
    expect(voltsPerDecade() * 1e3).toBeCloseTo(59.53, 2)
    close(diodeCurrent(diodeVoltage(1e-3)), 1e-3, 12)
    expect(diodeCurrent(-1)).toBeCloseTo(-1e-14, 20)
  })

  it('a 10 V, 50 Hz half-wave rectifier on 1 kΩ and 1000 µF: 9.3 V with 0.186 V of ripple', () => {
    const r = rectifier({ vPeak: 10, freq: 50, rLoad: 1e3, c: 1000e-6 })
    close(r.vOut, 9.3)
    close(r.ripple, 0.186, 9)
    const tr = rectifierTrace({ vPeak: 10, freq: 50, rLoad: 1e3, c: 1000e-6 }, 3)
    const late = tr.filter((p) => p.t > 2 / 50)
    const span = Math.max(...late.map((p) => p.vout)) - Math.min(...late.map((p) => p.vout))
    // The exponential decay ripple is a little below the I/(fC) estimate.
    expect(span).toBeGreaterThan(0.15)
    expect(span).toBeLessThan(0.186)
  })
})

describe('op amps', () => {
  it('inverting −10 and non-inverting 10 both have 909 kHz or 1 MHz of bandwidth from 10 MHz GBW', () => {
    close(invertingGain(10e3, 1e3), -10)
    close(nonInvertingGain(9e3, 1e3), 10)
    close(noiseGain(10e3, 1e3), 11)
    expect(closedLoopBandwidth(10e6, 10e3, 1e3)).toBeCloseTo(909090.9, 1)
    close(closedLoopBandwidth(10e6, 9e3, 1e3), 1e6, 6)
    close(closedLoopBandwidth(10e6, 99e3, 1e3), 1e5, 6)
    close(gainAt(10, 1e6, 1e6), 10 / Math.SQRT2)
  })

  it('a TIA turns 1 µA into −0.1 V on 100 kΩ, with about 1.26 MHz of bandwidth on 10 pF', () => {
    close(tiaOutput(1e-6, 1e5), -0.1, 12)
    expect(tiaBandwidth(10e6, 1e5, 10e-12) / 1e6).toBeCloseTo(1.2616, 4)
  })
})

describe('bench readings', () => {
  it('gaussian samples have mean near 0 and spread near 1', () => {
    const rng = seededRng(7)
    const xs = Array.from({ length: 20000 }, () => gaussian(rng))
    const m = xs.reduce((s, x) => s + x, 0) / xs.length
    const v = xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length
    expect(Math.abs(m)).toBeLessThan(0.03)
    expect(Math.abs(v - 1)).toBeLessThan(0.03)
  })

  it('readings are stable for a seed and change with it', () => {
    const xs = logSpace(1e6, 2.5e6, 31)
    expect(xs[0]).toBeCloseTo(1e6, 3)
    expect(xs[30]).toBeCloseTo(2.5e6, 3)
    const f = (x) => lorentzGain(x, 1.5e6, 10)
    expect(readings(f, xs, { seed: 1 })).toEqual(readings(f, xs, { seed: 1 }))
    expect(readings(f, xs, { seed: 1 })).not.toEqual(readings(f, xs, { seed: 2 }))
    expect(toCsv([{ x: 1, value: 2 }], ['x', 'value'])).toBe('x,value\n1,2')
  })

  it('the fit recovers f0 and Q from noiseless and from noisy readings', () => {
    const xs = logSpace(1e6, 2.5e6, 31)
    const exact = xs.map((x) => ({ x, value: lorentzGain(x, 1.5915e6, 10) }))
    const fit = fitResonance(exact)
    expect(fit.f0 / 1.5915e6).toBeCloseTo(1, 3)
    expect(fit.Q / 10).toBeCloseTo(1, 2)
    for (const seed of [1, 2, 3]) {
      const noisy = fitResonance(readings((x) => lorentzGain(x, 1.5915e6, 10), xs, { seed }))
      expect(Math.abs(noisy.f0 / 1.5915e6 - 1)).toBeLessThan(0.01)
      expect(Math.abs(noisy.Q / 10 - 1)).toBeLessThan(0.08)
    }
  })

  it('the −3 dB point of a single-pole roll-off is found by interpolation', () => {
    const xs = logSpace(1e3, 1e8, 51)
    const rows = xs.map((x) => ({ x, value: gainAt(10, x, 1e6) }))
    expect(minus3dB(rows, 10) / 1e6).toBeCloseTo(1, 1)
    expect(minus3dB(rows.slice(0, 5), 10)).toBeNull()
  })
})
