import { describe, it, expect } from 'vitest'
import {
  C_LIGHT, toDbm, fromDbm, fractionLeft, lossDbOf, silicaLoss, rayleighLoss, infraredLoss, lossMinimum,
  BANDS, bandOf, nmOf, thzOf, gridChannel, channelsIn, spacingNm, LINK_80, splicesFor, powerBudget,
  maxSpan, RISE_80, riseTimeBudget, rayleighRange, divergence, beamRadius, captured, pointingFactor,
  freeSpaceLink, GROUND, SATELLITE, fibreLoss, crossover, transmission,
} from './links.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('decibels', () => {
  it('converts between mW, dBm and fractions both ways', () => {
    close(toDbm(1), 0)
    expect(toDbm(2).toFixed(2)).toBe('3.01')
    close(toDbm(0.1), -10)
    close(fromDbm(toDbm(0.37)), 0.37)
    close(fractionLeft(20), 0.01)
    close(lossDbOf(fractionLeft(13.7)), 13.7)
    expect(fractionLeft(16).toFixed(4)).toBe('0.0251')
  })
})

describe('the loss window', () => {
  it('lands on the typical 0.35 and 0.2 dB/km and has its minimum near 1550 nm', () => {
    expect(silicaLoss(1.31).toFixed(3)).toBe('0.336')
    expect(silicaLoss(1.55).toFixed(3)).toBe('0.206')
    const min = lossMinimum()
    expect(Math.round(min.lambda * 1000)).toBe(1549)
    expect(min.loss).toBeLessThan(silicaLoss(1.31))
  })

  it('Rayleigh falls as 1/λ⁴ and infrared rises with λ', () => {
    close(rayleighLoss(0.85) / rayleighLoss(1.55), (1.55 / 0.85) ** 4)
    expect(Math.round(rayleighLoss(0.85) / rayleighLoss(1.55))).toBe(11)
    expect(infraredLoss(1.7)).toBeGreaterThan(infraredLoss(1.55) * 10)
  })

  it('the water peak adds its height at 1383 nm', () => {
    expect(silicaLoss(1.383).toFixed(3)).toBe('0.276')
    expect(silicaLoss(1.383, { water: 1 }).toFixed(3)).toBe('1.276')
  })

  it('names the bands and places wavelengths in them', () => {
    expect(BANDS.map((b) => b.key).join('')).toBe('OESCLU')
    for (let i = 1; i < BANDS.length; i += 1) expect(BANDS[i].lo).toBe(BANDS[i - 1].hi)
    expect(bandOf(1550).key).toBe('C')
    expect(bandOf(1310).key).toBe('O')
    expect(bandOf(1383).key).toBe('E')
    expect(bandOf(850)).toBeNull()
  })
})

describe('the ITU grid', () => {
  it('anchors channel 0 at 193.1 THz, 1552.52 nm', () => {
    expect(gridChannel(0).nm.toFixed(2)).toBe('1552.52')
    close(thzOf(nmOf(193.1)), 193.1)
    expect(gridChannel(10).nm.toFixed(2)).toBe('1544.53')
    close(gridChannel(10).THz, 194.1)
    expect(gridChannel(10, 50).nm.toFixed(2)).toBe('1548.51')
    expect(thzOf(1550).toFixed(1)).toBe('193.4')
  })

  it('counts the C-band channels at each spacing', () => {
    expect(channelsIn(1530, 1565, 100)).toHaveLength(44)
    expect(channelsIn(1530, 1565, 50)).toHaveLength(87)
    expect(channelsIn(1530, 1565, 12.5)).toHaveLength(351)
    for (const c of channelsIn(1530, 1565, 50)) expect(bandOf(c.nm).key).toBe('C')
    expect((thzOf(1530) - thzOf(1565)).toFixed(2)).toBe('4.38')
  })

  it('converts a frequency spacing to a wavelength spacing', () => {
    expect(spacingNm(100, 1550).toFixed(3)).toBe('0.801')
    expect(spacingNm(50, 1550).toFixed(3)).toBe('0.401')
    expect(spacingNm(12.5, 1550).toFixed(3)).toBe('0.100')
    // Δλ = λ²Δf/c agrees with the difference of two neighbouring channels.
    close(gridChannel(0).nm - gridChannel(1).nm, spacingNm(100, gridChannel(0).nm), 2)
    expect(C_LIGHT).toBe(299792458)
  })
})

describe('the power budget', () => {
  it('works the 80 km span', () => {
    const b = powerBudget()
    expect(splicesFor(80, 5)).toBe(15)
    expect(b.items.map((i) => [i.key, Number(i.db.toFixed(2))])).toEqual([['fibre', 16], ['connectors', 1], ['splices', 1.5], ['other', 0]])
    close(b.totalLoss, 18.5)
    close(b.rxDbm, -18.5)
    expect((b.rxMw * 1000).toFixed(1)).toBe('14.1')
    close(b.margin, 5.5)
    expect(b.closes).toBe(true)
    close(b.spare, 2.5)
  })

  it('finds the longest span for each receiver, wavelength and launch', () => {
    expect(maxSpan()).toBe(91)
    expect(maxSpan({ ...LINK_80, sensitivityDbm: -18 })).toBe(64)
    expect(maxSpan({ ...LINK_80, alpha: 0.35 })).toBe(54.2)
    expect(maxSpan({ ...LINK_80, txDbm: 5 })).toBe(114)
    expect(powerBudget({ ...LINK_80, lengthKm: 91 }).closes).toBe(true)
    expect(powerBudget({ ...LINK_80, lengthKm: 91.1 }).closes).toBe(false)
  })

  it('100 km keeps a positive margin that is still too small; the PIN receiver fails at 80 km', () => {
    const b = powerBudget({ ...LINK_80, lengthKm: 100 })
    expect(b.margin.toFixed(1)).toBe('1.1')
    expect(b.rxDbm.toFixed(1)).toBe('-22.9')
    expect(b.closes).toBe(false)
    expect((-b.spare).toFixed(1)).toBe('1.9')
    expect(powerBudget({ ...LINK_80, sensitivityDbm: -18 }).margin.toFixed(1)).toBe('-0.5')
  })

  it('the 120 km span of the recap self check', () => {
    const b = powerBudget({ ...LINK_80, lengthKm: 120 })
    expect(b.totalLoss.toFixed(1)).toBe('27.3')
    expect((b.margin).toFixed(1)).toBe('-3.3')
    expect((-b.spare).toFixed(1)).toBe('6.3')
  })
})

describe('the rise-time budget', () => {
  it('limits 80 km to about 5 Gb/s with a 0.1 nm source and 18 Gb/s with 0.01 nm', () => {
    const wide = riseTimeBudget()
    close(wide.dispersionPs, 136)
    expect(wide.systemPs.toFixed(1)).toBe('140.7')
    expect(wide.maxGbps.toFixed(1)).toBe('5.0')
    const narrow = riseTimeBudget({ ...RISE_80, linewidthNm: 0.01 })
    close(narrow.dispersionPs, 13.6)
    expect(narrow.systemPs.toFixed(1)).toBe('38.5')
    expect(narrow.maxGbps.toFixed(1)).toBe('18.2')
    const half = riseTimeBudget({ ...RISE_80, lengthKm: 40 })
    expect(half.systemPs.toFixed(1)).toBe('77.0')
    expect(half.maxGbps.toFixed(1)).toBe('9.1')
  })
})

describe('free space', () => {
  it('the Gaussian beam: divergence, Rayleigh range and radius', () => {
    const lam = 1550e-9
    expect((divergence(0.05, lam) * 1e6).toFixed(2)).toBe('9.87')
    expect((rayleighRange(0.05, lam) / 1000).toFixed(2)).toBe('5.07')
    close(beamRadius(0.05, lam, 0), 0.05)
    close(beamRadius(0.05, lam, rayleighRange(0.05, lam)), 0.05 * Math.SQRT2)
    // Far field: w → θ z.
    expect(beamRadius(0.05, lam, 1e7) / (divergence(0.05, lam) * 1e7)).toBeCloseTo(1, 4)
    expect((rayleighRange(0.1, lam) / 1000).toFixed(1)).toBe('20.3')
  })

  it('the caught fraction and the pointing penalty', () => {
    close(captured(1, 1), 1 - Math.exp(-2))
    expect(lossDbOf(pointingFactor(1, 1)).toFixed(1)).toBe('8.7')
    expect(lossDbOf(pointingFactor(0.5, 1)).toFixed(1)).toBe('2.2')
  })

  it('the ground link at 10 km', () => {
    const g = freeSpaceLink({ ...GROUND, rangeKm: 10 })
    expect((g.w * 100).toFixed(1)).toBe('11.1')
    expect(g.eta.toFixed(3)).toBe('0.335')
    expect(g.geometricDb.toFixed(1)).toBe('4.7')
    expect(g.atmosphereDb.toFixed(1)).toBe('2.0')
    expect(g.totalDb.toFixed(1)).toBe('6.7')
    close(fibreLoss(10), 2)
    const wide = freeSpaceLink({ ...GROUND, w0: 0.1, rangeKm: 10 })
    expect((wide.w * 100).toFixed(1)).toBe('11.2')
    expect(wide.geometricDb.toFixed(1)).toBe('4.8')
  })

  it('20 dB per tenfold distance in the far field, and the crossing with fibre near 124 km', () => {
    const at = (L) => freeSpaceLink({ ...GROUND, atmDbPerKm: 0, rangeKm: L }).geometricDb
    expect((at(1000) - at(100)).toFixed(1)).toBe('20.0')
    expect(Math.round(crossover(GROUND))).toBe(124)
    expect(at(100).toFixed(1)).toBe('22.9')
  })

  it('a bigger receiver at 150 km saves about 6 dB per doubling', () => {
    const at = (r) => freeSpaceLink({ ...GROUND, atmDbPerKm: 0, rRx: r, rangeKm: 150 })
    expect(at(0.05).geometricDb.toFixed(1)).toBe('26.4')
    expect(at(0.1).geometricDb.toFixed(1)).toBe('20.4')
    expect(at(0.2).geometricDb.toFixed(1)).toBe('14.5')
    expect(at(0.05).w.toFixed(2)).toBe('1.48')
    expect(Math.round(at(0.05).geometricDb - at(0.1).geometricDb)).toBe(6)
  })

  it('the illustrative satellite downlink', () => {
    const s = freeSpaceLink(SATELLITE)
    expect((s.theta * 1e6).toFixed(2)).toBe('2.08')
    expect(Math.round(s.zR / 1000)).toBe(62)
    expect(s.w.toFixed(2)).toBe('2.50')
    expect(s.eta.toFixed(3)).toBe('0.109')
    expect(s.geometricDb.toFixed(1)).toBe('9.6')
    expect(s.totalDb.toFixed(1)).toBe('12.6')
    close(fibreLoss(1200), 240)
  })
})

describe('quantum signals', () => {
  it('fade with no amplifier: 1% at 100 km, 10⁻⁴ at 200, 10⁻¹⁰ at 500', () => {
    close(transmission(100), 0.01)
    close(transmission(200), 1e-4)
    close(transmission(500) / 1e-10, 1, 6)
    close(1e9 * transmission(500), 0.1, 6)
  })
})
