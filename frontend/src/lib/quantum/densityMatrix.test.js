import { describe, expect, it } from 'vitest'
import {
  KETS, PAIRS, ketKron, ketFromAngles, mixEnsemble, rhoFromBloch, blochOf, blochLength, densityOf,
  probabilityOf, spectrum, isState, partialTrace, schmidt, schmidtPair, krausOf, CHANNEL_IDS,
  applyKraus, tracePreservingError, fidelity, fidelityToPure, helstrom, traceDistance, purity,
  shannon, binaryEntropy, vonNeumann, holevo, maxDiff, trace,
} from './densityMatrix.js'
import { applyChannel } from '../../components/chapters/figures/noise.js'
import { binaryEntropy as netBinaryEntropy } from '../../components/chapters/figures/quantumNetworking.js'

const close = (a, b, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(tol)
const closeVec = (a, b, tol = 1e-9) => { close(a.x, b.x, tol); close(a.y, b.y, tol); close(a.z, b.z, tol) }

describe('states and the Bloch vector', () => {
  it('turns a Bloch vector into ρ and back', () => {
    const r = { x: 0.3, y: -0.4, z: 0.5 }
    closeVec(blochOf(rhoFromBloch(r)), r)
  })

  it('gives purity (1 + |r|²)/2, the number noise_model teaches', () => {
    const r = { x: 0, y: 0, z: 0.6 }
    close(purity(rhoFromBloch(r)), 0.68)
    close(purity(rhoFromBloch({ x: 0, y: 0, z: 0 })), 0.5)
  })

  it('makes one ρ from two different ensembles', () => {
    const zOne = mixEnsemble([{ p: 0.5, psi: KETS['|0>'] }, { p: 0.5, psi: KETS['|1>'] }])
    const plusMinus = mixEnsemble([{ p: 0.5, psi: KETS['|+>'] }, { p: 0.5, psi: KETS['|->'] }])
    expect(maxDiff(zOne, plusMinus)).toBeLessThan(1e-12)
  })

  it('reads probabilities as ⟨φ|ρ|φ⟩', () => {
    const rho = mixEnsemble([{ p: 0.75, psi: KETS['|0>'] }, { p: 0.25, psi: KETS['|+>'] }])
    close(probabilityOf(rho, KETS['|0>']), 0.75 + 0.25 * 0.5)
  })

  it('has eigenvalues (1 ± |r|)/2', () => {
    const ev = spectrum(rhoFromBloch({ x: 0.36, y: 0, z: 0.48 }))
    close(ev[0], 0.8)
    close(ev[1], 0.2)
  })

  it('spots a matrix that is not a state', () => {
    expect(isState(rhoFromBloch({ x: 0, y: 0, z: 0.9 }))).toBe(true)
    expect(isState(rhoFromBloch({ x: 0.9, y: 0, z: 0.9 }))).toBe(false)
  })
})

describe('the partial trace', () => {
  it('leaves each half of Φ+ maximally mixed', () => {
    const rho = densityOf(PAIRS['Φ+'])
    expect(maxDiff(partialTrace(rho, 'A'), rhoFromBloch({ x: 0, y: 0, z: 0 }))).toBeLessThan(1e-12)
    expect(maxDiff(partialTrace(rho, 'B'), rhoFromBloch({ x: 0, y: 0, z: 0 }))).toBeLessThan(1e-12)
  })

  it('keeps A as the left factor: |1⟩|+⟩ leaves A in |1⟩ and B in |+⟩', () => {
    const rho = densityOf(ketKron(KETS['|1>'], KETS['|+>']))
    closeVec(blochOf(partialTrace(rho, 'A')), { x: 0, y: 0, z: -1 })
    closeVec(blochOf(partialTrace(rho, 'B')), { x: 1, y: 0, z: 0 })
  })

  it('gives Schmidt coefficients cos(θ/2) and sin(θ/2)', () => {
    const [a, b] = schmidt(schmidtPair(Math.PI / 3))
    close(a, Math.cos(Math.PI / 6))
    close(b, Math.sin(Math.PI / 6))
  })
})

describe('channels', () => {
  it('every Kraus set keeps the trace: Σ K†K = I', () => {
    for (const ch of CHANNEL_IDS) for (const p of [0, 0.2, 0.7, 1]) expect(tracePreservingError(krausOf(ch, p))).toBeLessThan(1e-12)
  })

  it('reproduces the Bloch rules of noise_model for all four channels', () => {
    const r = { x: 0.4, y: -0.5, z: 0.6 }
    for (const ch of CHANNEL_IDS) {
      for (const p of [0.1, 0.35, 0.8]) {
        closeVec(blochOf(applyKraus(rhoFromBloch(r), krausOf(ch, p))), applyChannel(ch, p, r), 1e-12)
      }
    }
  })

  it('takes |1⟩ to |0⟩ under full amplitude damping', () => {
    closeVec(blochOf(applyKraus(densityOf(KETS['|1>']), krausOf('amp_damping', 1))), { x: 0, y: 0, z: 1 })
  })
})

describe('distances', () => {
  it('Uhlmann fidelity reduces to the squared overlap on pure states', () => {
    const a = ketFromAngles(0.7, 0.3)
    const b = ketFromAngles(1.9, -1.1)
    close(fidelity(densityOf(a), densityOf(b)), fidelityToPure(densityOf(a), b), 1e-9)
  })

  it('matches the qubit formula Tr ρσ + 2√(det ρ det σ) for mixed states', () => {
    const r = { x: 0.3, y: 0.1, z: 0.5 }
    const s = { x: -0.2, y: 0.4, z: 0.1 }
    const det = (v) => (1 - blochLength(v) ** 2) / 4
    const expected = (1 + r.x * s.x + r.y * s.y + r.z * s.z) / 2 + 2 * Math.sqrt(det(r) * det(s))
    close(fidelity(rhoFromBloch(r), rhoFromBloch(s)), expected, 1e-9)
  })

  it('|0⟩ against |+⟩: D = 0.707, best guess 0.854, along the axis between them', () => {
    const h = helstrom(densityOf(KETS['|0>']), densityOf(KETS['|+>']))
    close(h.distance, Math.SQRT1_2)
    close(h.success, 0.5 * (1 + Math.SQRT1_2))
    closeVec(h.axis, { x: -Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }, 1e-9)
  })

  it('for qubits, D is half the distance between Bloch vectors', () => {
    const r = { x: 0.3, y: 0.1, z: 0.5 }
    const s = { x: -0.2, y: 0.4, z: 0.1 }
    close(traceDistance(rhoFromBloch(r), rhoFromBloch(s)), Math.hypot(r.x - s.x, r.y - s.y, r.z - s.z) / 2)
  })

  it('a channel never brings states further apart, and depolarizing shrinks D by 1 − p', () => {
    const a = densityOf(KETS['|0>'])
    const b = densityOf(KETS['|+>'])
    for (const ch of CHANNEL_IDS) {
      const K = krausOf(ch, 0.3)
      expect(traceDistance(applyKraus(a, K), applyKraus(b, K))).toBeLessThanOrEqual(traceDistance(a, b) + 1e-12)
    }
    const K = krausOf('depolarizing', 0.3)
    close(traceDistance(applyKraus(a, K), applyKraus(b, K)), 0.7 * Math.SQRT1_2)
  })
})

describe('entropy', () => {
  it('agrees with the networking chapter on h(p), and h(0.25) = 0.811', () => {
    for (const p of [0.05, 0.25, 0.5, 0.9]) close(binaryEntropy(p), netBinaryEntropy(p))
    close(binaryEntropy(0.25), 0.811278, 1e-6)
  })

  it('is 0 for a pure state and 1 bit for I/2', () => {
    close(vonNeumann(densityOf(KETS['|+>'])), 0)
    close(vonNeumann(rhoFromBloch({ x: 0, y: 0, z: 0 })), 1)
  })

  it('for a qubit, S = h((1 + |r|)/2)', () => {
    const r = { x: 0.36, y: 0, z: 0.48 }
    close(vonNeumann(rhoFromBloch(r)), binaryEntropy(0.8))
  })

  it('gives both halves of a pure pair the same entropy, 1 bit for Φ+', () => {
    const psi = schmidtPair(1.1)
    const rho = densityOf(psi)
    close(vonNeumann(partialTrace(rho, 'A')), vonNeumann(partialTrace(rho, 'B')))
    close(vonNeumann(partialTrace(densityOf(PAIRS['Φ+']), 'A')), 1)
    close(vonNeumann(densityOf(PAIRS['Φ+'])), 0)
  })

  it('Holevo: orthogonal states carry 1 bit, |0⟩ and |+⟩ carry h(0.854) = 0.601', () => {
    close(holevo([{ p: 0.5, rho: densityOf(KETS['|0>']) }, { p: 0.5, rho: densityOf(KETS['|1>']) }]), 1)
    const chi = holevo([{ p: 0.5, rho: densityOf(KETS['|0>']) }, { p: 0.5, rho: densityOf(KETS['|+>']) }])
    close(chi, binaryEntropy(0.5 * (1 + Math.SQRT1_2)))
    close(chi, 0.600876, 1e-6)
  })

  it('Shannon entropy of a fair four-sided die is 2 bits', () => {
    close(shannon([0.25, 0.25, 0.25, 0.25]), 2)
  })

  it('keeps every mixture at trace 1', () => {
    close(trace(mixEnsemble([{ p: 2, psi: KETS['|0>'] }, { p: 1, psi: KETS['|+i>'] }])), 1)
  })
})
