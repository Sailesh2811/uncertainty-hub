/**
 * The Quantum Chemistry chapter's arithmetic, pinned.
 *
 * This chapter's central figure is a real electronic structure calculation,
 * so the test is the one every such calculation gets: run it and compare
 * against the published answer for the same molecule in the same basis.
 * Szabo and Ostlund give the H2 STO-3G overlap as 0.6593 and the restricted
 * Hartree-Fock energy as -1.1167 Hartree at the equilibrium bond length, and
 * the exact energy in that basis is -1.1373. None of those numbers appears in
 * the module; the module builds the basis functions and works them out.
 *
 * The qubit Hamiltonian gets a second, independent check. It is built by a
 * completely different route (second quantization onto a 16 by 16 matrix,
 * then a Pauli projection) and its lowest eigenvalue has to agree with the
 * closed-form configuration interaction answer to machine precision. Two
 * wrong calculations do not usually agree to sixteen digits.
 */
import { describe, it, expect } from 'vitest'
import {
  erf,
  boysF0,
  h2Molecule,
  dissociationCurve,
  BOND_LENGTHS,
  EQUILIBRIUM_BOHR,
  h2Hamiltonian,
  h2QubitHamiltonian,
  pauliDecomposition,
  operatorWeights,
  mappingWeights,
  MAPPING_SIZES,
  resourceRows,
  shotsForAccuracy,
  CHEMICAL_ACCURACY,
  CHEM_CLAIMS,
} from './quantumChemistry.js'

describe('the special functions the integrals need', () => {
  it('computes erf to machine precision, not to the usual 1e-7', () => {
    expect(erf(1)).toBeCloseTo(0.8427007929497149, 14)
    expect(erf(0.5)).toBeCloseTo(0.5204998778130465, 14)
    expect(erf(3)).toBeCloseTo(0.9999779095030014, 14)
    expect(erf(-1)).toBeCloseTo(-0.8427007929497149, 14)
  })

  it('has a Boys function that is 1 at the origin and falls off as t^-1/2', () => {
    expect(boysF0(0)).toBe(1)
    expect(boysF0(1e-14)).toBe(1)
    // For large t the erf saturates, so F0 -> sqrt(pi / 4t).
    expect(boysF0(100)).toBeCloseTo(Math.sqrt(Math.PI / 400), 12)
  })
})

describe('H2 in a minimal basis', () => {
  const eq = h2Molecule(EQUILIBRIUM_BOHR)

  it('reproduces the textbook overlap between the two atomic orbitals', () => {
    expect(eq.overlap).toBeCloseTo(0.6593, 4)
  })

  it('reproduces the textbook Hartree-Fock and exact energies', () => {
    expect(eq.hartreeFock).toBeCloseTo(-1.1167, 4)
    expect(eq.exact).toBeCloseTo(-1.1373, 4)
  })

  it('has the exact answer below the mean-field one everywhere, by definition', () => {
    for (const point of dissociationCurve()) {
      expect(point.exact).toBeLessThan(point.hartreeFock)
      expect(point.correlation).toBeLessThan(0)
    }
  })

  it('puts the minimum of the curve at the equilibrium bond length', () => {
    const curve = dissociationCurve()
    const lowest = curve.reduce((a, b) => (b.exact < a.exact ? b : a))
    expect(lowest.r).toBe(EQUILIBRIUM_BOHR)
  })

  it('has a mean-field error that grows as the bond stretches', () => {
    const curve = dissociationCurve()
    const near = curve.find((p) => p.r === EQUILIBRIUM_BOHR)
    const far = curve.at(-1)
    // Both are far larger than chemical accuracy, which is the point, and the
    // stretched one is worse by an order of magnitude.
    expect(Math.abs(near.correlation)).toBeGreaterThan(10 * CHEMICAL_ACCURACY)
    expect(Math.abs(far.correlation)).toBeGreaterThan(10 * Math.abs(near.correlation))
  })

  it('needs a second configuration once the bond is stretched, and barely any at equilibrium', () => {
    const curve = dissociationCurve()
    const near = curve.find((p) => p.r === EQUILIBRIUM_BOHR)
    expect(near.doubleWeight).toBeLessThan(0.02)
    expect(curve.at(-1).doubleWeight).toBeGreaterThan(0.4)
    // Monotone in bond length: the mean-field picture never recovers.
    for (let i = 1; i < curve.length; i += 1) {
      expect(curve[i].doubleWeight).toBeGreaterThan(curve[i - 1].doubleWeight)
    }
  })

  it('has a third determinant that really does decouple, which is why the CI is two by two', () => {
    for (const r of BOND_LENGTHS) {
      expect(h2Molecule(r).crossCoupling).toBeLessThan(1e-12)
    }
  })

  it('dissociates to two separated atoms rather than to the mean-field answer', () => {
    const far = h2Molecule(6)
    // Two STO-3G hydrogen atoms, which is where the exact curve has to land.
    expect(far.exact).toBeCloseTo(-0.9334, 3)
    // Hartree-Fock does not, and is out by a quarter of a Hartree.
    expect(far.hartreeFock - far.exact).toBeGreaterThan(0.25)
  })
})

describe('the same molecule as a qubit Hamiltonian', () => {
  it('agrees with the closed-form answer, by a completely different route', () => {
    for (const r of [1.0, EQUILIBRIUM_BOHR, 2.8, 5.0]) {
      const closedForm = h2Molecule(r).exact
      expect(h2QubitHamiltonian(r).groundEnergy).toBeCloseTo(closedForm, 12)
    }
  })

  it('has 15 Pauli terms on four qubits, which is the published count', () => {
    const q = h2QubitHamiltonian(EQUILIBRIUM_BOHR)
    expect(q.termCount).toBe(15)
    // Ten Z-only terms plus the identity, and four four-qubit exchange terms.
    const zOnly = q.terms.filter((t) => t.label !== 'I' && !/[XY]/.test(t.label))
    const exchange = q.terms.filter((t) => /[XY]/.test(t.label))
    expect(zOnly).toHaveLength(10)
    expect(exchange).toHaveLength(4)
    for (const t of exchange) {
      expect(t.weight).toBe(4)
      expect(Math.abs(t.coefficient)).toBeCloseTo(0.04532, 4)
    }
  })

  it('rebuilds the matrix exactly from its own decomposition', () => {
    const H = h2Hamiltonian(EQUILIBRIUM_BOHR)
    const terms = pauliDecomposition(H)
    // Sum of squared coefficients times the dimension is the Frobenius norm
    // squared, which is the statement that the Pauli strings are orthogonal
    // and that nothing was dropped.
    const fromTerms = terms.reduce((s, t) => s + t.coefficient * t.coefficient, 0) * 16
    let direct = 0
    for (const row of H) for (const v of row) direct += v * v
    expect(fromTerms).toBeCloseTo(direct, 10)
  })

  it('is Hermitian, and real, so no term carries an odd number of Y factors', () => {
    const H = h2Hamiltonian(2.0)
    for (let i = 0; i < H.length; i += 1) {
      for (let j = 0; j < H.length; j += 1) expect(H[i][j]).toBeCloseTo(H[j][i], 12)
    }
    for (const t of pauliDecomposition(H)) {
      expect((t.label.match(/Y/g) ?? []).length % 2).toBe(0)
    }
  })
})

describe('putting fermions on qubits', () => {
  it('costs N qubits under Jordan-Wigner and exactly log2(N) + 1 under Bravyi-Kitaev', () => {
    for (const row of mappingWeights()) {
      expect(row.jordanWigner).toBe(row.n)
      expect(row.bravyiKitaev).toBe(Math.log2(row.n) + 1)
    }
  })

  it('gives Jordan-Wigner the cheaper operator on the lowest orbitals', () => {
    const rows = operatorWeights(16)
    expect(rows[0].jordanWigner).toBe(1)
    expect(rows[0].jordanWigner).toBeLessThan(rows[0].bravyiKitaev)
    // And the more expensive one on the highest, by a wide margin.
    expect(rows.at(-1).jordanWigner).toBeGreaterThan(rows.at(-1).bravyiKitaev * 3)
  })

  it('sweeps powers of two, which is what the Bravyi-Kitaev tree is defined on', () => {
    for (const n of MAPPING_SIZES) expect(Number.isInteger(Math.log2(n))).toBe(true)
  })
})

describe('what a molecule costs', () => {
  const rows = resourceRows()

  it('needs one qubit per spin orbital, so an interesting molecule needs about a hundred', () => {
    expect(rows.find((r) => r.id === 'h2').spinOrbitals).toBe(4)
    expect(rows.find((r) => r.id === 'h2o').spinOrbitals).toBe(14)
    expect(rows.find((r) => r.id === 'femoco').spinOrbitals).toBe(108)
  })

  it('has a determinant count that is the reason the field exists', () => {
    expect(rows.find((r) => r.id === 'h2').determinants).toBe(4)
    // N2 in a double zeta basis is already past what any computer stores.
    expect(rows.find((r) => r.id === 'n2').determinants).toBeGreaterThan(1e12)
    expect(rows.find((r) => r.id === 'femoco').determinants).toBeGreaterThan(1e29)
  })

  it('grows the integral count as the fourth power of the orbital count', () => {
    const small = rows.find((r) => r.id === 'lih')
    const big = rows.find((r) => r.id === 'femoco')
    const predicted = small.integrals * (big.spatial / small.spatial) ** 4
    expect(big.integrals / predicted).toBeGreaterThan(0.5)
    expect(big.integrals / predicted).toBeLessThan(2)
  })
})

describe('the measurement budget', () => {
  it('runs into the millions of shots for the smallest molecule there is', () => {
    const shots = shotsForAccuracy(h2QubitHamiltonian(EQUILIBRIUM_BOHR).oneNorm)
    expect(shots).toBeGreaterThan(1e6)
    expect(shots).toBeLessThan(1e7)
  })

  it('scales as the square of the accuracy asked for', () => {
    const norm = h2QubitHamiltonian(EQUILIBRIUM_BOHR).oneNorm
    expect(shotsForAccuracy(norm, CHEMICAL_ACCURACY / 2) / shotsForAccuracy(norm, CHEMICAL_ACCURACY))
      .toBeCloseTo(4, 6)
  })

  it('leaves out the identity term, which costs no measurement', () => {
    const q = h2QubitHamiltonian(EQUILIBRIUM_BOHR)
    const withIdentity = q.terms.reduce((s, t) => s + Math.abs(t.coefficient), 0)
    expect(q.oneNorm).toBeLessThan(withIdentity)
    expect(q.oneNorm + Math.abs(q.constant)).toBeCloseTo(withIdentity, 12)
  })
})

describe('the verdict table', () => {
  it('says the mapping claim is the only one that holds', () => {
    const holding = CHEM_CLAIMS.filter((c) => c.holds)
    expect(holding).toHaveLength(1)
    expect(holding[0].id).toBe('mapping')
    for (const row of CHEM_CLAIMS) {
      expect(row.why.length).toBeGreaterThan(80)
      expect(row.why).not.toContain('—')
      expect(row.claim).not.toContain('—')
    }
  })
})
