/**
 * The capacity module, checked two ways: the closed forms against density
 * matrices built and evolved by lib/quantum/densityMatrix.js (the same code
 * the quantum_channels and quantum_entropy lessons use), and the numbers the
 * chapter quotes.
 */
import { describe, it, expect } from 'vitest'
import {
  h, shannon, bscCapacity, bscMutual, blochOut, holevoOf, BASIS_PAIR, bestPairHolevo, holevoCapacity, onCircle,
  depolarizingPaulis, hashingBound, hashingZero, dampingCoherent, dampingQ, erasureEntropies, quantumCapacity,
  assistedCapacity, capacities, transmission, plob, plobSmall, DEPOLARIZING_CLONING_P, CHANNEL_IDS, dampingHolevo,
} from './capacity.js'
import {
  krausOf, applyKraus, rhoFromBloch, blochOf, holevo, vonNeumann, partialTrace, applyToA, mutualInformation, densityOf,
} from '../quantum/densityMatrix.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const KRAUS = { depolarizing: 'depolarizing', dephasing: 'phase_flip', amp_damping: 'amp_damping' }

/** √(1 − q)|00⟩ + √q|11⟩: a purification of diag(1 − q, q). */
const purified = (q) => densityOf([[Math.sqrt(1 - q), 0], [0, 0], [0, 0], [Math.sqrt(q), 0]])

describe('entropies and the classical channel', () => {
  it('h is the binary entropy and the BSC capacity is 1 − h(f)', () => {
    close(h(0.5), 1)
    close(h(0), 0)
    close(shannon([0.25, 0.25, 0.25, 0.25]), 2)
    expect(h(0.1)).toBeCloseTo(0.469, 3)
    expect(bscCapacity(0.1)).toBeCloseTo(0.531, 3)
    close(bscMutual(0.1, 0.5), bscCapacity(0.1))
    expect(bscMutual(0.1, 0.3)).toBeLessThan(bscCapacity(0.1))
  })
})

describe('the channels agree with densityMatrix.js', () => {
  it('blochOut matches the Kraus form for every qubit channel', () => {
    const r = { x: 0.3, y: -0.4, z: 0.5 }
    for (const ch of ['depolarizing', 'dephasing', 'amp_damping']) {
      for (const p of [0.1, 0.35, 0.8]) {
        const got = blochOut(ch, p, r)
        const want = blochOf(applyKraus(rhoFromBloch(r), krausOf(KRAUS[ch], p)))
        close(got.x, want.x)
        close(got.y, want.y)
        close(got.z, want.z)
      }
    }
  })

  it('holevoOf matches the Holevo quantity of the evolved ensemble', () => {
    const ens = [{ w: 0.3, r: onCircle(0.4) }, { w: 0.7, r: onCircle(-2) }]
    for (const ch of ['depolarizing', 'dephasing', 'amp_damping']) {
      const p = 0.27
      const out = ens.map((e) => ({ p: e.w, rho: applyKraus(rhoFromBloch(e.r), krausOf(KRAUS[ch], p)) }))
      close(holevoOf(ch, p, ens), holevo(out))
    }
  })

  it('the coherent information formulas match a purification evolved on one side', () => {
    const ic = (ch, p, q) => {
      const out = applyToA(purified(q), krausOf(KRAUS[ch], p))
      return vonNeumann(partialTrace(out, 'A')) - vonNeumann(out)
    }
    close(ic('dephasing', 0.1, 0.5), 1 - h(0.1))
    close(ic('depolarizing', 0.2, 0.5), hashingBound(depolarizingPaulis(0.2)))
    for (const [g, q] of [[0.2, 0.45], [0.1, 0.3], [0.4, 0.6]]) close(ic('amp_damping', g, q), dampingCoherent(g, q))
  })

  it('the assisted capacities are I(A:B) for the best input', () => {
    const iab = (ch, p, q) => mutualInformation(applyToA(purified(q), krausOf(KRAUS[ch], p)))
    close(iab('dephasing', 0.1, 0.5), assistedCapacity('dephasing', 0.1))
    close(iab('depolarizing', 0.2, 0.5), assistedCapacity('depolarizing', 0.2))
    // Amplitude damping: the module maximises over q; no q beats it.
    for (const q of [0.3, 0.45, 0.5, 0.55]) expect(iab('amp_damping', 0.2, q)).toBeLessThanOrEqual(assistedCapacity('amp_damping', 0.2) + 1e-9)
  })
})

describe('classical capacity χ', () => {
  it('closed forms equal the numerical search over pairs of input states', () => {
    for (const p of [0.1, 0.2, 0.5]) {
      expect(bestPairHolevo('depolarizing', p).chi).toBeCloseTo(holevoCapacity('depolarizing', p), 6)
      expect(bestPairHolevo('dephasing', p).chi).toBeCloseTo(1, 6)
      expect(bestPairHolevo('erasure', p).chi).toBeCloseTo(1 - p, 6)
    }
  })

  it('depolarising p = 0.2 gives 0.531, the BSC at f = 0.1; |0⟩ and |+⟩ give only 0.286', () => {
    close(holevoCapacity('depolarizing', 0.2), bscCapacity(0.1))
    expect(holevoCapacity('depolarizing', 0.2)).toBeCloseTo(0.531, 3)
    close(holevoOf('depolarizing', 0.2, BASIS_PAIR), holevoCapacity('depolarizing', 0.2))
    const zPlus = [{ w: 0.5, r: { x: 0, y: 0, z: 1 } }, { w: 0.5, r: { x: 1, y: 0, z: 0 } }]
    expect(holevoOf('depolarizing', 0.2, zPlus)).toBeCloseTo(0.286, 3)
  })

  it('amplitude damping γ = 0.5: χ = 0.472 from a symmetric pair at 79°, against 0.311 from |0⟩ and |1⟩', () => {
    const best = bestPairHolevo('amp_damping', 0.5)
    expect(best.chi).toBeCloseTo(0.472, 3)
    expect(Math.abs(best.theta1 * 180 / Math.PI)).toBeCloseTo(78.9, 1)
    expect(best.theta1).toBeCloseTo(-best.theta2, 4)
    expect(best.w).toBeCloseTo(0.5, 4)
    expect(holevoOf('amp_damping', 0.5, BASIS_PAIR)).toBeCloseTo(0.311, 3)
    expect(holevoCapacity('amp_damping', 0.2)).toBeCloseTo(0.732, 3)
    expect(dampingHolevo(0.5).theta * 180 / Math.PI).toBeCloseTo(78.9, 1)
  })

  it('for amplitude damping the one-dimensional symmetric search finds the full search optimum', () => {
    for (const g of [0.05, 0.2, 0.5, 0.8]) {
      expect(holevoCapacity('amp_damping', g)).toBeCloseTo(bestPairHolevo('amp_damping', g).chi, 6)
    }
  })
})

describe('quantum capacity Q', () => {
  it('erasure ε = 0.25: S(B) 1.561, S(E) 1.061, I_c 0.5 = 1 − 2ε', () => {
    const e = erasureEntropies(0.25)
    expect(e.SB).toBeCloseTo(1.561, 3)
    expect(e.SE).toBeCloseTo(1.061, 3)
    close(e.Ic, 0.5)
    close(quantumCapacity('erasure', 0.25).value, 0.5)
    close(quantumCapacity('erasure', 0.5).value, 0)
    close(quantumCapacity('erasure', 0.7).value, 0)
  })

  it('dephasing p = 0.1 gives 0.531; amplitude damping γ = 0.2 gives 0.506 at q = 0.449 and 0 from γ = ½', () => {
    expect(quantumCapacity('dephasing', 0.1).value).toBeCloseTo(0.531, 3)
    const d = dampingQ(0.2)
    expect(d.value).toBeCloseTo(0.506, 3)
    expect(d.q).toBeCloseTo(0.449, 3)
    expect(quantumCapacity('amp_damping', 0.5).value).toBe(0)
    expect(quantumCapacity('amp_damping', 0.49).value).toBeGreaterThan(0)
  })

  it('depolarising: hashing 0.152 at p = 0.2, zero near 0.252, and Q = 0 from p = 1/3', () => {
    const q = quantumCapacity('depolarizing', 0.2)
    expect(q.value).toBeCloseTo(0.152, 3)
    expect(q.exact).toBe(false)
    expect(hashingZero()).toBeCloseTo(0.252, 3)
    expect(quantumCapacity('depolarizing', 0.3)).toEqual({ value: 0, exact: false })
    expect(quantumCapacity('depolarizing', DEPOLARIZING_CLONING_P)).toEqual({ value: 0, exact: true })
    // The output Bloch vector is shrunk to 2/3, which the best cloner can produce.
    close(blochOut('depolarizing', 1 / 3, { x: 0, y: 0, z: 1 }).z, 2 / 3)
  })
})

describe('entanglement-assisted C_E', () => {
  it('noiseless is 2 bits per use; depolarising p = 0.2 gives 1.152; erasure ε = 0.25 gives 1.5', () => {
    for (const ch of CHANNEL_IDS) close(assistedCapacity(ch, 0), 2)
    expect(assistedCapacity('depolarizing', 0.2)).toBeCloseTo(1.152, 3)
    close(assistedCapacity('erasure', 0.25), 1.5)
    close(assistedCapacity('dephasing', 0.1), 2 - h(0.1))
  })

  it('C_E ≥ C ≥ Q for every channel at every strength', () => {
    for (const ch of CHANNEL_IDS) {
      for (let p = 0; p <= 1.0001; p += 0.05) {
        const pp = ch === 'dephasing' ? Math.min(p, 0.5) : p
        const r = capacities(ch, pp)
        expect(r.CE).toBeGreaterThanOrEqual(r.C - 1e-9)
        expect(r.C).toBeGreaterThanOrEqual(r.Q - 1e-9)
      }
    }
  })
})

describe('loss and the repeaterless bound', () => {
  it('0.2 dB/km: η 0.1 at 50 km, 0.01 at 100 km; the bound 0.0145 and 1.44 × 10⁻⁴', () => {
    close(transmission(50), 0.1)
    close(transmission(100), 0.01)
    expect(plob(transmission(100))).toBeCloseTo(0.0145, 4)
    expect(plob(transmission(200)) * 1e4).toBeCloseTo(1.443, 3)
    expect(plob(transmission(300)) * 1e6).toBeCloseTo(1.443, 3)
    expect(plob(0.5)).toBeCloseTo(1, 9)
    expect(plobSmall(1e-6) / plob(1e-6)).toBeCloseTo(1, 5)
    // At 1000 km η = 1e-20 and the bound must not round to zero.
    expect(plob(transmission(1000))).toBeGreaterThan(0)
  })
})
