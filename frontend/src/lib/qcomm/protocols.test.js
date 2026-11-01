import { describe, it, expect } from 'vitest'
import {
  h, fibre, lossDb, overlap, usdSuccess, coherentOverlap, b92Outcomes, b92Conclusive, b92Qber,
  usdThreshold, usdInvisible, coherentB92, simulateB92, simulateCOW, simulateDPS, dpsDetector, dpsBits,
  dpsAttackQber, dpsCollision, dpsRate, cowRate, b92Rate, bb84Rate, rateAt, reach, bestMu, GYS,
} from './protocols.js'
import { optimalMu, transmittance } from '../quantum/qkdPipeline.js'

const f = (v, d) => v.toFixed(d)

describe('B92', () => {
  it('has the overlap, USD limit and conclusive fraction of two states 45° apart', () => {
    expect(f(overlap(45), 3)).toBe('0.707')
    expect(f(usdSuccess(overlap(45)), 3)).toBe('0.293')
    expect(f(b92Conclusive(45), 3)).toBe('0.250')
    expect(f(b92Conclusive(22.5), 4)).toBe('0.0732')
    expect(f(b92Conclusive(60), 3)).toBe('0.375')
    // Orthogonal states: every photon conclusive, and USD always succeeds.
    expect(b92Conclusive(90)).toBeCloseTo(0.5, 12)
    expect(usdSuccess(overlap(90))).toBeCloseTo(1, 12)
  })

  it('turns a misalignment of 3.3% into a larger QBER', () => {
    const o = b92Outcomes(45, 0.033)
    expect(f(o.right, 3)).toBe('0.250')
    expect(f(o.wrong, 4)).toBe('0.0165')
    expect(f(b92Qber(45, 0.033), 3)).toBe('0.062')
    expect(f(b92Qber(22.5, 0.033), 3)).toBe('0.163')
    expect(f(b92Qber(60, 0.033), 3)).toBe('0.043')
    expect(b92Qber(45, 0)).toBe(0)
  })

  it('finds where the USD attack hides in fibre loss', () => {
    const t = usdThreshold(45)
    expect([f(t.transmittance, 3), f(t.db, 2), f(t.km, 1)]).toEqual(['0.293', '5.33', '25.4'])
    expect(f(usdThreshold(22.5).km, 1)).toBe('53.3')
    expect(f(usdThreshold(60).km, 1)).toBe('14.3')
    expect(usdInvisible(45, 20)).toBe(false)
    expect(usdInvisible(45, 30)).toBe(true)
    expect(f(lossDb(fibre(20)), 1)).toBe('4.2')
    expect([Math.round(10000 * fibre(20)), Math.round(10000 * fibre(30)), Math.round(10000 * usdSuccess(overlap(45)))]).toEqual([3802, 2344, 2929])
  })

  it('loses to USD at every distance with weak coherent pulses', () => {
    expect(coherentOverlap(0.1)).toBeCloseTo(Math.exp(-0.2), 12)
    const c = coherentB92(0.1, 1)
    expect([f(c.eve, 3), f(c.bob, 4)]).toEqual(['0.181', '0.0952'])
    for (const eta of [1, 0.5, 0.1]) expect(coherentB92(0.1, eta).eve).toBeGreaterThan(coherentB92(0.1, eta).bob)
  })

  it('runs the seeded B92 bench the lab quotes', () => {
    const honest = simulateB92({ n: 10000, eta: fibre(20), ed: 0.033, seed: 11 })
    expect([honest.received, honest.conclusive, f(honest.qber, 3), honest.eveKnows]).toEqual([3842, 1042, '0.052', 0])
    const eve = simulateB92({ n: 10000, eve: true, ed: 0.033, seed: 11 })
    expect([eve.received, eve.conclusive, f(eve.qber, 3), eve.eveKnows]).toEqual([2915, 802, '0.062', 802])
    const ideal = simulateB92({ n: 10000, eta: 1, ed: 0, seed: 11 })
    expect([ideal.conclusive, ideal.errors]).toEqual([2514, 0])
  })
})

describe('COW', () => {
  it('keeps the data QBER near 1% while the visibility falls under attack', () => {
    const base = { n: 300000, mu: 0.5, eta: 0.2, ed: 0.01, seed: 5 }
    const rows = [0, 0.25, 0.5, 1].map((attack) => simulateCOW({ ...base, attack }))
    expect(rows.map((r) => r.dataClicks)).toEqual([23232, 19732, 16321, 9384])
    expect(rows.map((r) => f(100 * r.qber, 2))).toEqual(['0.93', '0.96', '0.99', '0.96'])
    expect(rows.map((r) => f(r.visibility, 3))).toEqual(['0.970', '0.767', '0.562', '0.024'])
  })
})

describe('DPS', () => {
  it('reads one bit per neighbouring pair', () => {
    expect(dpsDetector(0, 0)).toBe('D1')
    expect(dpsDetector(0, Math.PI)).toBe('D2')
    const P = Math.PI
    expect(dpsBits([0, P, P, 0, 0, P, 0, 0])).toEqual([1, 0, 1, 0, 1, 1, 0])
    expect(dpsBits([0, P, P, 0])).toEqual([1, 0, 1])
  })

  it('gives intercept and resend a QBER of 25% plus half the misalignment', () => {
    expect(dpsAttackQber(1, 0)).toBe(0.25)
    expect(f(dpsAttackQber(1, 0.01), 3)).toBe('0.255')
    expect(f(dpsAttackQber(0.5, 0.01), 3)).toBe('0.133')
    const base = { n: 200000, mu: 0.2, eta: 0.1, ed: 0.01, seed: 9 }
    const rows = [0, 0.5, 1].map((attack) => simulateDPS({ ...base, attack }))
    expect(rows.map((r) => r.clicks)).toEqual([3965, 3956, 3964])
    expect(rows.map((r) => f(100 * r.qber, 2))).toEqual(['0.98', '13.75', '24.47'])
  })

  it('uses the collision probability of Waks, Takesue and Yamamoto', () => {
    expect(dpsCollision(0)).toBe(0.5)
    expect(f(dpsCollision(0.033), 4)).toBe('0.6773')
    // Beyond E = 1/6 the bracket is held at zero rather than growing again.
    expect(dpsCollision(0.5)).toBe(0.75)
    expect(dpsRate(50, 0.5)).toBe(-Infinity)
  })
})

describe('rates against distance', () => {
  it('matches qkdPipeline for decoy BB84', () => {
    expect(bb84Rate(50, optimalMu(50, true).mu)).toBeCloseTo(optimalMu(50, true).rate, 12)
    expect(rateAt('bb84', 50).rate).toBeCloseTo(optimalMu(50, true).rate, 9)
    expect(f(rateAt('bb84', 50).mu, 2)).toBe('0.48')
  })

  it('pins the rates at 50 km and the reaches the chapter and lab quote', () => {
    const at50 = Object.fromEntries(['bb84', 'dps', 'cow', 'b92'].map((k) => [k, rateAt(k, 50).rate]))
    expect(at50.bb84.toExponential(2)).toBe('2.23e-4')
    expect(at50.dps.toExponential(2)).toBe('7.38e-5')
    expect(at50.cow.toExponential(2)).toBe('3.06e-4')
    expect(at50.b92).toBe(0)
    expect(f(rateAt('dps', 50).mu, 2)).toBe('0.14')
    expect(['bb84', 'dps', 'cow', 'b92'].map((k) => f(reach(k), 0))).toEqual(['142', '95', '160', '25'])
  })

  it('applies the beam splitting leak to COW and the USD cut to B92', () => {
    // At zero distance the fibre loses nothing, so the leak term vanishes.
    expect(cowRate(50, 0.5)).toBeLessThan(cowRate(50, 0.5, GYS, { decoy: 0.1, tapData: 0.9 }) + 1e-12)
    expect(cowRate(0, 0.5)).toBeGreaterThan(cowRate(50, 0.5))
    expect(b92Rate(26)).toBe(0)
    expect(b92Rate(25)).toBeGreaterThan(0)
    // The transmittance the COW worked example quotes at 50 km.
    expect(f(transmittance(50), 4)).toBe('0.0040')
    expect(Math.round(1 / transmittance(50) / 10) * 10).toBe(250)
  })

  it('finds an interior optimum for DPS', () => {
    const best = bestMu((L, m) => dpsRate(L, m), 0, GYS, 0.5)
    expect(best.mu).toBeGreaterThan(0.1)
    expect(best.mu).toBeLessThan(0.2)
    expect(h(0.5)).toBe(1)
  })
})
