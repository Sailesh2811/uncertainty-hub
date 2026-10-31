import { describe, it, expect } from 'vitest'
import {
  channelEta, plob, tgw, decoyBb84, twinField, decoyReach, twinFieldReach, tfBeatsPlobFrom, MODERN,
  secondsPerPhoton, YEAR_S, friedAt, friedAtElevation, turbulenceSpread, groundLink, GROUND_LINK,
  SKY, FILTERS, backgroundPerGate, qberWith, slantRange, airLossDb, satelliteBudget, uplinkPenalty, SAT,
} from './links.js'
import { plobBound } from '../../components/chapters/figures/quantumNetworking.js'
import { decoyRate } from '../quantum/qkdPipeline.js'

const f = (v, d) => v.toFixed(d)

describe('fibre', () => {
  it('loses ten times per 50 km at 0.2 dB/km', () => {
    expect(channelEta(50)).toBeCloseTo(0.1, 12)
    expect(channelEta(200)).toBeCloseTo(1e-4, 15)
  })

  it('has the same PLOB bound as the networking lesson, and TGW twice it at small η', () => {
    for (const eta of [0.5, 0.1, 1e-4, 1e-20]) expect(plob(eta)).toBeCloseTo(plobBound(eta), 12)
    expect(f(plob(1e-4) * 1e4, 3)).toBe('1.443')
    expect(f(tgw(1e-4) / plob(1e-4), 3)).toBe('2.000')
    expect(plob(1e-20)).toBeGreaterThan(0)
    expect(f(plob(0.5), 3)).toBe('1.000')
  })

  it('prices decoy BB84 with the qkd_in_practice formula at modern parameters', () => {
    const d = decoyBb84(200)
    expect(d.rate).toBeCloseTo(decoyRate(200, d.mu, MODERN), 15)
    expect(f(d.mu, 2)).toBe('0.78')
    expect(f(d.rate * 1e5, 2)).toBe('1.02')
    expect(f((d.rate / plob(channelEta(200))) * 100, 2)).toBe('7.07')
    expect(Math.round(decoyReach())).toBe(338)
  })

  it('gives twin field √η scaling: half the length, sixteen slices, twice the reach', () => {
    expect(twinField(300).rate).toBeCloseTo(decoyBb84(150).rate / 16, 15)
    expect(f(twinField(200).rate * 1e5, 2)).toBe('6.39')
    expect(f(twinField(300).rate * 1e6, 2)).toBe('6.39')
    expect(f(twinField(300).rate / plob(channelEta(300)), 2)).toBe('4.43')
    expect(Math.round(twinFieldReach())).toBe(676)
    expect(Math.round(tfBeatsPlobFrom())).toBe(235)
    // every 100 km beyond the crossing, the twin-field rate falls 10 dB, the bound 20 dB
    expect(f(twinField(400).rate / twinField(300).rate, 3)).toBe('0.100')
  })

  it('makes 1200 km of fibre hopeless', () => {
    expect(f(secondsPerPhoton(1200) / YEAR_S / 1e6, 2)).toBe('3.17')
  })
})

describe('free space', () => {
  it('scales the Fried parameter as λ^(6/5) and (sin ε)^(3/5)', () => {
    expect(f(friedAt(0.1, 500, 850), 3)).toBe('0.189')
    expect(f(friedAt(0.1, 500, 1550), 3)).toBe('0.389')
    expect(friedAtElevation(0.2, 90)).toBeCloseTo(0.2, 12)
    expect(f(friedAtElevation(0.189, 30), 3)).toBe('0.125')
    expect(f(turbulenceSpread(850, friedAt(0.1, 500, 850)) * 1e6, 2)).toBe('2.86')
  })

  it('spreads a horizontal beam with turbulence', () => {
    const g = (L, r0) => groundLink({ ...GROUND_LINK, rangeKm: L, r0 })
    expect(f(g(10, null).wDiff * 100, 1)).toBe('11.1')
    expect(f(g(10, null).geometricDb, 2)).toBe('0.94')
    expect(f(g(10, 0.05).w * 100, 1)).toBe('22.6')
    expect(f(g(10, 0.05).geometricDb, 2)).toBe('4.90')
    expect(f(g(144, null).geometricDb, 1)).toBe('20.1')
    expect(f(g(144, 0.05).geometricDb, 1)).toBe('27.0')
    expect(f(g(144, 0.02).geometricDb, 1)).toBe('34.2')
    expect(f(g(144, 0.02).totalDb, 1)).toBe('48.6')
  })

  it('counts background photons per gate and their QBER', () => {
    const bg = (t, nm, k) => backgroundPerGate({ radiance: SKY[t][nm], nm, rRx: 0.6, ...FILTERS[k] })
    expect(f(bg('day', 850, 'wide'), 1)).toBe('11.4')
    expect(f(bg('day', 850, 'narrow') * 1e3, 2)).toBe('7.60')
    expect(f(bg('day', 1550, 'narrow') * 1e3, 2)).toBe('1.39')
    expect(f(bg('night', 850, 'wide') * 1e4, 2)).toBe('2.28')
    // narrow is 25 × 15 × 4 = 1500 times darker than wide
    expect(f(bg('day', 850, 'wide') / bg('day', 850, 'narrow'), 0)).toBe('1500')
    const S = 0.5 * 10 ** -1.5
    expect(f(S * 100, 2)).toBe('1.58')
    expect(f(qberWith(S, bg('night', 850, 'wide')) * 100, 2)).toBe('1.70')
    expect(f(qberWith(S, bg('day', 850, 'wide')) * 100, 1)).toBe('49.9')
    expect(f(qberWith(S, bg('day', 850, 'narrow')) * 100, 1)).toBe('16.9')
    expect(f(qberWith(S, bg('day', 1550, 'narrow')) * 100, 2)).toBe('4.95')
  })
})

describe('satellites', () => {
  it('has the slant range of a 500 km orbit', () => {
    expect(slantRange(90, 500)).toBeCloseTo(500, 9)
    expect(Math.round(slantRange(45, 500))).toBe(683)
    expect(Math.round(slantRange(30, 500))).toBe(909)
    expect(Math.round(slantRange(20, 500))).toBe(1193)
    expect(Math.round(slantRange(10, 500))).toBe(1695)
    expect(f(airLossDb(0.5, 30), 2)).toBe('1.00')
  })

  it('budgets the downlink and the uplink', () => {
    const at = (e, dir) => satelliteBudget(e, dir)
    expect(f(at(90, 'down').w, 2)).toBe('2.50')
    expect(f(at(90, 'down').totalDb, 1)).toBe('10.1')
    expect(f(at(90, 'up').totalDb, 1)).toBe('23.2')
    expect(f(at(20, 'down').totalDb, 1)).toBe('18.4')
    expect(f(at(20, 'up').totalDb, 1)).toBe('33.8')
    expect(f(at(10, 'down').totalDb, 1)).toBe('22.9')
    expect(f(at(10, 'up').totalDb, 1)).toBe('40.6')
    expect(SAT.h).toBe(500)
  })

  it('splits the uplink penalty into aperture and turbulence', () => {
    const p90 = uplinkPenalty(90)
    expect(f(p90.apertureDb, 1)).toBe('12.0')
    expect(f(p90.turbulenceDb, 1)).toBe('1.2')
    expect(f(p90.totalDb, 1)).toBe('13.0')
    const p10 = uplinkPenalty(10)
    expect(f(p10.turbulenceDb, 1)).toBe('5.7')
    expect(f(p10.totalDb, 1)).toBe('17.7')
    // far field: the two parts add up to the whole
    expect(p10.apertureDb + p10.turbulenceDb).toBeCloseTo(p10.totalDb, 1)
  })
})
