import { describe, it, expect } from 'vitest'
import {
  PHI0_E, PHI0_SC, R_K, wrap, windingNumber, limacon, WINDING_POINTS, eulerCharacteristic,
  spinState, overlap, solidAngle, berryPhaseExact, berryPhaseDiscrete, berryDeg, berryDiscreteDeg, spinChern,
  abPhase, ringTransmission, abFieldPeriod,
  sshEnergy, sshGap, sshWinding, sshMatrix, sshOpenSpectrum, sshEdgeEnergies, sshLocalisation, sshEdgeProfile,
  qwzD, qwzGap, qwzChern, qwzStripSpectrum, qwzStripMinEnergy, qwzStripPoints,
  hallResistance, hallConductance,
  kitaevEnergy, kitaevTopological, kitaevBdG, kitaevOpenEnergies, kitaevLowest, kitaevBulkGap,
} from './topology.js'

const deg = Math.PI / 180
const fix = (v, d) => v.toFixed(d)

describe('constants', () => {
  it('h/e, h/2e and the von Klitzing constant', () => {
    expect(fix(PHI0_E * 1e15, 4)).toBe('4.1357')
    expect(fix(PHI0_SC * 1e15, 4)).toBe('2.0678')
    expect(fix(R_K, 3)).toBe('25812.807')
    expect(fix(hallConductance(1) * 1e5, 3)).toBe('3.874')
  })
  it('wrap keeps angles in (−π, π]', () => {
    expect(wrap(3 * Math.PI)).toBeCloseTo(Math.PI)
    expect(wrap(-Math.PI)).toBeCloseTo(Math.PI)
    expect(wrap(0.5)).toBe(0.5)
  })
})

describe('winding numbers', () => {
  it('the limaçon winds 2, 1 and 0 times around its three test points', () => {
    expect(WINDING_POINTS.map((w) => windingNumber(limacon(), w.p))).toEqual([2, 1, 0])
  })
  it('a circle traced backwards winds −1', () => {
    const c = Array.from({ length: 50 }, (_, i) => [Math.cos(-i / 8), Math.sin(-i / 8)])
    expect(windingNumber(c)).toBe(-1)
  })
  it('Euler characteristic: sphere 2, torus 0, two holes −2', () => {
    expect([0, 1, 2].map(eulerCharacteristic)).toEqual([2, 0, -2])
  })
})

describe('Berry phase of a spin-1/2', () => {
  it('states are normalised and the overlap is a complex number', () => {
    const u = spinState(1, 2)
    expect(overlap(u, u)[0]).toBeCloseTo(1)
    expect(overlap(u, u)[1]).toBeCloseTo(0)
  })
  it('γ = −Ω/2: 30° gives −24.1°, 45° −52.7°, 60° −90.0°, 90° −180.0°, 120° −270.0°, 150° −335.9°', () => {
    expect([30, 45, 60, 90, 120, 150].map((d) => fix(berryDeg(d * deg), 1)))
      .toEqual(['-24.1', '-52.7', '-90.0', '-180.0', '-270.0', '-335.9'])
    expect(fix(solidAngle(60 * deg) / Math.PI, 3)).toBe('1.000')
    expect(fix(solidAngle(90 * deg) / Math.PI, 3)).toBe('2.000')
    expect(berryPhaseExact(0)).toBe(-0)
  })
  it('the discrete phase at 60° converges: 3 points −57.3°, 4 −73.7°, 8 −86.4°, 16 −89.1°, 32 −89.8°', () => {
    expect([3, 4, 8, 16, 32].map((N) => fix(berryDiscreteDeg(60 * deg, N), 1)))
      .toEqual(['-57.3', '-73.7', '-86.4', '-89.1', '-89.8'])
  })
  it('on the equator every loop of 3 or more points gives exactly −180°', () => {
    for (const N of [3, 4, 8, 32]) expect(fix(berryDiscreteDeg(90 * deg, N), 1)).toBe('-180.0')
  })
  it('the discrete phase is gauge invariant: a random phase on each state changes nothing', () => {
    const N = 8
    const theta = 50 * deg
    const states = Array.from({ length: N }, (_, j) => {
      const s = spinState(theta, (2 * Math.PI * j) / N)
      const a = 0.7 * j + 0.3 * j * j
      return s.map(([re, im]) => [re * Math.cos(a) - im * Math.sin(a), re * Math.sin(a) + im * Math.cos(a)])
    })
    let p = [1, 0]
    for (let j = 0; j < N; j += 1) {
      const o = overlap(states[j], states[(j + 1) % N])
      p = [p[0] * o[0] - p[1] * o[1], p[0] * o[1] + p[1] * o[0]]
    }
    let g = -Math.atan2(p[1], p[0])
    if (g > 1e-12) g -= 2 * Math.PI
    expect(g).toBeCloseTo(berryPhaseDiscrete(theta, N), 10)
  })
  it('the curvature flux over the whole sphere is one Chern number', () => {
    expect(spinChern()).toBe(1)
  })
})

describe('Aharonov-Bohm', () => {
  it('one flux quantum h/e gives a phase of 2π', () => {
    expect(abPhase(PHI0_E)).toBeCloseTo(2 * Math.PI)
  })
  it('transmission 1, 0.5, 0, 1 at 0, 1/4, 1/2 and 1 flux quantum', () => {
    expect([0, 0.25, 0.5, 1].map((f) => fix(ringTransmission(f), 3))).toEqual(['1.000', '0.500', '0.000', '1.000'])
  })
  it('field period 5.27 mT for r = 0.5 µm, 1.32 mT for 1 µm, 21.1 mT for 0.25 µm; 2.63 mT for h/2e at 0.5 µm', () => {
    expect(fix(abFieldPeriod(0.5e-6) * 1e3, 2)).toBe('5.27')
    expect(fix(abFieldPeriod(1e-6) * 1e3, 2)).toBe('1.32')
    expect(fix(abFieldPeriod(0.25e-6) * 1e3, 1)).toBe('21.1')
    expect(fix(abFieldPeriod(0.5e-6, PHI0_SC) * 1e3, 2)).toBe('2.63')
  })
})

describe('SSH chain', () => {
  it('bands ±|v + w e^{ik}|, gap 2|v − w|', () => {
    expect(sshEnergy(0, 0.5, 1)).toBeCloseTo(1.5)
    expect(sshEnergy(Math.PI, 0.5, 1)).toBeCloseTo(0.5)
    expect(sshGap(0.5, 1)).toBe(1)
  })
  it('winding 1 for v < w, 0 for v > w, undefined at v = w', () => {
    expect([0, 0.25, 0.5, 0.75].map((v) => sshWinding(v, 1))).toEqual([1, 1, 1, 1])
    expect([1.25, 1.5, 2].map((v) => sshWinding(v, 1))).toEqual([0, 0, 0])
    expect(sshWinding(1, 1)).toBeNull()
  })
  it('the open chain matrix has v and w alternating', () => {
    const M = sshMatrix(2, 0.3, 0.9)
    expect([M[0][1], M[1][2], M[2][3]]).toEqual([0.3, 0.9, 0.3])
    expect(sshOpenSpectrum(2, 0.3, 0.9)).toHaveLength(4)
  })
  it('10 cells: smallest |E| 8.94 × 10⁻⁷ at v = 0.25, 7.32 × 10⁻⁴ at 0.5, 0.0249 at 0.75, 0.149 at 1, 0.584 at 1.5', () => {
    const e = (v) => sshEdgeEnergies(10, v, 1)
    expect(fix(e(0.25)[0] * 1e7, 2)).toBe('8.94')
    expect(fix(e(0.5)[0] * 1e4, 2)).toBe('7.32')
    expect(fix(e(0.75)[0], 4)).toBe('0.0249')
    expect(fix(e(1)[0], 3)).toBe('0.149')
    expect(fix(e(1.5)[0], 3)).toBe('0.584')
    expect(fix(e(1.25)[0], 3)).toBe('0.353')
    expect(e(0)[0]).toBeCloseTo(0, 12)
  })
  it('localisation 0.72, 1.44 and 3.48 cells for v/w = 0.25, 0.5, 0.75', () => {
    expect([0.25, 0.5, 0.75].map((v) => fix(sshLocalisation(v, 1), 2))).toEqual(['0.72', '1.44', '3.48'])
  })
  it('the edge state sits on the end A and B sites: 0.375, then 0.094, 0.023, falling by 4 per cell', () => {
    const p = sshEdgeProfile(10, 0.5, 1)
    expect(fix(p[0], 3)).toBe('0.375')
    expect(fix(p[2], 3)).toBe('0.094')
    expect(fix(p[4], 3)).toBe('0.023')
    expect(fix(p[19], 3)).toBe('0.375')
    expect(p[1]).toBeLessThan(1e-5)
    expect(p.slice(0, 10).reduce((a, b) => a + b, 0)).toBeCloseTo(0.5, 3)
  })
})

describe('Qi-Wu-Zhang', () => {
  it('d(k) at k = 0 is (0, 0, m + 2)', () => {
    expect(qwzD(0, 0, 0.5)).toEqual([0, 0, 2.5])
  })
  it('Chern number −1 for −2 < m < 0, +1 for 0 < m < 2, 0 beyond, null where the gap closes', () => {
    const ms = [-3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3]
    expect(ms.map((m) => qwzChern(m))).toEqual([0, 0, null, -1, -1, -1, null, 1, 1, 1, null, 0, 0])
  })
  it('the FHS sum is the same integer on a coarse grid', () => {
    expect(qwzChern(1, 6)).toBe(1)
    expect(qwzChern(-1, 6)).toBe(-1)
  })
  it('bulk gap 2.00 at m = ±1 and ±3, 1.00 at m = ±0.5, ±1.5, ±2.5, 0 at m = 0 and ±2', () => {
    for (const m of [-3, -1, 1, 3]) expect(fix(qwzGap(m), 2)).toBe('2.00')
    for (const m of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]) expect(fix(qwzGap(m), 2)).toBe('1.00')
    for (const m of [-2, 0, 2]) expect(fix(qwzGap(m), 2)).toBe('0.00')
  })
  it('a strip of 12 rows: states at zero energy for m = ±1, smallest 1.049 for m = ±3', () => {
    expect(qwzStripSpectrum(0.3, 1, 12)).toHaveLength(24)
    expect(qwzStripPoints(1, 12)).toHaveLength(41 * 24)
    expect(fix(qwzStripMinEnergy(1, 12), 3)).toBe('0.000')
    expect(fix(qwzStripMinEnergy(-1, 12), 3)).toBe('0.000')
    expect(fix(qwzStripMinEnergy(3, 12), 3)).toBe('1.049')
    expect(fix(qwzStripMinEnergy(-3, 12), 3)).toBe('1.049')
  })
})

describe('quantum Hall', () => {
  it('plateaus 25812.807, 12906.404, 8604.269, 6453.202 Ω', () => {
    expect([1, 2, 3, 4].map((n) => fix(hallResistance(n), 3))).toEqual(['25812.807', '12906.404', '8604.269', '6453.202'])
  })
})

describe('Kitaev chain', () => {
  it('bulk bands and the phase boundary at |μ| = 2t', () => {
    expect(kitaevEnergy(0, 0)).toBeCloseTo(2)
    expect(kitaevTopological(1.9)).toBe(true)
    expect(kitaevTopological(2.5)).toBe(false)
  })
  it('the BdG matrix is symmetric and its spectrum comes in ± pairs', () => {
    const M = kitaevBdG(5, 0.7)
    for (let i = 0; i < 10; i += 1) for (let j = 0; j < 10; j += 1) expect(M[i][j]).toBe(M[j][i])
    expect(kitaevOpenEnergies(5, 0.7)).toHaveLength(5)
  })
  it('bulk gap 2|2 − μ| for t = Δ = 1: 4, 2, 1, 0.2, 1', () => {
    expect([0, 1, 1.5, 1.9, 2.5].map((mu) => fix(kitaevBulkGap(mu), 2))).toEqual(['4.00', '2.00', '1.00', '0.20', '1.00'])
  })
  it('20 sites: lowest energy 0 at μ = 0, 1.4 × 10⁻⁶ at 1, 2.8 × 10⁻³ at 1.5, 0.093 at 1.9, 0.576 at 2.5', () => {
    expect(kitaevLowest(20, 0)).toBeLessThan(1e-12)
    expect(fix(kitaevLowest(20, 1) * 1e6, 1)).toBe('1.4')
    expect(fix(kitaevLowest(20, 1.5) * 1e3, 1)).toBe('2.8')
    expect(fix(kitaevLowest(20, 1.9), 3)).toBe('0.093')
    expect(fix(kitaevLowest(20, 2.5), 3)).toBe('0.576')
  })
})
