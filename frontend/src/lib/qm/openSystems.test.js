import { describe, it, expect } from 'vitest'
import {
  angular, deg, rhoOf, blochOfRho, STARTS, purityOfBloch, excitedOf, coherenceOf, relaxedPurity,
  entangleWithEnvironment, coherenceAfter, coherenceSmallAngle, lindbladParts, qubitModel, t2Of, tphiOf,
  freeDecay, evolve, blochEquations, steadyState, steadyExcited, ramseyP1, ramseySimulated, t2Star,
  ramseyEnvelope, echoEnvelope, measureT1, fitDecay, fitExperiments, grid, excitedPopulation, purity,
} from './openSystems.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)

describe('states', () => {
  it('round-trips a Bloch vector through ρ, and reads purity, population and coherence', () => {
    const r = { x: 0.3, y: -0.4, z: 0.5 }
    const back = blochOfRho(rhoOf(r))
    close(back.x, 0.3)
    close(back.y, -0.4)
    close(back.z, 0.5)
    close(purityOfBloch(r), purity(rhoOf(r)))
    close(excitedOf(STARTS.one.bloch), 1)
    close(coherenceOf(STARTS.plus.bloch), 0.5)
  })
})

describe('the environment picture', () => {
  it('multiplies the coherence of |+⟩ by the overlap cos θ', () => {
    for (const d of [0, 30, 60, 90]) {
      const e = entangleWithEnvironment(deg(d))
      close(e.coherence, 0.5 * Math.cos(deg(d)))
      close(e.purity, (1 + Math.cos(deg(d)) ** 2) / 2)
    }
  })

  it('many weak kicks decay exponentially in their number', () => {
    close(coherenceAfter(1, deg(60)), entangleWithEnvironment(deg(60)).coherence)
    expect(Math.abs(coherenceAfter(100, deg(10)) - coherenceSmallAngle(100, deg(10)))).toBeLessThan(0.002)
  })
})

describe('the master equation', () => {
  it('is trace preserving and keeps ρ Hermitian', () => {
    const model = qubitModel({ T1: 30, Tphi: 50, omega: 0.4, delta: 0.2, pth: 0.1 })
    const d = lindbladParts(rhoOf({ x: 0.2, y: 0.5, z: -0.3 }), model).total
    close(d[0][0][0] + d[1][1][0], 0)
    close(d[0][1][0], d[1][0][0])
    close(d[0][1][1], -d[1][0][1])
  })

  it('relaxes |1⟩ at Γ1: the jump fills ρ00, the no-jump term drains ρ11', () => {
    const p = lindbladParts(rhoOf(STARTS.one.bloch), qubitModel({ T1: 50 }))
    close(p.jump[0][0][0], 0.02)
    close(p.noJump[1][1][0], -0.02)
    close(p.total[1][1][0], -0.02)
  })

  it('damps the coherence of |+⟩ at 1/T2 = 1/(2T1) + 1/Tφ', () => {
    const d = lindbladParts(rhoOf(STARTS.plus.bloch), qubitModel({ T1: 50, Tphi: 100 })).total
    close(d[0][1][0], -0.5 / t2Of(50, 100))
  })

  it('RK4 agrees with the closed form with no drive', () => {
    const opts = { T1: 50, Tphi: 100, delta: angular(0.05) }
    for (const start of [STARTS.plus.bloch, STARTS.one.bloch, { x: 0.6, y: 0.3, z: -0.5 }]) {
      const run = evolve(start, qubitModel(opts), 100, 0.05, 2000)
      const end = run[run.length - 1].r
      const exact = freeDecay(start, 100, opts)
      for (const k of ['x', 'y', 'z']) expect(Math.abs(end[k] - exact[k])).toBeLessThan(1e-7)
    }
  })

  it('relaxes to the thermal state when the environment is warm', () => {
    const r = steadyState(qubitModel({ T1: 50, pth: 0.2 }))
    close(excitedOf(r), 0.2)
    const end = evolve(STARTS.one.bloch, qubitModel({ T1: 50, pth: 0.2 }), 1000, 0.5, 2000)
    expect(Math.abs(excitedOf(end[end.length - 1].r) - 0.2)).toBeLessThan(1e-6)
  })
})

describe('T1, T2 and Tφ', () => {
  it('combines the rates and inverts them', () => {
    close(t2Of(100, 200), 100)
    close(t2Of(100, Infinity), 200)
    close(tphiOf(80, 100), 800 / 3)
    expect(tphiOf(100, 200)).toBe(Infinity)
  })

  it('a relaxed qubit has the purity of its populations', () => {
    const r = freeDecay(STARTS.one.bloch, 50, { T1: 50 })
    close(purityOfBloch(r), relaxedPurity(50, 50))
  })
})

describe('the Bloch equations and the steady state', () => {
  it('reads M and b off the master equation', () => {
    const { M, b } = blochEquations(qubitModel({ T1: 50, Tphi: 100 }))
    close(M[0][0], -1 / t2Of(50, 100))
    close(M[2][2], -1 / 50)
    close(b[2], 1 / 50)
  })

  it('matches the textbook steady excited population', () => {
    for (const s of [
      { T1: 10, omega: 0.1 },
      { T1: 10, Tphi: 20, omega: 0.3, delta: 0.1 },
      { T1: 40, Tphi: 15, omega: 2, delta: -0.7 },
    ]) {
      close(excitedOf(steadyState(qubitModel(s))), steadyExcited(s))
    }
    expect(steadyExcited({ T1: 10, omega: 100 })).toBeCloseTo(0.5, 3)
  })
})

describe('measuring T1 and T2', () => {
  it('the Ramsey formula is the sequence run on the model', () => {
    for (const t of [0, 5, 12, 30]) {
      close(ramseySimulated(t, { T1: 30, Tphi: tphiOf(30, 40), delta: angular(0.1) }), ramseyP1(t, { T2: 40, delta: angular(0.1) }))
    }
  })

  it('T2* is where the Ramsey envelope reaches 1/e, and the echo removes the spread', () => {
    const s = t2Star(40, angular(0.01))
    close(ramseyEnvelope(s, 40, angular(0.01)), Math.exp(-1))
    expect(s).toBeLessThan(40)
    close(t2Star(40, 0), 40)
    close(echoEnvelope(40, 40), Math.exp(-1))
  })

  it('a fit to noiseless data returns the true time', () => {
    const pts = grid(20, 5).map((t) => ({ t, y: Math.exp(-t / 37) }))
    close(fitDecay(pts).tau, 37, 6)
  })

  it('a fit to shots lands near the true time, nearer with more shots', () => {
    const few = fitExperiments({ T1: 50, Tphi: 100, shots: 50, seed: 1 })
    const many = fitExperiments({ T1: 50, Tphi: 100, shots: 5000, seed: 1 })
    expect(Math.abs(many.t1Fit.tau - 50)).toBeLessThan(Math.abs(few.t1Fit.tau - 50))
    expect(Math.abs(many.t2Fit.tau - 50)).toBeLessThan(Math.abs(few.t2Fit.tau - 50))
    expect(Math.abs(many.t1Fit.tau - 50)).toBeLessThan(1)
    expect(measureT1({ T1: 50, times: [0], shots: 100, seed: 3 })[0].y).toBe(1)
  })

  it('reuses the thermal population of Statistics and Noise', () => {
    expect(excitedPopulation(5e9, 0.05)).toBeCloseTo(0.00817, 5)
  })
})
