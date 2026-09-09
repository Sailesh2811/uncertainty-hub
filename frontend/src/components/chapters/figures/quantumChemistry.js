/**
 * The research chapter's arithmetic: Quantum Chemistry.
 *
 * This chapter is about a calculation, so the honest thing to do is run the
 * calculation rather than describe it. Everything below is computed here, from
 * the basis functions up, with no tabulated energies and no fitted curves:
 *
 *  - `h2Molecule` does a complete minimal-basis electronic structure
 *    calculation on H2 from scratch. It builds the STO-3G basis out of its
 *    three Gaussian primitives, evaluates the overlap, kinetic, nuclear
 *    attraction and two-electron integrals in closed form, forms the two
 *    symmetry molecular orbitals, and returns both the Hartree-Fock energy
 *    and the exact (full configuration interaction) energy in that basis.
 *    quantumChemistry.test.js checks it against the textbook values, which
 *    are -1.1167 and -1.1373 Hartree at the equilibrium bond length. Those
 *    are the numbers the calculation has to reproduce to be worth showing,
 *    and they are not stored anywhere in this file.
 *
 *  - `mappingWeights` computes how many qubits one fermionic operator touches
 *    under the Jordan-Wigner and Bravyi-Kitaev encodings. Not asymptotically:
 *    exactly, by building the index sets. The result is clean enough to state
 *    as an identity, and the test does: Bravyi-Kitaev's worst case is exactly
 *    log2(N) + 1 for every N it checks, against Jordan-Wigner's N.
 *
 *  - `resourceRows` counts what a molecule costs, in spin orbitals, in
 *    distinct two-electron integrals, and in classical determinants. The
 *    determinant count is why the field exists and it is plain combinatorics.
 *
 *  - `shotsForAccuracy` turns the Hamiltonian's own coefficients into the
 *    measurement budget a variational calculation needs to reach chemical
 *    accuracy. That number is the part of the subject most often left out.
 *
 * Sources for the numbers that are inputs rather than results: the STO-3G
 * contraction coefficients and the 1.24 scaling for hydrogen are Szabo and
 * Ostlund's, as are the reference energies the test checks against. The
 * Gaussian integral formulas are the standard closed forms for s functions.
 * The Bravyi-Kitaev index sets are Seeley, Richard and Love's, 2012.
 */

import { symmetricEigenvalues } from '../../../lib/quantum/eigen.js'

/* -- The error function, to full double precision ----------------------- */

/**
 * log of the gamma function, Lanczos approximation.
 *
 * Needed only by the incomplete gamma routines below. The cheap polynomial
 * approximation to erf that most code uses is good to 1.5e-7, which would put
 * an error in the sixth decimal of every energy this file computes, and the
 * whole point of the chapter is that the sixth decimal is where chemistry
 * lives.
 */
function lgamma(z) {
  const g = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ]
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z)
  const w = z - 1
  let x = 0.99999999999980993
  for (let i = 0; i < g.length; i += 1) x += g[i] / (w + i + 1)
  const t = w + 7.5
  return 0.5 * Math.log(2 * Math.PI) + (w + 0.5) * Math.log(t) - t + Math.log(x)
}

/** Regularised lower incomplete gamma, by series. Converges fast for x < a+1. */
function gammaSeries(a, x) {
  let ap = a
  let sum = 1 / a
  let del = sum
  for (let n = 0; n < 400; n += 1) {
    ap += 1
    del *= x / ap
    sum += del
    if (Math.abs(del) < Math.abs(sum) * 1e-16) break
  }
  return sum * Math.exp(-x + a * Math.log(x) - lgamma(a))
}

/** Regularised upper incomplete gamma, by continued fraction, for x >= a+1. */
function gammaContinued(a, x) {
  const tiny = 1e-300
  let b = x + 1 - a
  let c = 1 / tiny
  let d = 1 / b
  let h = d
  for (let i = 1; i <= 400; i += 1) {
    const an = -i * (i - a)
    b += 2
    d = an * d + b
    if (Math.abs(d) < tiny) d = tiny
    c = b + an / c
    if (Math.abs(c) < tiny) c = tiny
    d = 1 / d
    const del = d * c
    h *= del
    if (Math.abs(del - 1) < 1e-16) break
  }
  return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h
}

/** The error function, accurate to machine precision. */
export function erf(x) {
  if (x < 0) return -erf(-x)
  const x2 = x * x
  return x2 < 1.5 ? gammaSeries(0.5, x2) : 1 - gammaContinued(0.5, x2)
}

/**
 * The Boys function of order zero, which is the only special function a
 * calculation over s-type Gaussians needs. Every Coulomb integral below is
 * some prefactor times one call to this.
 */
export function boysF0(t) {
  if (t < 1e-12) return 1
  return 0.5 * Math.sqrt(Math.PI / t) * erf(Math.sqrt(t))
}

/* -- The STO-3G basis, and the integrals over it ------------------------- */

/**
 * STO-3G for hydrogen: three Gaussian primitives fitted to one Slater
 * function, with the exponents scaled by 1.24 squared because a hydrogen in a
 * molecule is slightly contracted compared with a free one.
 *
 * This is the smallest basis anyone uses, and choosing it is not a shortcut
 * for the sake of a figure. It is what makes the whole calculation exactly
 * solvable, so that the difference between the Hartree-Fock answer and the
 * true answer in this basis is a clean number rather than another
 * approximation.
 */
const ZETA_H = 1.24
const PRIMITIVE_EXPONENTS = [0.109818, 0.405771, 2.22766].map((a) => a * ZETA_H * ZETA_H)
const PRIMITIVE_COEFFS = [0.444635, 0.535328, 0.154329]

/** Normalisation of a single s-type Gaussian primitive. */
const gaussNorm = (a) => (2 * a / Math.PI) ** 0.75

/** Overlap of two s primitives whose centres are `r2` apart, squared. */
const primOverlap = (a, b, r2) =>
  (Math.PI / (a + b)) ** 1.5 * Math.exp((-a * b * r2) / (a + b))

/** Kinetic energy integral over two s primitives. */
const primKinetic = (a, b, r2) =>
  ((a * b) / (a + b)) * (3 - (2 * a * b * r2) / (a + b)) * primOverlap(a, b, r2)

/** Attraction of two s primitives to a nucleus of charge Z at distance
 *  squared `rpc2` from their product centre. */
const primNuclear = (a, b, r2, rpc2, z) =>
  ((-2 * Math.PI) / (a + b)) * z * Math.exp((-a * b * r2) / (a + b)) * boysF0((a + b) * rpc2)

/** The two-electron repulsion integral over four s primitives. */
const primRepulsion = (a, b, c, d, rab2, rcd2, rpq2) =>
  ((2 * Math.PI ** 2.5) / ((a + b) * (c + d) * Math.sqrt(a + b + c + d)))
  * Math.exp((-a * b * rab2) / (a + b) - (c * d * rcd2) / (c + d))
  * boysF0(((a + b) * (c + d) * rpq2) / (a + b + c + d))

/* -- H2, from the basis functions to the exact energy -------------------- */

/** Bond lengths the dissociation figure sweeps, in bohr. */
export const BOND_LENGTHS = Object.freeze([
  0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.4, 2.8, 3.2, 3.8, 4.4, 5.0, 6.0,
])

/** The bond length H2 actually settles at, in this basis and in reality. */
export const EQUILIBRIUM_BOHR = 1.4

/**
 * A complete minimal-basis calculation on H2 at bond length `r`, in bohr.
 *
 * The steps are the ones any electronic structure program takes, small enough
 * here to be read end to end:
 *
 *  1. Build the one- and two-electron integrals over the two atomic basis
 *     functions, by summing the closed forms above over the nine (and 81)
 *     pairs of primitives.
 *  2. Form the two molecular orbitals. For a homonuclear diatomic in a
 *     minimal basis these are fixed by symmetry rather than by iteration:
 *     the bonding orbital is the sum of the two atomic functions and the
 *     antibonding one is the difference, each normalised using the overlap.
 *     No self-consistent field loop is needed, which is why this file has
 *     none.
 *  3. Put both electrons in the bonding orbital. That is the Hartree-Fock
 *     answer, and it is the answer a mean-field method gives.
 *  4. Diagonalize the two-state configuration interaction problem: the
 *     Hartree-Fock determinant and the one with both electrons promoted to
 *     the antibonding orbital. That is the exact answer in this basis.
 *
 * Step four is a two by two matrix and is solved in closed form. The third
 * possible determinant, with one electron in each orbital, does not mix with
 * either of these: it has the wrong symmetry, so its coupling is exactly
 * zero. `crossCoupling` returns that number so the test can check it rather
 * than the claim being taken on trust.
 */
export function h2Molecule(r) {
  const centres = [0, r]
  const zero2 = () => [[0, 0], [0, 0]]
  const overlap = zero2()
  const kinetic = zero2()
  const nuclear = zero2()

  for (let i = 0; i < 2; i += 1) {
    for (let j = 0; j < 2; j += 1) {
      const rab2 = (centres[i] - centres[j]) ** 2
      for (let p = 0; p < 3; p += 1) {
        for (let q = 0; q < 3; q += 1) {
          const a = PRIMITIVE_EXPONENTS[p]
          const b = PRIMITIVE_EXPONENTS[q]
          const w = PRIMITIVE_COEFFS[p] * PRIMITIVE_COEFFS[q] * gaussNorm(a) * gaussNorm(b)
          overlap[i][j] += w * primOverlap(a, b, rab2)
          kinetic[i][j] += w * primKinetic(a, b, rab2)
          const centreP = (a * centres[i] + b * centres[j]) / (a + b)
          for (const nucleus of centres) {
            nuclear[i][j] += w * primNuclear(a, b, rab2, (centreP - nucleus) ** 2, 1)
          }
        }
      }
    }
  }

  const eri = new Float64Array(16)
  const at = (i, j, k, l) => ((i * 2 + j) * 2 + k) * 2 + l
  for (let i = 0; i < 2; i += 1) {
    for (let j = 0; j < 2; j += 1) {
      for (let k = 0; k < 2; k += 1) {
        for (let l = 0; l < 2; l += 1) {
          const rab2 = (centres[i] - centres[j]) ** 2
          const rcd2 = (centres[k] - centres[l]) ** 2
          let total = 0
          for (let p = 0; p < 3; p += 1) {
            for (let q = 0; q < 3; q += 1) {
              for (let s = 0; s < 3; s += 1) {
                for (let t = 0; t < 3; t += 1) {
                  const a = PRIMITIVE_EXPONENTS[p]
                  const b = PRIMITIVE_EXPONENTS[q]
                  const c = PRIMITIVE_EXPONENTS[s]
                  const d = PRIMITIVE_EXPONENTS[t]
                  const w = PRIMITIVE_COEFFS[p] * PRIMITIVE_COEFFS[q]
                    * PRIMITIVE_COEFFS[s] * PRIMITIVE_COEFFS[t]
                    * gaussNorm(a) * gaussNorm(b) * gaussNorm(c) * gaussNorm(d)
                  const centreP = (a * centres[i] + b * centres[j]) / (a + b)
                  const centreQ = (c * centres[k] + d * centres[l]) / (c + d)
                  total += w * primRepulsion(a, b, c, d, rab2, rcd2, (centreP - centreQ) ** 2)
                }
              }
            }
          }
          eri[at(i, j, k, l)] = total
        }
      }
    }
  }

  const core = [
    [kinetic[0][0] + nuclear[0][0], kinetic[0][1] + nuclear[0][1]],
    [kinetic[1][0] + nuclear[1][0], kinetic[1][1] + nuclear[1][1]],
  ]

  const s = overlap[0][1]
  const bonding = 1 / Math.sqrt(2 + 2 * s)
  const antibonding = 1 / Math.sqrt(2 - 2 * s)
  // C[atomic function][molecular orbital]; orbital 0 is bonding, 1 antibonding.
  const C = [[bonding, antibonding], [bonding, -antibonding]]

  const hMO = (m, n) => {
    let v = 0
    for (let i = 0; i < 2; i += 1) {
      for (let j = 0; j < 2; j += 1) v += C[i][m] * C[j][n] * core[i][j]
    }
    return v
  }
  const gMO = (m, n, o, p) => {
    let v = 0
    for (let i = 0; i < 2; i += 1) {
      for (let j = 0; j < 2; j += 1) {
        for (let k = 0; k < 2; k += 1) {
          for (let l = 0; l < 2; l += 1) v += C[i][m] * C[j][n] * C[k][o] * C[l][p] * eri[at(i, j, k, l)]
        }
      }
    }
    return v
  }

  const nuclearRepulsion = 1 / r
  const hGG = hMO(0, 0)
  const hUU = hMO(1, 1)
  const coulombGG = gMO(0, 0, 0, 0)
  const coulombUU = gMO(1, 1, 1, 1)
  const exchangeGU = gMO(0, 1, 0, 1)

  const hartreeFock = 2 * hGG + coulombGG + nuclearRepulsion

  // The two by two configuration interaction problem, solved in closed form.
  const d11 = 2 * hGG + coulombGG
  const d22 = 2 * hUU + coulombUU
  const off = exchangeGU
  const half = (d11 + d22) / 2
  const spread = Math.sqrt(((d11 - d22) / 2) ** 2 + off * off)
  const lowest = half - spread
  const exact = lowest + nuclearRepulsion

  // Weight of the doubly excited determinant in the exact wavefunction. Small
  // near equilibrium and large at dissociation, which is the whole story of
  // why one determinant stops being enough.
  const mix = off === 0 ? 0 : (lowest - d11) / off
  const doubleWeight = (mix * mix) / (1 + mix * mix)

  // The coupling the symmetry argument says is zero. Returned, not asserted.
  const crossCoupling = Math.abs(hMO(0, 1)) + Math.abs(gMO(0, 0, 0, 1))

  // The one-norm of the integrals themselves, over the four spin orbitals:
  // each spatial one-electron integral appears once per spin and each
  // two-electron one once per pair of spins. This is an upper bound on the
  // Pauli one-norm the measurement figure actually uses, and it is kept
  // because the gap between the two is worth being able to point at.
  let oneBody = 0
  let twoBody = 0
  for (let m = 0; m < 2; m += 1) {
    for (let n = 0; n < 2; n += 1) {
      oneBody += 2 * Math.abs(hMO(m, n))
      for (let o = 0; o < 2; o += 1) {
        for (let p = 0; p < 2; p += 1) twoBody += 2 * Math.abs(gMO(m, n, o, p))
      }
    }
  }

  // The integrals in the molecular orbital basis, which is the form the
  // second-quantized Hamiltonian is written in.
  const oneElectron = [[hMO(0, 0), hMO(0, 1)], [hMO(1, 0), hMO(1, 1)]]
  const twoElectron = [0, 1].map((m) => [0, 1].map((n) => [0, 1].map((o) => [0, 1].map((q) => gMO(m, n, o, q)))))

  return {
    r,
    overlap: s,
    hartreeFock,
    exact,
    correlation: exact - hartreeFock,
    doubleWeight,
    crossCoupling,
    coefficientNorm: oneBody + twoBody,
    oneElectron,
    twoElectron,
    nuclearRepulsion,
    integrals: { hGG, hUU, coulombGG, coulombUU, exchangeGU, nuclearRepulsion },
  }
}

/** The whole dissociation curve, one calculation per bond length. */
export function dissociationCurve(lengths = BOND_LENGTHS) {
  return lengths.map((r) => h2Molecule(r))
}

/* -- Fermions onto qubits ------------------------------------------------ */

/**
 * The Bravyi-Kitaev index sets, which are the Fenwick tree's parent and
 * prefix chains under different names.
 *
 * `updateSet` is the orbitals whose stored partial sums change when orbital j
 * changes. `paritySet` is the orbitals needed to work out the parity of
 * everything below j. Together with j itself they are the qubits one
 * fermionic creation operator has to touch.
 */
export function updateSet(j, n) {
  const out = []
  let k = j | (j + 1)
  while (k < n) {
    out.push(k)
    k = k | (k + 1)
  }
  return out
}

export function paritySet(j) {
  const out = []
  let p = j - 1
  while (p >= 0) {
    out.push(p)
    p = (p & (p + 1)) - 1
  }
  return out
}

/**
 * How many qubits one fermionic operator on orbital j touches, in each
 * encoding.
 *
 * Jordan-Wigner stores occupation directly, so reading orbital j is one
 * qubit, but keeping the antisymmetry right needs the parity of every orbital
 * below it, and that is a string of Z operators j qubits long. Bravyi-Kitaev
 * stores a mixture of occupations and partial sums, chosen so that both the
 * occupation and the parity are recoverable from a logarithmic number of
 * qubits. Nothing is free: it pays in the occupation to buy in the parity.
 */
export function operatorWeights(n) {
  const rows = []
  for (let j = 0; j < n; j += 1) {
    rows.push({
      orbital: j,
      jordanWigner: j + 1,
      bravyiKitaev: 1 + updateSet(j, n).length + paritySet(j).length,
    })
  }
  return rows
}

/** Orbital counts the mapping figure sweeps. Powers of two, because
 *  Bravyi-Kitaev's tree is defined on them and anything else is padded. */
export const MAPPING_SIZES = Object.freeze([4, 8, 16, 32, 64, 128])

/** The worst case in each encoding, against the number of spin orbitals. */
export function mappingWeights(sizes = MAPPING_SIZES) {
  return sizes.map((n) => {
    const rows = operatorWeights(n)
    return {
      n,
      jordanWigner: Math.max(...rows.map((x) => x.jordanWigner)),
      bravyiKitaev: Math.max(...rows.map((x) => x.bravyiKitaev)),
    }
  })
}

/* -- What a molecule costs ----------------------------------------------- */

/**
 * Molecules people actually quote, with the orbital counts that go with the
 * basis named. These are inputs, not results: the size of a standard basis
 * for a given molecule is a fact about the basis, looked up rather than
 * derived. Everything computed from them below is exact arithmetic.
 */
export const MOLECULES = Object.freeze([
  { id: 'h2', name: 'H2', basis: 'STO-3G', spatial: 2, electrons: 2 },
  { id: 'lih', name: 'LiH', basis: 'STO-3G', spatial: 6, electrons: 4 },
  { id: 'h2o', name: 'H2O', basis: 'STO-3G', spatial: 7, electrons: 10 },
  { id: 'n2', name: 'N2', basis: 'cc-pVDZ', spatial: 28, electrons: 14 },
  { id: 'femoco', name: 'FeMoco', basis: '(54e, 54o) active space', spatial: 54, electrons: 54 },
])

const choose = (n, k) => {
  let out = 1
  for (let i = 0; i < k; i += 1) out = (out * (n - i)) / (i + 1)
  return out
}

/**
 * What each molecule costs, in three currencies.
 *
 * `spinOrbitals` is the qubit count under a direct encoding: one qubit per
 * spin orbital. `integrals` is how many distinct two-electron integrals the
 * Hamiltonian has, using the eightfold symmetry that makes (pq|rs) equal to
 * seven of its own permutations; the number of Pauli terms a quantum
 * algorithm has to handle is proportional to it. `determinants` is the size
 * of the exact classical problem, which is the number of ways to place the
 * electrons of each spin among the orbitals.
 */
export function resourceRows(molecules = MOLECULES) {
  return molecules.map((m) => {
    const pairs = (m.spatial * (m.spatial + 1)) / 2
    const perSpin = Math.floor(m.electrons / 2)
    return {
      ...m,
      spinOrbitals: 2 * m.spatial,
      integrals: (pairs * (pairs + 1)) / 2,
      determinants: choose(m.spatial, perSpin) ** 2,
    }
  })
}

/* -- Jordan-Wigner: the molecule as an actual qubit Hamiltonian ----------- */

/**
 * The Jordan-Wigner encoding, carried out rather than described.
 *
 * H2 in a minimal basis has two spatial orbitals and therefore four spin
 * orbitals, so its qubit Hamiltonian is a 16 by 16 matrix. That is small
 * enough to build entirely, which is worth doing twice over. It turns every
 * claim this chapter makes about term counts and measurement costs into a
 * number read off a matrix, and it gives the calculation a check on itself:
 * the lowest eigenvalue of this matrix has to equal the closed-form
 * configuration interaction energy computed above, by a completely different
 * route, and the test checks that it does.
 *
 * The spin orbital order is (bonding up, bonding down, antibonding up,
 * antibonding down), and a basis state's occupation numbers are the bits of
 * its index. The fermionic sign of an operator on orbital p is minus one to
 * the power of the number of occupied orbitals below p. That sign is the
 * entire content of the Jordan-Wigner string: it appears here as an
 * arithmetic factor rather than as a chain of Z gates because in this basis
 * the two are the same thing.
 */
const SPIN_ORBITALS = 4
const DIM = 1 << SPIN_ORBITALS

const occupied = (state, p) => (state >> p) & 1

/** The sign a fermionic operator on orbital p picks up in `state`. */
function jwSign(state, p) {
  let count = 0
  for (let q = 0; q < p; q += 1) count += occupied(state, q)
  return count % 2 === 0 ? 1 : -1
}

/** Empty orbital p. Null when it was empty already. */
function annihilate(state, p) {
  if (!occupied(state, p)) return null
  return { state: state ^ (1 << p), sign: jwSign(state, p) }
}

/** Fill orbital p. Null when it was full already. */
function create(state, p) {
  if (occupied(state, p)) return null
  return { state: state ^ (1 << p), sign: jwSign(state, p) }
}

/**
 * The full 16 by 16 electronic Hamiltonian of H2 at bond length `r`.
 *
 * Built term by term from the second-quantized form: the one-electron
 * integrals are diagonal in spin, and the two-electron integrals need each
 * electron's pair of orbitals to share a spin. The nuclear repulsion is a
 * constant and goes on the diagonal, so the matrix's own lowest eigenvalue is
 * the total energy rather than the electronic part of it.
 */
export function h2Hamiltonian(r) {
  const { oneElectron, twoElectron, nuclearRepulsion } = h2Molecule(r)
  const H = Array.from({ length: DIM }, () => new Array(DIM).fill(0))

  const spatial = (p) => p >> 1
  const spin = (p) => p & 1

  for (let state = 0; state < DIM; state += 1) {
    H[state][state] += nuclearRepulsion

    for (let p = 0; p < SPIN_ORBITALS; p += 1) {
      for (let q = 0; q < SPIN_ORBITALS; q += 1) {
        if (spin(p) !== spin(q)) continue
        const h = oneElectron[spatial(p)][spatial(q)]
        if (h === 0) continue
        const s1 = annihilate(state, q)
        if (!s1) continue
        const s2 = create(s1.state, p)
        if (!s2) continue
        H[s2.state][state] += h * s1.sign * s2.sign
      }
    }

    for (let p = 0; p < SPIN_ORBITALS; p += 1) {
      for (let q = 0; q < SPIN_ORBITALS; q += 1) {
        if (spin(p) !== spin(q)) continue
        for (let u = 0; u < SPIN_ORBITALS; u += 1) {
          for (let v = 0; v < SPIN_ORBITALS; v += 1) {
            if (spin(u) !== spin(v)) continue
            const g = twoElectron[spatial(p)][spatial(q)][spatial(u)][spatial(v)]
            if (g === 0) continue
            // (pq|uv) a+_p a+_u a_v a_q, in chemists' notation.
            const s1 = annihilate(state, q)
            if (!s1) continue
            const s2 = annihilate(s1.state, v)
            if (!s2) continue
            const s3 = create(s2.state, u)
            if (!s3) continue
            const s4 = create(s3.state, p)
            if (!s4) continue
            H[s4.state][state] += 0.5 * g * s1.sign * s2.sign * s3.sign * s4.sign
          }
        }
      }
    }
  }

  return H
}

/**
 * The Pauli matrices, with Y stored as the real antisymmetric table Y / i and
 * its factor of i tracked separately in the code below. Keeping the whole
 * decomposition in real arithmetic is possible because the Hamiltonian is
 * real: every string with an odd number of Y factors is a real antisymmetric
 * matrix, and its overlap with a real symmetric one is exactly zero.
 */
const PAULI = [
  { name: 'I', table: [[1, 0], [0, 1]] },
  { name: 'X', table: [[0, 1], [1, 0]] },
  { name: 'Y', table: [[0, -1], [1, 0]] },
  { name: 'Z', table: [[1, 0], [0, -1]] },
]

/**
 * The Hamiltonian's Pauli decomposition, computed by projection.
 *
 * Every 16 by 16 Hermitian matrix is a unique real combination of the 256
 * four-qubit Pauli strings, and the coefficient of one is the trace of its
 * product with the matrix, over the dimension. That is the definition, and at
 * this size running the definition is cheaper than being clever about it.
 *
 * A Pauli string sends each basis state to exactly one other, so each trace
 * is a single pass over the diagonal rather than a matrix product.
 */
export function pauliDecomposition(H, tolerance = 1e-10) {
  const terms = []
  const n = SPIN_ORBITALS

  for (let index = 0; index < 4 ** n; index += 1) {
    const letters = []
    let code = index
    let yCount = 0
    for (let q = 0; q < n; q += 1) {
      const which = code % 4
      code = Math.floor(code / 4)
      letters.push(which)
      if (which === 2) yCount += 1
    }
    // i to the power of an odd number is imaginary, and the corresponding
    // trace is zero for a real Hamiltonian, so those strings never appear.
    if (yCount % 2 === 1) continue
    const iPower = yCount % 4 === 0 ? 1 : -1

    let trace = 0
    for (let row = 0; row < DIM; row += 1) {
      let col = row
      let factor = 1
      for (let q = 0; q < n; q += 1) {
        const bit = (row >> q) & 1
        const flips = letters[q] === 1 || letters[q] === 2
        const target = flips ? 1 - bit : bit
        factor *= PAULI[letters[q]].table[bit][target]
        col ^= (target ^ bit) << q
      }
      trace += factor * H[col][row]
    }

    const coefficient = (iPower * trace) / DIM
    if (Math.abs(coefficient) > tolerance) {
      terms.push({
        label: letters.map((l, q) => (l === 0 ? '' : `${PAULI[l].name}${q}`)).filter(Boolean).join(' ') || 'I',
        weight: letters.filter((l) => l !== 0).length,
        coefficient,
      })
    }
  }

  return terms.sort((a, b) => Math.abs(b.coefficient) - Math.abs(a.coefficient))
}

/**
 * Everything the qubit Hamiltonian needs for one bond length: the term list,
 * how many there are, the one-norm that sets the measurement cost, and the
 * ground state energy read off the matrix itself.
 *
 * The identity term is left out of the one-norm on purpose. It is a known
 * constant, so no measurement is spent on it, and including it would inflate
 * the shot estimate by a factor of several for no reason.
 */
export function h2QubitHamiltonian(r) {
  const H = h2Hamiltonian(r)
  const terms = pauliDecomposition(H)
  const identity = terms.find((t) => t.label === 'I')
  return {
    r,
    terms,
    termCount: terms.length,
    oneNorm: terms.reduce((sum, t) => (t.label === 'I' ? sum : sum + Math.abs(t.coefficient)), 0),
    constant: identity ? identity.coefficient : 0,
    groundEnergy: symmetricEigenvalues(H)[0],
  }
}

/* -- The measurement budget ---------------------------------------------- */

/**
 * Chemical accuracy: 1 kcal/mol, in Hartree.
 *
 * This is not a convention picked for tidiness. Reaction rates depend
 * exponentially on energy differences, so an error much larger than this
 * changes a predicted rate by orders of magnitude and the calculation stops
 * being about chemistry.
 */
export const CHEMICAL_ACCURACY = 0.0016

/**
 * Roughly how many measurements a variational calculation needs to pin the
 * energy down to `epsilon`.
 *
 * Each circuit run returns one sample of one term, worth plus or minus its
 * own coefficient, so the variance of the total is set by the coefficients'
 * one-norm and the error falls off as one over the square root of the shot
 * count. Inverting that gives the square law below. Real implementations do
 * better by grouping terms that can be measured together, which is why the
 * figure reports a grouped estimate alongside the plain one, and worse by
 * needing this whole budget again at every step the optimizer takes.
 */
export function shotsForAccuracy(oneNorm, epsilon = CHEMICAL_ACCURACY) {
  return (oneNorm / epsilon) ** 2
}

/**
 * The saving from measuring commuting terms together.
 *
 * Terms that commute qubit-wise can be read off one circuit run, so the
 * number of independent measurements falls. A factor of ten is the modest
 * end of what is reported for small molecules and it is used here as a
 * deliberately conservative illustration rather than as a computed result,
 * which is why the figure labels it as such.
 */
export const GROUPING_FACTOR = 10

/* -- The verdict table --------------------------------------------------- */

export const CHEM_CLAIMS = Object.freeze([
  {
    id: 'exact',
    claim: 'A quantum computer solves chemistry exactly.',
    holds: false,
    why: 'It solves the problem exactly within a chosen basis set, which is a different thing. This chapter\'s own calculation shows the gap: the exact energy of H2 in the STO-3G basis is about -1.137 Hartree, and the true energy is about -1.174. The remaining 37 millihartree is basis set error, it is more than twenty times chemical accuracy, and no quantum algorithm removes it. A bigger basis does, and a bigger basis costs more qubits.',
  },
  {
    id: 'hartree-fock',
    claim: 'Classical methods already work, so quantum chemistry on a quantum computer solves a solved problem.',
    holds: false,
    why: 'Classical methods work extremely well where one electron configuration dominates. The dissociation figure shows where that stops: as the bond stretches, the weight of the second configuration in the true wavefunction climbs toward a half, and the mean-field error grows to many times chemical accuracy. Bond breaking, transition metals and excited states are the cases nobody has a reliable cheap classical method for, and they are the cases people care about.',
  },
  {
    id: 'exponential',
    claim: 'The classical problem is exponentially hard, so a quantum computer gives an exponential speedup.',
    holds: false,
    why: 'The exact classical method is exponential and nobody uses it past small systems. The methods actually used, coupled cluster and its relatives, are polynomial and often accurate, so the comparison a speedup claim needs is against those, not against exact diagonalization. On top of that a quantum algorithm needs a good starting state, and preparing one is itself hard for exactly the strongly correlated systems where the classical methods struggle.',
  },
  {
    id: 'qubit-count',
    claim: 'The main obstacle is the number of qubits.',
    holds: false,
    why: 'The qubit count is the least alarming number in this chapter. An interesting molecule needs a hundred or so, which is within reach. The measurement figure shows what actually blocks the variational route: the shots needed for one energy evaluation at chemical accuracy run into the millions, and the optimizer needs thousands of evaluations. Time, not width, is the binding constraint.',
  },
  {
    id: 'mapping',
    claim: 'The Jordan-Wigner mapping is the natural way to put a molecule on a qubit register.',
    holds: true,
    why: 'It is the natural one, in the precise sense that it stores exactly what you would store: one qubit per spin orbital, holding whether that orbital is occupied. The price is the Z string it needs to keep the antisymmetry right, which this chapter measures as N qubits in the worst case against Bravyi-Kitaev\'s log2(N) + 1. Natural and cheapest are not the same thing, and which one wins depends on the device.',
  },
])

export const CHEM_FACTS = Object.freeze([
  { k: 'Chemical accuracy', v: '1.6 millihartree, or 1 kcal/mol: the error at which a predicted rate stops being useful' },
  { k: 'Operator weight', v: 'N qubits under Jordan-Wigner, exactly log2(N) + 1 under Bravyi-Kitaev' },
  { k: 'The classical wall', v: 'The exact method scales as the number of ways to place the electrons, which is 10^30 for FeMoco' },
  { k: 'The real bottleneck', v: 'Measurement: millions of shots per energy, thousands of energies per optimization' },
])
