import { describe, expect, it } from 'vitest'
import { factorsFromPeriod, fourierPower, orbit, peakSpacing, peaks, periodOf, samplePower, spacingToPeriod, stripes } from './qpathRhythm'

describe('Q-Path rhythm maths', () => {
  it('lists the repeating remainders and their period', () => {
    expect(orbit(2, 15, 8)).toEqual([1, 2, 4, 8, 1, 2, 4, 8])
    expect(orbit(7, 15, 8)).toEqual([1, 7, 4, 13, 1, 7, 4, 13])
    expect(periodOf(2, 15)).toBe(4)
    expect(periodOf(7, 15)).toBe(4)
    expect(periodOf(14, 15)).toBe(2)
    expect(periodOf(4, 15)).toBe(2)
  })

  it('turns stripes into peaks spaced N over the period, wherever the stripe starts', () => {
    for (const offset of [0, 1, 2, 3]) {
      const power = fourierPower(stripes(16, 4, offset))
      expect(peaks(power)).toEqual([0, 4, 8, 12])
      for (const k of [0, 4, 8, 12]) expect(power[k]).toBeCloseTo(0.25)
      expect(power.reduce((a, b) => a + b, 0)).toBeCloseTo(1)
      expect(peakSpacing(power)).toBe(4)
      expect(spacingToPeriod(16, 4)).toBe(4)
    }
    expect(peaks(fourierPower(stripes(16, 8)))).toEqual([0, 2, 4, 6, 8, 10, 12, 14])
    expect(spacingToPeriod(16, peakSpacing(fourierPower(stripes(16, 8))))).toBe(8)
    expect(peaks(fourierPower(stripes(16, 2)))).toEqual([0, 8])
    expect(stripes(16, 4).filter((b) => b > 0).length).toBe(4)
  })

  it('samples only the peaks and reads the factors off the period', () => {
    const power = fourierPower(stripes(16, 4, 1))
    const counts = samplePower(power, 200)
    expect(counts.reduce((a, b) => a + b, 0)).toBe(200)
    counts.forEach((c, k) => {
      if (![0, 4, 8, 12].includes(k)) expect(c).toBe(0)
    })
    expect(factorsFromPeriod(2, 15, 4)).toEqual([3, 5])
    expect(factorsFromPeriod(7, 15, 4)).toEqual([3, 5])
    expect(factorsFromPeriod(14, 15, 2)).toBeNull()
  })
})
