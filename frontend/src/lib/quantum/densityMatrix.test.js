import { describe, expect, it } from 'vitest'
import {
  KETS, PAIRS, ketKron, ketFromAngles, mixEnsemble, rhoFromBloch, blochOf, blochLength, densityOf,
  probabilityOf, spectrum, isState, partialTrace, schmidt, schmidtPair, krausOf, CHANNEL_IDS,
  applyKraus, tracePreservingError, fidelity, fidelityToPure, helstrom, traceDistance, purity,
  shannon, binaryEntropy, vonNeumann, holevo, maxDiff, trace,
  blochAffine, krausFromUnitary, dampingUnitary, dephasingUnitary, CNOT, composeKraus, transpose,
  partialTranspose, choi, applyUnitary, withEnvironment,
  successForAxis, fuchsBounds, copiesDistance, averageGateFidelity, randomBloch, seededRng,
  conditionalEntropy, mutualInformation, randomPurePair, accessibleTwoPure, classicalMutualInformation,
  povmTable, TRINE,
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

describe('channels in general (quantum_channels)', () => {
  const r0 = { x: 0.3, y: 0.2, z: -0.5 }

  it('every channel is an affine map of the Bloch vector, r → M r + c', () => {
    for (const id of CHANNEL_IDS) {
      const Ks = krausOf(id, 0.3)
      const { M, c } = blochAffine(Ks)
      const v = [r0.x, r0.y, r0.z]
      const predicted = M.map((row, i) => row.reduce((s, m, j) => s + m * v[j], 0) + [c.x, c.y, c.z][i])
      const actual = blochOf(applyKraus(rhoFromBloch(r0), Ks))
      closeVec(actual, { x: predicted[0], y: predicted[1], z: predicted[2] })
    }
  })

  it('damping at p = 0.36 squashes x and y by 0.8, z by 0.64, and lifts the centre to z = 0.36', () => {
    const { M, c } = blochAffine(krausOf('amp_damping', 0.36))
    close(M[0][0], 0.8); close(M[1][1], 0.8); close(M[2][2], 0.64)
    closeVec(c, { x: 0, y: 0, z: 0.36 })
  })

  it('a leaky interaction with sin θ = 0.6 is damping with p = 0.36', () => {
    const Ks = krausFromUnitary(dampingUnitary(Math.asin(0.6)))
    expect(maxDiff(applyKraus(rhoFromBloch(r0), Ks), applyKraus(rhoFromBloch(r0), krausOf('amp_damping', 0.36)))).toBeLessThan(1e-12)
  })

  it('a CNOT onto the environment gives the projectors, a phase flip at p = 1/2', () => {
    const Ks = krausFromUnitary(CNOT)
    close(Ks[0][0][0][0], 1); close(Ks[1][1][1][0], 1)
    const rho = rhoFromBloch(r0)
    expect(maxDiff(applyKraus(rho, Ks), applyKraus(rho, krausOf('phase_flip', 0.5)))).toBeLessThan(1e-12)
  })

  it('a partial dephasing interaction multiplies the coherence by cos θ', () => {
    const { M } = blochAffine(krausFromUnitary(dephasingUnitary(Math.PI / 3)))
    close(M[0][0], 0.5); close(M[1][1], 0.5); close(M[2][2], 1)
    close(tracePreservingError(krausFromUnitary(dephasingUnitary(1.1))), 0)
  })

  it('two depolarizing steps of 0.2 shrink by 0.64, one step of 0.36', () => {
    const { M } = blochAffine(composeKraus(krausOf('depolarizing', 0.2), krausOf('depolarizing', 0.2)))
    close(M[0][0], 0.64); close(M[2][2], 0.64)
  })

  it('the transpose keeps a qubit a state but breaks half of Φ+', () => {
    const rho = rhoFromBloch(r0)
    expect(isState(transpose(rho))).toBe(true)
    closeVec(blochOf(transpose(rho)), { x: 0.3, y: -0.2, z: -0.5 })
    const pt = partialTranspose(densityOf(PAIRS['Φ+']), 'A')
    const ev = spectrum(pt)
    close(ev[3], -0.5)
    close(ev[0], 0.5)
    expect(maxDiff(partialTranspose(densityOf(PAIRS['Φ+']), 'B'), pt)).toBeLessThan(1e-12)
  })

  it('the Choi matrix of a real channel has no negative eigenvalue: depolarizing 0.2 gives 0.85 and three of 0.05', () => {
    const ev = spectrum(choi(krausOf('depolarizing', 0.2)))
    close(ev[0], 0.85); close(ev[1], 0.05); close(ev[3], 0.05)
  })

  it('copying with a CNOT: each copy of |+⟩ passes a |+⟩ test half the time; at θ = 60° it is 0.625', () => {
    const clone = (psi) => applyUnitary(densityOf(ketKron(psi, KETS['|0>'])), CNOT)
    close(fidelityToPure(partialTrace(clone(KETS['|+>']), 'A'), KETS['|+>']), 0.5)
    close(fidelityToPure(partialTrace(clone(KETS['|+>']), 'B'), KETS['|+>']), 0.5)
    const psi = ketFromAngles(Math.PI / 3, 0)
    close(fidelityToPure(partialTrace(clone(psi), 'B'), psi), 0.625)
    close(fidelityToPure(partialTrace(clone(KETS['|1>']), 'B'), KETS['|1>']), 1)
  })

  it('damping raises the purity of I/2: p = 0.5 gives 0.625', () => {
    close(purity(applyKraus(rhoFromBloch({ x: 0, y: 0, z: 0 }), krausOf('amp_damping', 0.5))), 0.625)
  })

  it('the pair keeps purity 1 after a leaky interaction, while the system alone loses it', () => {
    const pair = withEnvironment(densityOf(KETS['|+>']), dampingUnitary(Math.PI / 4))
    close(purity(pair), 1)
    expect(purity(partialTrace(pair, 'A'))).toBeLessThan(1)
  })
})

describe('telling states apart (distance_measures)', () => {
  const zero = densityOf(KETS['|0>'])
  const plus = densityOf(KETS['|+>'])
  const mid = rhoFromBloch({ x: 0, y: 0, z: 0 })

  it('a fixed axis never beats Helstrom, and the best axis reaches ½(1 + D)', () => {
    const best = helstrom(zero, plus)
    close(successForAxis(zero, plus, { x: 0, y: 0, z: 1 }), 0.75)
    const d = { x: -Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }
    close(successForAxis(zero, plus, d), best.success)
    for (let a = 0; a < 6.3; a += 0.3) {
      expect(successForAxis(zero, plus, { x: Math.sin(a), y: 0, z: Math.cos(a) })).toBeLessThanOrEqual(best.success + 1e-12)
    }
  })

  it('|0⟩ and I/2 have the same fidelity as |0⟩ and |+⟩, but a smaller distance', () => {
    close(fidelity(zero, mid), 0.5)
    close(fidelity(zero, plus), 0.5)
    close(traceDistance(zero, mid), 0.5)
    close(traceDistance(zero, plus), Math.SQRT1_2)
  })

  it('Fuchs and van de Graaf hold for random pairs, with equality on the right for pure states', () => {
    const rng = seededRng(11)
    for (let i = 0; i < 200; i++) {
      const a = rhoFromBloch(randomBloch(rng))
      const b = rhoFromBloch(randomBloch(rng))
      const { lower, upper } = fuchsBounds(fidelity(a, b))
      const D = traceDistance(a, b)
      expect(D).toBeGreaterThanOrEqual(lower - 1e-9)
      expect(D).toBeLessThanOrEqual(upper + 1e-9)
    }
    close(fuchsBounds(fidelity(zero, plus)).upper, traceDistance(zero, plus))
  })

  it('n copies of |0⟩ and |+⟩: D = √(1 − 0.5ⁿ); five copies give 0.984', () => {
    close(copiesDistance(0.5, 1), Math.SQRT1_2)
    close(copiesDistance(0.5, 5), Math.sqrt(31 / 32))
    close(0.5 * (1 + copiesDistance(0.5, 5)), 0.992, 1e-3)
    const two = densityOf(ketKron(KETS['|0>'], KETS['|0>']))
    const twoPlus = densityOf(ketKron(KETS['|+>'], KETS['|+>']))
    close(traceDistance(two, twoPlus), copiesDistance(0.5, 2))
  })

  it('average gate fidelity: depolarizing 1 − p/2, flips 1 − 2p/3', () => {
    close(averageGateFidelity(krausOf('depolarizing', 0.1)), 0.95)
    close(averageGateFidelity(krausOf('bit_flip', 0.3)), 0.8)
    close(averageGateFidelity(krausOf('phase_flip', 0.3)), 0.8)
    const p = 0.36
    close(averageGateFidelity(krausOf('amp_damping', p)), 0.5 + (1 - p) / 6 + Math.sqrt(1 - p) / 3)
  })

  it('a depolarizing channel multiplies D by 1 − p: |0⟩ against |1⟩ at 0.3 gives 0.7', () => {
    const one = densityOf(KETS['|1>'])
    const Ks = krausOf('depolarizing', 0.3)
    close(traceDistance(applyKraus(zero, Ks), applyKraus(one, Ks)), 0.7)
    close(helstrom(applyKraus(zero, Ks), applyKraus(one, Ks)).success, 0.85)
  })
})

describe('entropy and information (quantum_entropy)', () => {
  it('Shannon: (1/2, 1/4, 1/8, 1/8) is 1.75 bits', () => {
    close(shannon([0.5, 0.25, 0.125, 0.125]), 1.75)
  })

  it('a qubit with |r| = 0.6 has S = h(0.8) = 0.722', () => {
    close(vonNeumann(rhoFromBloch({ x: 0.36, y: 0, z: 0.48 })), binaryEntropy(0.8))
    expect(binaryEntropy(0.8)).toBeCloseTo(0.722, 3)
  })

  it('mixing |0⟩ and |+⟩ half and half: the recipe has 1 bit, ρ has 0.601', () => {
    const rho = mixEnsemble([{ p: 0.5, psi: KETS['|0>'] }, { p: 0.5, psi: KETS['|+>'] }])
    close(vonNeumann(rho), binaryEntropy(0.5 * (1 + Math.SQRT1_2)))
    expect(vonNeumann(rho)).toBeCloseTo(0.601, 3)
    expect(vonNeumann(rho)).toBeLessThan(shannon([0.5, 0.5]))
  })

  it('both halves of any pure pair have equal entropy', () => {
    const rng = seededRng(4)
    for (let i = 0; i < 20; i++) {
      const rho = densityOf(randomPurePair(rng))
      close(vonNeumann(partialTrace(rho, 'A')), vonNeumann(partialTrace(rho, 'B')), 1e-7)
    }
  })

  it('Φ+ has S(A|B) = −1 and I(A:B) = 2; a product has 0 and 0', () => {
    close(conditionalEntropy(densityOf(PAIRS['Φ+'])), -1)
    close(mutualInformation(densityOf(PAIRS['Φ+'])), 2)
    const prod = densityOf(ketKron(KETS['|1>'], KETS['|+>']))
    close(conditionalEntropy(prod), 0)
    close(mutualInformation(prod), 0)
  })

  it('classically correlated bits: S(A|B) = 0, I(A:B) = 1', () => {
    const cc = mixEnsemble([{ p: 0.5, psi: ketKron(KETS['|0>'], KETS['|0>']) }, { p: 0.5, psi: ketKron(KETS['|1>'], KETS['|1>']) }])
    close(conditionalEntropy(cc), 0)
    close(mutualInformation(cc), 1)
  })

  it('|0⟩ or |+⟩: χ = 0.601, but the best measurement extracts only 0.399', () => {
    close(accessibleTwoPure(0.5), 1 - binaryEntropy((1 - Math.SQRT1_2) / 2))
    expect(accessibleTwoPure(0.5)).toBeCloseTo(0.399, 3)
    close(accessibleTwoPure(0), 1)
    close(accessibleTwoPure(1), 0)
    const help = helstrom(densityOf(KETS['|0>']), densityOf(KETS['|+>']))
    const n = help.axis
    const plusAxis = ketFromAngles(Math.acos(n.z), Math.atan2(n.y, n.x))
    const minusAxis = ketFromAngles(Math.PI - Math.acos(n.z), Math.atan2(n.y, n.x) + Math.PI)
    const table = povmTable([KETS['|0>'], KETS['|+>']], [{ w: 1, phi: plusAxis }, { w: 1, phi: minusAxis }])
    close(classicalMutualInformation([0.5, 0.5], table), accessibleTwoPure(0.5), 1e-9)
  })

  it('the trine carries χ = 1 bit and the anti-trine measurement extracts log₂3 − 1', () => {
    close(holevo(TRINE.map((psi) => ({ p: 1 / 3, rho: densityOf(psi) }))), 1)
    const anti = TRINE.map((_, k) => ({ w: 2 / 3, phi: ketFromAngles((2 * Math.PI * k) / 3 + Math.PI, 0) }))
    const table = povmTable(TRINE, anti)
    close(table[0][0], 0)
    close(table[0][1], 0.5)
    close(classicalMutualInformation([1 / 3, 1 / 3, 1 / 3], table), Math.log2(3) - 1)
  })

  it('the four BB84 states carry 2 bits of choice but χ = 1', () => {
    const bb84 = ['|0>', '|1>', '|+>', '|->'].map((k) => ({ p: 0.25, rho: densityOf(KETS[k]) }))
    close(holevo(bb84), 1)
  })
})
