import { describe, expect, it } from 'vitest'
import {
  boys0, integrals, h2Terms, energyAt, optimalTheta, parameterShift, exactGradient,
  paulis, noiseFactor, noisyEnergy, energyStderr, sampleEnergy, descend, spsa,
  dissociation, CHEMICAL_ACCURACY,
} from './h2Vqe.js'

// A small seeded generator so the sampled tests are reproducible.
function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

const EQ = 0.7414 // the experimental bond length of H2, in angstrom

describe('the STO-3G integrals', () => {
  it('matches the textbook values at R = 1.4 bohr', () => {
    // Szabo and Ostlund, chapter 3: the worked H2 example.
    const { S, T, V, ERI } = integrals(1.4)
    expect(S[0][0]).toBeCloseTo(1, 6)
    expect(S[0][1]).toBeCloseTo(0.6593, 4)
    expect(T[0][0]).toBeCloseTo(0.7600, 4)
    expect(T[0][1]).toBeCloseTo(0.2365, 4)
    expect(ERI[0]).toBeCloseTo(0.7746, 4)                 // (11|11)
    expect(ERI[0b0011]).toBeCloseTo(0.5697, 4)            // (11|22)
    expect(ERI[0b0101]).toBeCloseTo(0.2970, 4)            // (12|12)
  })

  it('has a Boys function that is 1 at 0 and falls off', () => {
    expect(boys0(0)).toBe(1)
    expect(boys0(1e-15)).toBe(1)
    expect(boys0(1)).toBeCloseTo(0.7468241, 5)
    expect(boys0(4)).toBeCloseTo(0.4410407, 6)
  })
})

describe('the H2 Hamiltonian', () => {
  it('reproduces the energies and the code track’s coefficients at equilibrium', () => {
    const t = h2Terms(EQ)
    // Computed with the same formulas in Python, and the literature values.
    expect(t.hf).toBeCloseTo(-1.116684, 5)
    expect(t.exact).toBeCloseTo(-1.137270, 5)
    expect(t.gI).toBeCloseTo(-0.328717, 5)
    expect(t.gZ).toBeCloseTo(-0.787967, 5)
    expect(t.gX).toBeCloseTo(0.181289, 5)
    expect(t.overlap).toBeCloseTo(0.65896, 4)   // 0.7414 A is a shade past 1.4 bohr
    // Correlation energy: what Hartree-Fock misses, about 20.6 mHa.
    expect(t.correlation * 1000).toBeCloseTo(20.586, 2)
  })

  it('is a 2x2 matrix whose lower eigenvalue is the ground state', () => {
    for (const R of [0.4, 0.7414, 1.5, 2.5]) {
      const t = h2Terms(R)
      expect(t.gI).toBeCloseTo((t.a + t.b) / 2, 12)
      expect(t.gZ).toBeCloseTo((t.a - t.b) / 2, 12)
      expect(t.gX).toBe(t.K)
      // Diagonalise [[a, K], [K, b]] by hand and compare.
      const disc = Math.sqrt(((t.a - t.b) / 2) ** 2 + t.K ** 2)
      expect(t.exact).toBeCloseTo((t.a + t.b) / 2 - disc, 12)
      expect(t.exact).toBeLessThan(t.hf)
    }
  })

  it('binds: the energy has a minimum near the real bond length', () => {
    const curve = dissociation(0.4, 1.4, 0.02)
    const best = curve.reduce((m, p) => (p.exact < m.exact ? p : m))
    expect(best.R).toBeGreaterThan(0.70)
    expect(best.R).toBeLessThan(0.76)
    expect(best.exact).toBeCloseTo(-1.1373, 3)
  })

  it('grows the correlation energy as the bond stretches, which is where Hartree-Fock fails', () => {
    const near = h2Terms(0.7414).correlation
    const far = h2Terms(2.5).correlation
    expect(near * 1000).toBeCloseTo(20.6, 0)
    expect(far).toBeGreaterThan(10 * near)
  })
})

describe('the ansatz', () => {
  const t = h2Terms(EQ)

  it('starts at Hartree-Fock and reaches the exact ground state', () => {
    expect(energyAt(t, 0)).toBeCloseTo(t.hf, 12)
    const best = optimalTheta(t)
    expect(best).toBeCloseTo(-0.2261, 3)
    expect(energyAt(t, best)).toBeCloseTo(t.exact, 12)
  })

  it('never goes below the ground state, whatever the angle', () => {
    for (let theta = -Math.PI; theta <= Math.PI; theta += 0.01) {
      expect(energyAt(t, theta)).toBeGreaterThanOrEqual(t.exact - 1e-12)
    }
  })

  it('has an exact parameter-shift gradient', () => {
    for (const theta of [-1.2, -0.2261, 0, 0.7, 2.5]) {
      expect(parameterShift(t, theta)).toBeCloseTo(exactGradient(t, theta), 12)
    }
    expect(Math.abs(parameterShift(t, optimalTheta(t)))).toBeLessThan(1e-12)
  })

  it('reads the two Pauli terms off the state', () => {
    expect(paulis(0)).toEqual({ z: 1, x: 0 })
    const { z, x } = paulis(0.7)
    expect(z ** 2 + x ** 2).toBeCloseTo(1, 12)
  })
})

describe('shots and noise', () => {
  const t = h2Terms(EQ)
  const best = optimalTheta(t)

  it('biases the energy up toward the identity term, and leaves the best angle alone', () => {
    const device = { depolarizing: 0.1, readout: 0.02 }
    const f = noiseFactor(device)
    expect(f).toBeCloseTo(0.9 * 0.96, 12)
    const noisy = noisyEnergy(t, best, device)
    expect(noisy).toBeGreaterThan(t.exact)          // still an upper bound
    expect(noisy).toBeCloseTo(t.gI + f * (t.exact - t.gI), 12)
    // The minimum of the noisy curve is at the same angle.
    let bestNoisy = -Math.PI
    for (let th = -Math.PI; th <= Math.PI; th += 0.0005) {
      if (noisyEnergy(t, th, device) < noisyEnergy(t, bestNoisy, device)) bestNoisy = th
    }
    expect(bestNoisy).toBeCloseTo(best, 2)
  })

  it('has a standard error that falls as 1/sqrt(shots)', () => {
    const a = energyStderr(t, best, 1000)
    const b = energyStderr(t, best, 4000)
    expect(a / b).toBeCloseTo(2, 1)
    // Sampling agrees with the predicted spread.
    const rng = mulberry32(5)
    const draws = Array.from({ length: 400 }, () => sampleEnergy(t, best, 1000, {}, rng))
    const mean = draws.reduce((s, v) => s + v, 0) / draws.length
    const sd = Math.sqrt(draws.reduce((s, v) => s + (v - mean) ** 2, 0) / draws.length)
    expect(mean).toBeCloseTo(t.exact, 2)
    expect(sd).toBeCloseTo(a, 2)
  })

  it('needs enough shots for chemical accuracy', () => {
    expect(energyStderr(t, best, 100)).toBeGreaterThan(CHEMICAL_ACCURACY)
    expect(energyStderr(t, best, 200000)).toBeLessThan(CHEMICAL_ACCURACY)
  })
})

describe('optimisers', () => {
  const t = h2Terms(EQ)

  it('descends to the exact ground state from Hartree-Fock', () => {
    const run = descend(t, 0)
    expect(run.energy).toBeCloseTo(t.exact, 9)
    expect(run.trace[0].energy).toBeCloseTo(t.hf, 12)
    expect(run.trace.length).toBeGreaterThan(2)
    expect(run.evaluations).toBe(2 * (run.trace.length - 1))
  })

  it('gets SPSA close on sampled energies, without ever seeing the exact one', () => {
    const run = spsa(t, 0, { steps: 80, shots: 2000, rng: mulberry32(7) })
    expect(Math.abs(run.energy - t.exact)).toBeLessThan(2e-3)
    expect(run.shotsUsed).toBe(run.evaluations * 2000)
  })

  it('still finds the right angle on a noisy device, though the energy is biased', () => {
    const device = { depolarizing: 0.05, readout: 0.02 }
    const run = spsa(t, 0, { steps: 80, shots: 4000, device, rng: mulberry32(11) })
    expect(Math.abs(run.theta - optimalTheta(t))).toBeLessThan(0.15)
    expect(run.noisyEnergy).toBeGreaterThan(t.exact + 5e-3)
  })
})
