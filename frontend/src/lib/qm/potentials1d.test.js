import { describe, it, expect } from 'vitest'
import {
  C_E, H_EV_FS, cOf, ME, wellEnergy, wellPsi, wellOverlap, wellProbability, simpson, sloshPeriod, sloshMeanX,
  sloshDensity, z0Of, boundCount, finiteWellRoots, finiteWellStates, finiteWellPsi, outsideProbability, stepRT,
  barrierT, barrierTThick, barrierWave, transparentEnergy, gridWellEnergy, solveGrid, kappaOf,
} from './potentials1d.js'

const close = (a, b, d = 6) => expect(a).toBeCloseTo(b, d)

describe('constants', () => {
  it('ħ²/2m is 0.0381 eV·nm² for an electron and h is 4.136 eV·fs', () => {
    expect(C_E).toBeCloseTo(0.0380998, 6)
    expect(H_EV_FS).toBeCloseTo(4.135668, 5)
    close(cOf(1836.15267343 * ME), C_E / 1836.15267343, 9)
  })
})

describe('the infinite well', () => {
  it('has energies n² E1 and orthonormal sine states', () => {
    close(wellEnergy(1, 1), Math.PI ** 2 * C_E)
    close(wellEnergy(3, 1), 9 * wellEnergy(1, 1))
    close(wellEnergy(1, 2), wellEnergy(1, 1) / 4)
    close(wellOverlap(1, 1, 1), 1)
    close(wellOverlap(2, 3, 1), 0)
    close(wellOverlap(1, 2, 1.7), 0)
    expect(wellPsi(2, 0.5, 1)).toBeCloseTo(0, 12)
  })

  it('agrees with the probability integrated by hand', () => {
    // ∫ 2 sin²(πx) over (1/3, 2/3) = 1/3 + sin(2π/3)/π ... in closed form.
    const exact = 1 / 3 + (Math.sin((4 * Math.PI) / 3) - Math.sin((2 * Math.PI) / 3)) / (-2 * Math.PI)
    close(wellProbability(1, 1 / 3, 2 / 3, 1), exact)
  })

  it('the superposition sloshes with period h/(E2 − E1), and ⟨x⟩ matches the density', () => {
    close(sloshPeriod(1), H_EV_FS / (3 * wellEnergy(1, 1)))
    for (const t of [0, 0.7, 1.9]) {
      close(sloshMeanX(t, 1), simpson((x) => x * sloshDensity(x, t, 1), 0, 1), 5)
      close(simpson((x) => sloshDensity(x, t, 1), 0, 1), 1, 6)
    }
  })
})

describe('the finite well', () => {
  it('counts one state per π/2 begun, and always at least one', () => {
    expect(boundCount(0.01)).toBe(1)
    expect(boundCount(Math.PI / 2 - 1e-6)).toBe(1)
    expect(boundCount(Math.PI / 2 + 1e-6)).toBe(2)
    expect(finiteWellRoots(z0Of(1, 0.5))).toHaveLength(2)
  })

  it('roots satisfy the matching conditions', () => {
    const z0 = z0Of(10, 0.5)
    finiteWellRoots(z0).forEach((z, j) => {
      const rhs = Math.sqrt((z0 / z) ** 2 - 1)
      const lhs = j % 2 === 0 ? Math.tan(z) : -1 / Math.tan(z)
      expect(Math.abs(lhs - rhs)).toBeLessThan(1e-8)
    })
  })

  it('states are normalised, continuous with a continuous slope at the wall', () => {
    for (const st of finiteWellStates(2, 0.5)) {
      close(simpson((x) => finiteWellPsi(st, x, 0.5) ** 2, -6, 6, 20000), 1, 5)
      const a = 0.5
      const e = 1e-7
      close(finiteWellPsi(st, a - e, a), finiteWellPsi(st, a + e, a), 5)
      const slopeIn = (finiteWellPsi(st, a - e, a) - finiteWellPsi(st, a - 2e-4, a)) / (2e-4 - e)
      const slopeOut = (finiteWellPsi(st, a + 2e-4, a) - finiteWellPsi(st, a + e, a)) / (2e-4 - e)
      expect(Math.abs(slopeIn - slopeOut) / Math.abs(slopeIn)).toBeLessThan(0.01)
      close(outsideProbability(st, a), 2 * simpson((x) => finiteWellPsi(st, x, a) ** 2, a, 8, 20000), 5)
    }
  })

  it('approaches the infinite well as it deepens', () => {
    const deep = finiteWellStates(1000, 0.5)[0].E
    expect(deep).toBeLessThan(wellEnergy(1, 1))
    expect(deep / wellEnergy(1, 1)).toBeGreaterThan(0.95)
  })
})

describe('scattering', () => {
  it('the step conserves probability', () => {
    for (const e of [1.1, 2, 5]) {
      const { R, T } = stepRT(e, 1)
      close(R + T, 1, 12)
    }
    expect(stepRT(0.5, 1)).toEqual({ R: 1, T: 0 })
  })

  it('the barrier: closed form, transfer matrix and the E = V0 limit agree', () => {
    for (const [E, V0, w] of [[1, 2, 0.5], [0.3, 1, 0.8], [3, 2, 0.5], [2.4, 2, 1.1]]) {
      const wave = barrierWave(E, V0, w)
      close(wave.T, barrierT(E, V0, w), 9)
      close(wave.R + wave.T, 1, 9)
      close(wave.density(w + 0.3), wave.T, 9)
    }
    close(barrierT(2, 2, 0.5), (barrierT(2 - 1e-6, 2, 0.5) + barrierT(2 + 1e-6, 2, 0.5)) / 2, 6)
    close(barrierT(transparentEnergy(1, 2, 0.5), 2, 0.5), 1, 9)
  })

  it('the thick form converges to the exact one as κw grows', () => {
    const r = (w) => barrierTThick(1, 2, w) / barrierT(1, 2, w)
    expect(Math.abs(r(1) - 1)).toBeLessThan(1e-3)
    expect(Math.abs(r(0.25) - 1)).toBeGreaterThan(0.1)
    close(kappaOf(2, 1), Math.sqrt(1 / C_E))
  })
})

describe('the grid solver', () => {
  it('reproduces the exact grid energies of the box', () => {
    const g = solveGrid(() => 0, 0, 1, 30, 3)
    g.forEach((s, i) => close(s.E, gridWellEnergy(i + 1, 1, 30), 8))
  })

  it('has an error that falls as h²', () => {
    const err = (N) => Math.abs(gridWellEnergy(1, 1, N) / wellEnergy(1, 1) - 1)
    const ratio = err(49) / err(99)
    expect(ratio).toBeGreaterThan(3.9)
    expect(ratio).toBeLessThan(4.1)
  })

  it('returns normalised eigenvectors that solve Hψ = Eψ', () => {
    const [s] = solveGrid((x) => (Math.abs(x) < 0.5 ? 0 : 1), -2, 2, 300, 1)
    const h = s.xs[1] - s.xs[0]
    close(s.psi.reduce((a, x) => a + x * x, 0) * h, 1, 9)
    const i = 150
    const V = (x) => (Math.abs(x) < 0.5 ? 0 : 1)
    const Hpsi = (-C_E * (s.psi[i + 1] - 2 * s.psi[i] + s.psi[i - 1])) / (h * h) + V(s.xs[i]) * s.psi[i]
    close(Hpsi, s.E * s.psi[i], 6)
  })
})
