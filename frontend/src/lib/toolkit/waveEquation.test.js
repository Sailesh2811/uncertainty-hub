import { describe, it, expect } from 'vitest'
import {
  STRING, stringSpeed, modeFrequency, modeWavelength, modeOmega, modeShape, modeNodes, dalembert, oddPeriodic,
  bump, splitCentres, pluckShape, pluckCoefficient, pluckCoefficients, sineCoefficient, modeSum, energyShares,
  pluckEnergyShare, lightSpeed, bFromE, intensity, fieldFromIntensity, speedInMedium, malus, cpwEffective,
  SILICON_EPS, halfWaveFrequency, halfWaveLength, freeSpectralRange, cavityModeNumber, boxEnergy,
  M_ELECTRON, EV, C_LIGHT, deg,
} from './waveEquation.js'

const { T, mu, L } = STRING
const c = stringSpeed(T, mu)

describe('the string', () => {
  it('90 N on 1 g/m gives 300 m/s, and 0.6 m gives 250, 500, 750 Hz', () => {
    expect(c).toBeCloseTo(300, 9)
    expect([1, 2, 3].map((n) => modeFrequency(n, c, L))).toEqual([250, 500, 750].map((f) => expect.closeTo(f, 9)))
    expect(modeWavelength(1, L)).toBeCloseTo(1.2, 12)
    expect(modeWavelength(3, L)).toBeCloseTo(0.4, 12)
    expect(modeOmega(1, c, L)).toBeCloseTo(2 * Math.PI * 250, 9)
  })

  it('four times the tension doubles the speed and the pitch; twice gives √2', () => {
    expect(modeFrequency(1, stringSpeed(4 * T, mu), L)).toBeCloseTo(500, 9)
    expect(modeFrequency(1, stringSpeed(2 * T, mu), L)).toBeCloseTo(353.55, 2)
  })

  it('mode n has n − 1 interior nodes at kL/n, where its shape is zero', () => {
    expect(modeNodes(1, L)).toEqual([])
    expect(modeNodes(3, L).map((x) => x.toFixed(2))).toEqual(['0.20', '0.40'])
    for (const x of modeNodes(4, L)) expect(Math.abs(modeShape(4, x, L))).toBeLessThan(1e-12)
  })
})

describe("d'Alembert", () => {
  it('a released bump splits into two halves moving at ±c', () => {
    const f = bump(0.3, 0.05, 1)
    expect(dalembert(f, 0.3, 0, 300)).toBeCloseTo(1, 12)
    const [a, b] = splitCentres(0.3, 300, 0.0005)
    expect(a).toBeCloseTo(0.15, 12)
    expect(b).toBeCloseTo(0.45, 12)
    expect(dalembert(f, 0.15, 0.0005, 300)).toBeCloseTo(0.5, 12)
    expect(dalembert(f, 0.45, 0.0005, 300)).toBeCloseTo(0.5, 12)
    expect(dalembert(f, 0.3, 0.0005, 300)).toBeCloseTo(0, 12)
  })

  it('the odd extension keeps the ends of a fixed string still', () => {
    const f = pluckShape(0.2, L)
    for (const t of [0, 0.0003, 0.0011]) {
      expect(dalembert(f, 0, t, c, L)).toBeCloseTo(0, 12)
      expect(dalembert(f, L, t, c, L)).toBeCloseTo(0, 12)
    }
    expect(oddPeriodic(f, L)(-0.1)).toBeCloseTo(-f(0.1), 12)
  })

  it("agrees with the mode sum: two pictures of one solution", () => {
    const f = pluckShape(0.2, L)
    const b = pluckCoefficients(400, 0.2, L)
    for (const [x, t] of [[0.1, 0.0004], [0.33, 0.0013], [0.5, 0.0021]]) {
      expect(modeSum(b, x, t, c, L)).toBeCloseTo(dalembert(f, x, t, c, L), 2)
    }
  })
})

describe('Fourier sine series', () => {
  it('a middle pluck has b1 = 8/π², no even modes, b3 = −8/9π²', () => {
    const b = pluckCoefficients(5, L / 2, L)
    expect(b[0]).toBeCloseTo(8 / Math.PI ** 2, 12)
    expect(b[0]).toBeCloseTo(0.811, 3)
    expect(b[1]).toBe(0)
    expect(b[3]).toBe(0)
    expect(b[2]).toBeCloseTo(-0.090, 3)
    expect(b[4]).toBeCloseTo(0.032, 3)
  })

  it('a pluck at a quarter removes mode 4 and every fourth mode', () => {
    const b = pluckCoefficients(8, L / 4, L)
    expect(b[3]).toBe(0)
    expect(b[7]).toBe(0)
    expect(b[0]).toBeCloseTo(0.764, 3)
    expect(b[1]).toBeCloseTo(0.270, 3)
  })

  it('the closed form matches the integral', () => {
    for (const a of [0.1, 0.3, 0.45]) {
      for (const n of [1, 2, 5]) {
        expect(sineCoefficient(pluckShape(a, L), n, L, 6000)).toBeCloseTo(pluckCoefficient(n, a, L), 6)
      }
    }
  })

  it('the middle of a middle pluck: 0.811, 0.901, 0.960, 0.986 with 1, 3, 10, 30 modes; inverted at half a period', () => {
    const at = (N, t = 0) => modeSum(pluckCoefficients(N, L / 2, L), L / 2, t, c, L)
    expect([1, 3, 10, 30].map((N) => at(N).toFixed(3))).toEqual(['0.811', '0.901', '0.960', '0.986'])
    expect(at(30, 1 / 500)).toBeCloseTo(-at(30), 12)
  })

  it('energy shares: 0.811 in mode 1 for a middle pluck, 0.540 at a quarter, 0.215 at a tenth', () => {
    expect(pluckEnergyShare(1, L / 2, L)).toBeCloseTo(0.811, 3)
    expect(pluckEnergyShare(1, L / 4, L)).toBeCloseTo(0.540, 3)
    expect(pluckEnergyShare(1, L / 10, L)).toBeCloseTo(0.215, 3)
    const shares = energyShares(pluckCoefficients(4000, L / 4, L))
    expect(shares[0]).toBeCloseTo(pluckEnergyShare(1, L / 4, L), 3)
  })
})

describe('electromagnetic waves', () => {
  it('1/√(μ0 ε0) is the speed of light', () => {
    expect(lightSpeed() / C_LIGHT).toBeCloseTo(1, 9)
  })

  it('100 V/m gives B0 = 0.334 µT and 13.3 W/m²', () => {
    expect(bFromE(100) * 1e6).toBeCloseTo(0.334, 3)
    expect(intensity(100)).toBeCloseTo(13.27, 2)
    expect(fieldFromIntensity(intensity(100))).toBeCloseTo(100, 9)
    expect(fieldFromIntensity(1000)).toBeCloseTo(868, 0)
  })

  it("Malus: a polariser at 60° passes a quarter", () => {
    expect(malus(deg(60))).toBeCloseTo(0.25, 12)
    expect(malus(deg(90))).toBeCloseTo(0, 12)
  })
})

describe('resonators and the box', () => {
  it('a 10 mm line on silicon: ε_eff 6.35, 5.95 GHz, 11.90 GHz; 7 GHz needs 8.50 mm', () => {
    const e = cpwEffective(SILICON_EPS)
    expect(e).toBeCloseTo(6.35, 12)
    expect(halfWaveFrequency(1, 0.01, e) / 1e9).toBeCloseTo(5.95, 2)
    expect(halfWaveFrequency(2, 0.01, e) / 1e9).toBeCloseTo(11.90, 2)
    expect(halfWaveLength(7e9, e) * 1e3).toBeCloseTo(8.50, 2)
    expect(halfWaveFrequency(1, 0.01, 1) / 1e9).toBeCloseTo(14.99, 2)
    expect(speedInMedium(e) / 1e8).toBeCloseTo(1.19, 2)
  })

  it('a 1 cm optical cavity: modes 14.99 GHz apart, about mode 12,903 at 1550 nm', () => {
    expect(freeSpectralRange(0.01) / 1e9).toBeCloseTo(14.99, 2)
    expect(Math.round(cavityModeNumber(0.01, 1550e-9))).toBe(12903)
  })

  it('an electron in a 1 nm box: 0.376 eV, then 1.50 eV, growing as n²', () => {
    expect(boxEnergy(1, M_ELECTRON, 1e-9) / EV).toBeCloseTo(0.376, 3)
    expect(boxEnergy(2, M_ELECTRON, 1e-9) / EV).toBeCloseTo(1.504, 3)
  })
})
