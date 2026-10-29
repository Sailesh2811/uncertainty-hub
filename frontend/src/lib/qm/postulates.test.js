import { describe, it, expect } from 'vitest'
import {
  C, X, Y, Z, inner, bra, norm, qubitState, PSI_EXAMPLE, KETS, overlap2, globalPhase, A_OBS, SZ1, SX1, D_OBS,
  QUTRIT_STATES, eigenpairs, spectrum, fromSpectrum, isHermitian, outcomes, expectation, variance, spread,
  pickOutcome, commutator, commute, robertson, xyUncertainty, OMEGA, evolution, evolve, hamiltonian, isUnitary,
  boxProbability, BOX, erf, gaussianProbability, gaussianDeltaP, kron, TWO_QUBIT_STATES, measureLeft,
} from './postulates.js'

const close = (a, b, d = 9) => expect(a).toBeCloseTo(b, d)
const closeC = (z, re, im = 0, d = 9) => { close(z.re, re, d); close(z.im, im, d) }

describe('states, bras and inner products', () => {
  it('the bra conjugates the ket', () => {
    const b = bra(PSI_EXAMPLE)
    closeC(b[0], 0.6)
    closeC(b[1], 0, -0.8)
    close(norm(PSI_EXAMPLE), 1)
  })

  it('a global phase changes no probability', () => {
    const shifted = globalPhase(PSI_EXAMPLE, 1.234)
    for (const k of Object.values(KETS)) close(overlap2(k, shifted), overlap2(k, PSI_EXAMPLE))
  })

  it('qubitState places |0⟩, |1⟩ and |+⟩ at the poles and the equator', () => {
    close(overlap2(KETS.zero, qubitState(0, 0)), 1)
    close(overlap2(KETS.one, qubitState(180, 0)), 1)
    close(overlap2(KETS.plus, qubitState(90, 0)), 1)
    close(overlap2(KETS.plusI, qubitState(90, 90)), 1)
  })
})

describe('observables and their spectra', () => {
  it('A has eigenvalues 2 and −3 with eigenvectors (2, 1)/√5 and (1, −2)/√5', () => {
    expect(isHermitian(A_OBS)).toBe(true)
    const [a1, a2] = eigenpairs(A_OBS)
    close(a1.value, 2)
    close(a2.value, -3)
    closeC(a1.vector[0], 2 / Math.sqrt(5))
    closeC(a1.vector[1], 1 / Math.sqrt(5))
    closeC(a2.vector[0], 1 / Math.sqrt(5))
    closeC(a2.vector[1], -2 / Math.sqrt(5))
    closeC(inner(a1.vector, a2.vector), 0)
  })

  it('the spectral decomposition rebuilds A, and groups a repeated eigenvalue', () => {
    const back = fromSpectrum(spectrum(A_OBS))
    for (let i = 0; i < 2; i += 1) for (let j = 0; j < 2; j += 1) closeC(back[i][j], A_OBS[i][j].re)
    const d = spectrum(D_OBS)
    expect(d.map((g) => g.value)).toEqual([1, -1])
    expect(d[0].vectors).toHaveLength(2)
    expect(spectrum(SZ1).map((g) => g.value)).toEqual([1, 0, -1])
    expect(spectrum(SX1).map((g) => Math.round(g.value * 1e9) / 1e9)).toEqual([1, 0, -1])
  })
})

describe('the Born rule and collapse', () => {
  it('|0⟩ measured with A gives 2 with 0.8 and −3 with 0.2, and lands on the eigenvector', () => {
    const [o2, o3] = outcomes(A_OBS, KETS.zero)
    close(o2.p, 0.8)
    close(o3.p, 0.2)
    closeC(o2.post[0], 2 / Math.sqrt(5))
    closeC(o2.post[1], 1 / Math.sqrt(5))
    close(outcomes(A_OBS, o2.post)[0].p, 1)
  })

  it('a repeated eigenvalue projects onto its whole subspace', () => {
    const psi = QUTRIT_STATES.tilted.psi
    const [plus, minus] = outcomes(D_OBS, psi)
    close(plus.p, 0.5)
    close(minus.p, 0.5)
    closeC(plus.post[0], Math.SQRT1_2)
    closeC(plus.post[1], Math.SQRT1_2)
    closeC(plus.post[2], 0)
    expect(outcomes(SZ1, psi).map((o) => o.p.toFixed(2))).toEqual(['0.25', '0.25', '0.50'])
  })

  it('pickOutcome walks the cumulative probabilities', () => {
    const list = outcomes(A_OBS, KETS.zero)
    expect(pickOutcome(list, 0.1)).toBe(0)
    expect(pickOutcome(list, 0.85)).toBe(1)
  })
})

describe('expectation, spread and uncertainty', () => {
  it('⟨A⟩ = 1 and ΔA = 2 for |0⟩; ⟨A⟩ = −2 and ΔA = 2 for |1⟩; an eigenvector has no spread', () => {
    close(expectation(A_OBS, KETS.zero), 1)
    close(expectation(A_OBS, KETS.zero), 2 * 0.8 - 3 * 0.2)
    close(variance(A_OBS, KETS.zero), 4)
    close(expectation(A_OBS, KETS.one), -2)
    close(spread(A_OBS, KETS.one), 2)
    close(spread(A_OBS, eigenpairs(A_OBS)[0].vector), 0, 6)
  })

  it('[X, Y] = 2iZ, Z commutes with D-like diagonals, and Robertson holds', () => {
    const c = commutator(X, Y)
    closeC(c[0][0], 0, 2)
    closeC(c[1][1], 0, -2)
    expect(commute(X, Y)).toBe(false)
    expect(commute(SZ1, D_OBS)).toBe(true)
    const r0 = robertson(X, Y, KETS.zero)
    close(r0.product, 1)
    close(r0.bound, 1)
    const r = robertson(X, Y, qubitState(60, 45))
    close(r.product, 0.625)
    close(r.bound, 0.5)
    const closed = xyUncertainty(60, 45)
    close(closed.product, r.product)
    close(closed.bound, r.bound)
    const rp = robertson(X, Y, KETS.plus)
    close(rp.dA, 0, 7)
    close(rp.bound, 0)
  })
})

describe('time evolution', () => {
  it('e^{−iHt} is unitary and an energy eigenstate only gains a phase', () => {
    const H = hamiltonian(Z)
    expect(isUnitary(evolution(H, 0.37))).toBe(true)
    const out = evolve(H, 0.37, KETS.zero)
    close(overlap2(KETS.zero, out), 1)
    closeC(out[0], Math.cos(OMEGA * 0.37 / 2), -Math.sin(OMEGA * 0.37 / 2))
  })

  it('|+⟩ under (ω/2)Z: P(+) is 1, 0.5, 0 at 0, 0.25 and 0.5 µs, and Z stays at 0.5', () => {
    const H = hamiltonian(Z)
    close(overlap2(KETS.plus, evolve(H, 0, KETS.plus)), 1)
    close(overlap2(KETS.plus, evolve(H, 0.25, KETS.plus)), 0.5)
    close(overlap2(KETS.plus, evolve(H, 0.5, KETS.plus)), 0)
    close(overlap2(KETS.plus, evolve(H, 1, KETS.plus)), 1)
    for (const t of [0.1, 0.25, 0.6]) close(overlap2(KETS.zero, evolve(H, t, KETS.plus)), 0.5)
  })

  it('|0⟩ under (ω/2)X reaches |1⟩ at 0.5 µs', () => {
    close(overlap2(KETS.one, evolve(hamiltonian(X), 0.5, KETS.zero)), 1)
    close(overlap2(KETS.one, evolve(hamiltonian(X), 0.25, KETS.zero)), 0.5)
  })
})

describe('continuous bases', () => {
  it('the box state: P(0 to 0.25) = 0.0908, P(0.25 to 0.75) = 0.818, Δx = 0.181, Δx Δp = 0.568', () => {
    close(boxProbability(0, 1), 1)
    expect(boxProbability(0, 0.25)).toBeCloseTo(0.0908, 4)
    expect(boxProbability(0.25, 0.75)).toBeCloseTo(0.818, 3)
    // Δx against a direct integral.
    let m2 = 0
    const n = 20000
    for (let i = 0; i < n; i += 1) {
      const x = (i + 0.5) / n
      m2 += (x - 0.5) ** 2 * 2 * Math.sin(Math.PI * x) ** 2 / n
    }
    close(BOX.deltaX, Math.sqrt(m2), 6)
    expect(BOX.deltaX).toBeCloseTo(0.181, 3)
    expect(BOX.deltaX * BOX.deltaP).toBeCloseTo(0.568, 3)
    expect(BOX.deltaX * BOX.deltaP).toBeGreaterThan(0.5)
  })

  it('a Gaussian packet saturates Δx Δp = ½, and erf is accurate', () => {
    close(erf(1), 0.8427007929, 6)
    close(gaussianProbability(0.4, 0.6, 0.5, 0.1), 0.6826894921, 6)
    close(0.1 * gaussianDeltaP(0.1), 0.5)
  })
})

describe('composite systems', () => {
  it('measuring the left qubit: Bell gives 0.5 each; the three-term state gives 2/3 and leaves |+⟩', () => {
    close(measureLeft(TWO_QUBIT_STATES.bell.psi, 0).p, 0.5)
    const r0 = measureLeft(TWO_QUBIT_STATES.three.psi, 0)
    close(r0.p, 2 / 3)
    close(overlap2(KETS.plus, r0.right), 1)
    const r1 = measureLeft(TWO_QUBIT_STATES.three.psi, 1)
    close(r1.p, 1 / 3)
    close(overlap2(KETS.zero, r1.right), 1)
    expect(kron(KETS.zero, KETS.one).map((z) => z.re)).toEqual([0, 1, 0, 0])
    close(measureLeft(TWO_QUBIT_STATES.product.psi, 0).p, 0.5)
    expect(C(1).re).toBe(1)
  })
})
