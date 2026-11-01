import { describe, it, expect } from 'vitest'
import {
  METALS, RHO_CU, relaxationTime, conductivity, mobility, driftSpeed, hallCoefficient, classicalSpeed,
  meanFreePath, LORENZ_CLASSICAL, LORENZ_SOMMERFELD, drudeTrace, fermiGas, fermiEnergy, dos3d, dosShape,
  fermiDirac, heatCapacitySommerfeld, filledGrid, kpF, kpBands, kpGaps, kpWavevector, kpDispersion,
  foldedFree, KP_DEFAULT, nfeAtK, nfeBands, nfeGap, blochState, blochRatio, NFE_DEFAULT, tbEnergy,
  tbBandwidth, tbEffectiveMass, tbFilling, tbVerdict, TB_DEFAULT, GAPS, kT, intrinsicFactor, intrinsicRatio,
  C_E,
} from './electrons.js'

describe('Drude', () => {
  it('gets copper\'s relaxation time, mobility and drift speed from its resistivity', () => {
    const tau = relaxationTime(RHO_CU, METALS.Cu.n)
    expect(tau).toBeCloseTo(2.494e-14, 16)
    // σ built back from τ is 1/ρ.
    expect(conductivity(METALS.Cu.n, tau) * RHO_CU).toBeCloseTo(1, 12)
    expect(mobility(tau) * 1e4).toBeCloseTo(43.86, 2)
    expect(driftSpeed(1e6, METALS.Cu.n)).toBeCloseTo(7.369e-5, 8)
  })

  it('gives negative Hall coefficients that scale as 1/n', () => {
    expect(hallCoefficient(METALS.Cu.n)).toBeCloseTo(-7.369e-11, 14)
    expect(hallCoefficient(METALS.Na.n)).toBeCloseTo(-2.355e-10, 13)
    expect(hallCoefficient(METALS.Al.n)).toBeLessThan(0)
  })

  it('puts the classical mean free path at a few atoms and the Lorenz numbers in the ratio 2π²/9', () => {
    const tau = relaxationTime(RHO_CU, METALS.Cu.n)
    expect(classicalSpeed(300)).toBeCloseTo(1.168e5, -2)
    expect(meanFreePath(classicalSpeed(300), tau) * 1e9).toBeCloseTo(2.91, 2)
    expect(LORENZ_CLASSICAL).toBeCloseTo(1.114e-8, 10)
    expect(LORENZ_SOMMERFELD).toBeCloseTo(2.443e-8, 10)
    expect(LORENZ_SOMMERFELD / LORENZ_CLASSICAL).toBeCloseTo((2 * Math.PI * Math.PI) / 9, 12)
  })

  it('averages a drift of eEτ/m over a long run, and resets the velocity at every collision', () => {
    expect(Math.abs(drudeTrace(1, 40000, 10).mean - 1)).toBeLessThan(0.03)
    const run = drudeTrace(1)
    expect(run.collisions).toHaveLength(8)
    expect(run.mean).toBeCloseTo(1.33, 2)
    expect(drudeTrace(2).mean).toBeCloseTo(0.61, 2)
    for (const c of run.collisions) {
      const after = run.points.find((p) => p[0] >= c)
      expect(after[1]).toBeLessThan(0.05)
    }
  })
})

describe('the free electron gas', () => {
  it('gives copper kF 13.6 per nm, EF 7.03 eV, vF 1.57e6 m/s, TF 81,600 K', () => {
    const g = fermiGas(METALS.Cu.n)
    expect(g.kF * 1e-9).toBeCloseTo(13.59, 2)
    expect(g.EF).toBeCloseTo(7.033, 3)
    expect(g.vF).toBeCloseTo(1.573e6, -3)
    expect(Math.round(g.TF / 100) * 100).toBe(81600)
    expect(fermiEnergy(METALS.Na.n)).toBeCloseTo(3.24, 2)
    expect(fermiEnergy(METALS.Al.n)).toBeCloseTo(11.67, 2)
  })

  it('scales EF as n to the 2/3', () => {
    const ratio = fermiEnergy(METALS.Al.n) / fermiEnergy(METALS.Cu.n)
    expect(ratio).toBeCloseTo((METALS.Al.n / METALS.Cu.n) ** (2 / 3), 10)
  })

  it('has g(EF) = 3n/(2EF), and the density of states integrates to n', () => {
    const n = METALS.Cu.n
    const EF = fermiEnergy(n)
    expect(dos3d(EF) / ((1.5 * n) / EF)).toBeCloseTo(1, 10)
    let total = 0
    const N = 20000
    for (let i = 0; i < N; i += 1) total += dos3d((EF * (i + 0.5)) / N) * (EF / N)
    expect(total / n).toBeCloseTo(1, 4)
    expect(dosShape(4, 3)).toBeCloseTo(2, 12)
    expect(dosShape(4, 2)).toBe(1)
    expect(dosShape(4, 1)).toBeCloseTo(0.5, 12)
  })

  it('occupies a state one kT above EF at 0.269 and 0.1 eV below EF at 0.980, at 300 K', () => {
    const EF = fermiEnergy(METALS.Cu.n)
    expect(fermiDirac(EF + kT(300), EF, 300)).toBeCloseTo(0.2689, 4)
    expect(fermiDirac(EF - 0.1, EF, 300)).toBeCloseTo(0.9795, 4)
    expect(fermiDirac(EF - 1, EF, 0)).toBe(1)
    expect(fermiDirac(EF + 1, EF, 0)).toBe(0)
    expect(kT(300)).toBeCloseTo(0.02585, 5)
  })

  it('puts the electron heat capacity of copper at 300 K 83 times below Drude', () => {
    const TF = fermiGas(METALS.Cu.n).TF
    expect(heatCapacitySommerfeld(300, TF)).toBeCloseTo(0.01814, 5)
    expect(1.5 / heatCapacitySommerfeld(300, TF)).toBeCloseTo(82.7, 1)
    expect(meanFreePath(fermiGas(METALS.Cu.n).vF, relaxationTime(RHO_CU, METALS.Cu.n)) * 1e9).toBeCloseTo(39.2, 1)
  })

  it('fills 49 grid points inside a disc of radius 4', () => {
    expect(filledGrid(4).filter((p) => p.filled)).toHaveLength(49)
    expect(filledGrid(2).filter((p) => p.filled)).toHaveLength(13)
  })
})

describe('Kronig-Penney', () => {
  it('reduces to the free electron when the barriers vanish', () => {
    const p = { V0: 0, b: 0.4, c: 0.1 }
    for (const E of [0.3, 1.2, 4.7]) expect(kpF(E, p)).toBeCloseTo(Math.cos(Math.sqrt(E / C_E) * 0.5), 10)
    const bands = kpBands(p, 9)
    expect(bands).toHaveLength(1)
    expect(bands[0].open).toBe(true)
  })

  it('is continuous at the barrier top', () => {
    const p = KP_DEFAULT
    expect(kpF(p.V0 - 1e-7, p)).toBeCloseTo(kpF(p.V0, p), 4)
    expect(kpF(p.V0 + 1e-7, p)).toBeCloseTo(kpF(p.V0, p), 4)
  })

  it('gives the default crystal band 1 from 0.612 to 1.552 eV and gaps of 1.318 and 1.280 eV', () => {
    const bands = kpBands(KP_DEFAULT, 14)
    expect(bands[0].bottom).toBeCloseTo(0.6124, 3)
    expect(bands[0].top).toBeCloseTo(1.5521, 3)
    expect(bands[1].bottom).toBeCloseTo(2.8704, 3)
    expect(bands[1].top).toBeCloseTo(6.1988, 3)
    const gaps = kpGaps(bands)
    expect(gaps[0].width).toBeCloseTo(1.3183, 3)
    expect(gaps[1].width).toBeCloseTo(1.2801, 3)
    // |F| = 1 exactly at every edge.
    for (const b of bands.filter((x) => !x.open)) {
      expect(Math.abs(kpF(b.bottom, KP_DEFAULT))).toBeCloseTo(1, 6)
      expect(Math.abs(kpF(b.top, KP_DEFAULT))).toBeCloseTo(1, 6)
    }
  })

  it('allows 1 eV with ka = 97.9° and forbids 2 eV', () => {
    expect(kpF(1, KP_DEFAULT)).toBeCloseTo(-0.137, 3)
    expect(kpWavevector(1, KP_DEFAULT)).toBeCloseTo(3.4165, 3)
    expect((kpWavevector(1, KP_DEFAULT) * 0.5 * 180) / Math.PI).toBeCloseTo(97.88, 2)
    expect(kpF(2, KP_DEFAULT)).toBeCloseTo(-1.2366, 3)
    expect(kpWavevector(2, KP_DEFAULT)).toBeNull()
  })

  it('widens gap 1 and narrows band 1 as V0 rises, and narrows band 1 as barriers widen', () => {
    const at = (V0, c = 0.1) => {
      const bands = kpBands({ V0, b: 0.5 - c, c }, 9)
      return { width: bands[0].top - bands[0].bottom, gap: kpGaps(bands)[0].width, bands }
    }
    expect(at(1).gap).toBeCloseTo(0.363, 3)
    expect(at(1).width).toBeCloseTo(1.330, 3)
    expect(at(2).gap).toBeCloseTo(0.703, 3)
    expect(at(4).width).toBeCloseTo(0.940, 3)
    expect(at(8).gap).toBeCloseTo(2.311, 3)
    expect(at(8).width).toBeCloseTo(0.623, 3)
    const wide = at(4, 0.2)
    expect(wide.bands[0].bottom).toBeCloseTo(1.162, 3)
    expect(wide.bands[0].top).toBeCloseTo(1.833, 3)
    expect(wide.width).toBeCloseTo(0.671, 3)
  })

  it('draws dispersion points that solve cos ka = F(E)', () => {
    const curves = kpDispersion(KP_DEFAULT, 9)
    for (const [k, E] of curves[0]) expect(Math.cos(k * 0.5)).toBeCloseTo(kpF(E, KP_DEFAULT), 6)
    expect(C_E * (Math.PI / 0.5) ** 2).toBeCloseTo(1.504, 3)
    expect(foldedFree(Math.PI / 0.5, 0, 0.5)).toBeCloseTo(foldedFree(Math.PI / 0.5, 1, 0.5), 10)
  })
})

describe('nearly free electrons and Bloch states', () => {
  it('opens a gap close to 2U at the zone edge', () => {
    expect(nfeGap(NFE_DEFAULT)).toBeCloseTo(0.5996, 4)
    expect(nfeGap({ U: 0.1, a: 0.5 })).toBeCloseTo(0.2000, 4)
    expect(nfeGap({ U: 0.6, a: 0.5 })).toBeCloseTo(1.1970, 4)
  })

  it('shifts the free parabola only at second order away from the zone edge', () => {
    const { U, a } = NFE_DEFAULT
    const k = (0.5 * Math.PI) / a
    const G = (2 * Math.PI) / a
    const E0 = C_E * k * k
    const second = (U * U) / (E0 - C_E * (k - G) ** 2) + (U * U) / (E0 - C_E * (k + G) ** 2)
    const E = nfeAtK(k, NFE_DEFAULT).values[0]
    expect(E - E0).toBeCloseTo(second, 2)
    expect(Math.abs(E - E0)).toBeLessThan(0.05)
    expect(nfeBands(NFE_DEFAULT, 2, 10)[0]).toHaveLength(11)
  })

  it('obeys Bloch\'s theorem: ψ(x + a)/ψ(x) is e^(ika) at every x', () => {
    for (const frac of [0.25, 0.5, 0.8]) {
      const k = (frac * Math.PI) / NFE_DEFAULT.a
      for (const x of [0.03, 0.13, 0.41]) {
        const [re, im] = blochRatio(k, NFE_DEFAULT, x)
        expect(re).toBeCloseTo(Math.cos(k * NFE_DEFAULT.a), 9)
        expect(im).toBeCloseTo(Math.sin(k * NFE_DEFAULT.a), 9)
      }
    }
    // |ψ|² repeats every cell.
    const { prob } = blochState(1.3, NFE_DEFAULT, { cells: 2, samples: 200 })
    for (let i = 0; i <= 100; i += 10) expect(prob[i][1]).toBeCloseTo(prob[i + 100][1], 9)
  })
})

describe('tight binding and filling', () => {
  it('gives a band 4t wide with effective mass C/(ta²)', () => {
    expect(tbBandwidth(1)).toBe(4)
    expect(tbEnergy(0, TB_DEFAULT)).toBe(-2)
    expect(tbEnergy(Math.PI / 0.3, TB_DEFAULT)).toBeCloseTo(2, 12)
    expect(tbEffectiveMass(1, 0.3)).toBeCloseTo(0.4233, 4)
    expect(tbEffectiveMass(0.5, 0.3)).toBeCloseTo(0.8467, 4)
    // The curvature at the bottom matches ħ²/m*: E ≈ −2t + t a² k².
    const h = 1e-3
    const curv = (tbEnergy(h, TB_DEFAULT) - 2 * tbEnergy(0, TB_DEFAULT) + tbEnergy(-h, TB_DEFAULT)) / (h * h)
    expect((2 * C_E) / curv).toBeCloseTo(tbEffectiveMass(1, 0.3), 5)
  })

  it('half fills the band at one electron per atom and fills it at two', () => {
    expect(tbFilling(1, TB_DEFAULT).EF).toBeCloseTo(0, 12)
    expect(tbFilling(0.5, TB_DEFAULT).EF).toBeCloseTo(-Math.SQRT2, 12)
    expect(tbFilling(1.5, TB_DEFAULT).EF).toBeCloseTo(Math.SQRT2, 12)
    expect(tbFilling(2, TB_DEFAULT).full).toBe(true)
    expect(tbVerdict(1)).toBe('Partly filled band: metal')
    expect(tbVerdict(2)).toBe('Full band: insulator')
  })

  it('gives the intrinsic factors of germanium, silicon, gallium arsenide and diamond at 300 K', () => {
    expect(intrinsicFactor(GAPS.Ge.Eg, 300)).toBeCloseTo(2.859e-6, 9)
    expect(intrinsicFactor(GAPS.Si.Eg, 300) / 1e-10).toBeCloseTo(3.912, 3)
    expect(intrinsicFactor(GAPS.GaAs.Eg, 300) / 1e-12).toBeCloseTo(1.182, 3)
    expect(intrinsicFactor(GAPS.C.Eg, 300) / 1e-47).toBeCloseTo(6.339, 3)
    expect(intrinsicFactor(GAPS.Si.Eg, 300) / intrinsicFactor(GAPS.GaAs.Eg, 300)).toBeCloseTo(331, 0)
    expect(intrinsicRatio(GAPS.Si.Eg, 300, 350)).toBeCloseTo(27.8, 1)
  })
})
