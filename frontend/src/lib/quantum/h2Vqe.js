// VQE for the ground state of H2 in a minimal (STO-3G) basis.
//
// The chemistry is computed here, not looked up: the Gaussian integrals are
// evaluated from the Szabo and Ostlund formulas at whatever bond length the
// student picks, so the bond-length slider moves real physics. At R = 1.4 bohr
// this reproduces the textbook values S12 = 0.6593, T11 = 0.7600,
// (11|11) = 0.7746, (11|22) = 0.5697 and (12|12) = 0.2970, a Hartree-Fock
// energy of -1.116684 Ha and an exact energy of -1.137270 Ha.
//
// Conventions, shared with the project's code track
// (backend/content/projects/vqe-ground-state-chemistry.json):
//   - after the symmetry reduction the problem is ONE qubit: |0> is the
//     Hartree-Fock determinant (both electrons in the bonding orbital) and
//     |1> is the double excitation into the antibonding orbital;
//   - H = gI I + gZ Z + gX X, with gI = (a + b)/2, gZ = (a - b)/2, gX = K,
//     where a and b are the energies of those two determinants and K is the
//     coupling between them;
//   - the ansatz is |psi(theta)> = RY(theta)|0>, so
//     E(theta) = gI + gZ cos(theta) + gX sin(theta).
// The old lab used cos(theta)|01> + sin(theta)|10>, an angle half the code
// track's, and a table of coefficients that disagreed with the code by more
// than chemical accuracy. This module is the one source for both.

const BOHR_PER_ANGSTROM = 1.8897261254578281
export const HARTREE_TO_MHA = 1000
/** Chemical accuracy: 1 kcal/mol, the error a prediction must beat to be useful. */
export const CHEMICAL_ACCURACY = 1.6e-3

// STO-3G hydrogen 1s: three Gaussians. These tabulated exponents already carry
// hydrogen's 1.24 scaling, so they are used as they are.
const ALPHA = [3.425250914, 0.6239137298, 0.1688554040]
const COEF = [0.1543289673, 0.5353281423, 0.4446345422]
// Each primitive is normalised, so the contraction coefficient absorbs it.
const D = COEF.map((c, i) => c * (2 * ALPHA[i] / Math.PI) ** 0.75)

/** The Boys function F0(t), which every one- and two-electron integral needs. */
export function boys0(t) {
  if (t < 1e-12) return 1
  const x = Math.sqrt(t)
  return (0.5 * Math.sqrt(Math.PI) * erf(x)) / x
}

/**
 * erf by its Maclaurin series in the form erf(x) = (2x/sqrt(pi)) e^{-x^2}
 * sum_n (2x^2)^n / (2n+1)!!. Every term is positive, so nothing cancels, and
 * it reaches double precision well before x = 5, past which erf is 1 to
 * within 1e-12. The usual short rational fits are only good to 1e-7, which is
 * visible in the integrals.
 */
function erf(x) {
  const sign = x < 0 ? -1 : 1
  const z = Math.abs(x)
  if (z > 5) return sign
  const zz = 2 * z * z
  let term = 1
  let sum = 1
  for (let n = 1; n < 200; n++) {
    term *= zz / (2 * n + 1)
    sum += term
    if (term < 1e-18 * sum) break
  }
  return sign * ((2 * z) / Math.sqrt(Math.PI)) * Math.exp(-z * z) * sum
}

/**
 * Overlap, kinetic, nuclear-attraction and two-electron integrals over the two
 * hydrogen 1s functions, with the nuclei a distance R (bohr) apart on a line.
 */
export function integrals(R) {
  const pos = [0, R]
  const S = [[0, 0], [0, 0]]
  const T = [[0, 0], [0, 0]]
  const V = [[0, 0], [0, 0]]
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const rab2 = (pos[i] - pos[j]) ** 2
      for (let p = 0; p < 3; p++) {
        for (let q = 0; q < 3; q++) {
          const a = ALPHA[p]; const b = ALPHA[q]
          const g = a + b
          const pre = D[p] * D[q]
          const k = Math.exp((-a * b / g) * rab2)
          const s = (Math.PI / g) ** 1.5 * k
          S[i][j] += pre * s
          T[i][j] += pre * ((a * b / g) * (3 - (2 * a * b / g) * rab2)) * s
          const P = (a * pos[i] + b * pos[j]) / g
          for (const C of pos) V[i][j] += pre * ((-2 * Math.PI / g) * k * boys0(g * (P - C) ** 2))
        }
      }
    }
  }
  // (ij|kl) in chemists' notation.
  const ERI = new Float64Array(16)
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      for (let k = 0; k < 2; k++) {
        for (let l = 0; l < 2; l++) {
          let tot = 0
          for (let p = 0; p < 3; p++) {
            for (let q = 0; q < 3; q++) {
              for (let r = 0; r < 3; r++) {
                for (let s = 0; s < 3; s++) {
                  const a = ALPHA[p]; const b = ALPHA[q]; const c = ALPHA[r]; const d = ALPHA[s]
                  const g1 = a + b; const g2 = c + d
                  const P = (a * pos[i] + b * pos[j]) / g1
                  const Q = (c * pos[k] + d * pos[l]) / g2
                  const k1 = Math.exp((-a * b / g1) * (pos[i] - pos[j]) ** 2)
                  const k2 = Math.exp((-c * d / g2) * (pos[k] - pos[l]) ** 2)
                  const t = (g1 * g2 / (g1 + g2)) * (P - Q) ** 2
                  tot += D[p] * D[q] * D[r] * D[s] * ((2 * Math.PI ** 2.5) / (g1 * g2 * Math.sqrt(g1 + g2))) * k1 * k2 * boys0(t)
                }
              }
            }
          }
          ERI[((i * 2 + j) * 2 + k) * 2 + l] = tot
        }
      }
    }
  }
  return { S, T, V, ERI }
}

const cache = new Map()

/**
 * The one-qubit Hamiltonian of H2 at bond length R (angstrom).
 *
 * The two molecular orbitals are the symmetric and antisymmetric combinations
 * of the atomic 1s functions. `a` is the energy of both electrons in the
 * bonding orbital (Hartree-Fock), `b` of both in the antibonding one, and `K`
 * couples them, so H is [[a, K], [K, b]] in that basis.
 */
export function h2Terms(angstrom) {
  const key = angstrom.toFixed(4)
  if (cache.has(key)) return cache.get(key)
  const R = angstrom * BOHR_PER_ANGSTROM
  const { S, T, V, ERI } = integrals(R)
  const s = S[0][1]
  const cg = 1 / Math.sqrt(2 * (1 + s))
  const cu = 1 / Math.sqrt(2 * (1 - s))
  const g = [cg, cg]
  const u = [cu, -cu]
  const h = [[T[0][0] + V[0][0], T[0][1] + V[0][1]], [T[1][0] + V[1][0], T[1][1] + V[1][1]]]
  const one = (w, x) => w[0] * (h[0][0] * x[0] + h[0][1] * x[1]) + w[1] * (h[1][0] * x[0] + h[1][1] * x[1])
  const two = (w, x, y, z) => {
    let t = 0
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) for (let l = 0; l < 2; l++) {
      t += w[i] * x[j] * y[k] * z[l] * ERI[((i * 2 + j) * 2 + k) * 2 + l]
    }
    return t
  }
  const nuclear = 1 / R
  const a = 2 * one(g, g) + two(g, g, g, g) + nuclear
  const b = 2 * one(u, u) + two(u, u, u, u) + nuclear
  const K = two(g, u, g, u)
  const gI = (a + b) / 2
  const gZ = (a - b) / 2
  const gX = K
  const out = {
    R: angstrom, a, b, K, gI, gZ, gX, overlap: s, nuclear,
    hf: a,
    exact: gI - Math.hypot(gZ, gX),
    highest: gI + Math.hypot(gZ, gX),
    correlation: a - (gI - Math.hypot(gZ, gX)),
  }
  cache.set(key, out)
  return out
}

/** E(theta) for |psi(theta)> = RY(theta)|0>. */
export const energyAt = ({ gI, gZ, gX }, theta) => gI + gZ * Math.cos(theta) + gX * Math.sin(theta)

/** The angle that minimises it, wrapped into (-pi, pi]. */
export function optimalTheta({ gZ, gX }) {
  const t = Math.atan2(gX, gZ) - Math.PI
  return t <= -Math.PI ? t + 2 * Math.PI : t
}

/**
 * dE/dtheta by the parameter-shift rule. For a single RY the rule is exact,
 * not an approximation: [E(theta + pi/2) - E(theta - pi/2)] / 2 equals the
 * derivative term by term.
 */
export const parameterShift = (terms, theta) =>
  (energyAt(terms, theta + Math.PI / 2) - energyAt(terms, theta - Math.PI / 2)) / 2

/** The same derivative in closed form, for the test to compare against. */
export const exactGradient = ({ gZ, gX }, theta) => -gZ * Math.sin(theta) + gX * Math.cos(theta)

// ── Measuring the energy the way hardware has to ─────────────────────────────
//
// Z and X do not commute, so one circuit cannot measure both: the shots are
// split between a Z-basis run and an X-basis run (a Hadamard, then the same
// measurement). The identity term costs nothing, it is a constant.

/** <Z> and <X> of the ansatz, before any noise. */
export const paulis = (theta) => ({ z: Math.cos(theta), x: Math.sin(theta) })

/**
 * Depolarising noise shrinks every Pauli expectation by the same factor, and
 * a readout error of r shrinks it by (1 - 2r). Both leave the identity term
 * alone, so the energy is pulled toward gI, which lies above the ground
 * state: noise biases a VQE energy up, and no number of shots removes it.
 * It does not move the best angle, because scaling both terms by the same
 * factor cannot change where the sum is smallest.
 */
export const noiseFactor = ({ depolarizing = 0, readout = 0 }) => (1 - depolarizing) * (1 - 2 * readout)

export function noisyEnergy(terms, theta, device) {
  const f = noiseFactor(device)
  return terms.gI + f * (terms.gZ * Math.cos(theta) + terms.gX * Math.sin(theta))
}

/**
 * The standard error of one energy estimate, with `shots` split evenly
 * between the two bases. Each Pauli measurement returns +1 or -1, so its
 * variance is 1 - <P>^2 and the two terms add in quadrature.
 */
export function energyStderr(terms, theta, shots, device = {}) {
  const f = noiseFactor(device)
  const { z, x } = paulis(theta)
  const per = Math.max(1, Math.floor(shots / 2))
  const varZ = (1 - (f * z) ** 2) / per
  const varX = (1 - (f * x) ** 2) / per
  return Math.sqrt(terms.gZ ** 2 * varZ + terms.gX ** 2 * varX)
}

/** One sampled energy: two binomial measurements, as a device would give. */
export function sampleEnergy(terms, theta, shots, device = {}, rng = Math.random) {
  const f = noiseFactor(device)
  const per = Math.max(1, Math.floor(shots / 2))
  const draw = (mean) => {
    const p0 = (1 + f * mean) / 2
    let ones = 0
    for (let i = 0; i < per; i++) if (rng() < p0) ones++
    return (2 * ones) / per - 1
  }
  const { z, x } = paulis(theta)
  return terms.gI + terms.gZ * draw(z) + terms.gX * draw(x)
}

// ── Optimisers ───────────────────────────────────────────────────────────────

/**
 * Gradient descent on the exact energy, using parameter-shift gradients.
 * Returns the whole trace so the lab can draw the convergence.
 */
export function descend(terms, theta0, { rate = 0.4, steps = 60, tol = 1e-7 } = {}) {
  let theta = theta0
  const trace = [{ theta, energy: energyAt(terms, theta) }]
  for (let i = 0; i < steps; i++) {
    const g = parameterShift(terms, theta)
    if (Math.abs(g) < tol) break
    theta -= rate * g
    trace.push({ theta, energy: energyAt(terms, theta), gradient: g })
  }
  return { theta, energy: energyAt(terms, theta), trace, evaluations: 2 * (trace.length - 1) }
}

/**
 * SPSA on the sampled energy: the optimiser a real device uses, because it
 * needs two energies per step whatever the number of parameters, and it
 * tolerates the noise on each one. Gains follow Spall's standard schedule.
 */
export function spsa(terms, theta0, {
  steps = 60, shots = 1000, device = {}, a = 0.6, c = 0.2, rng = Math.random,
} = {}) {
  let theta = theta0
  const trace = [{ theta, energy: sampleEnergy(terms, theta, shots, device, rng) }]
  let evaluations = 1
  for (let k = 0; k < steps; k++) {
    const ak = a / (k + 1 + 10) ** 0.602
    const ck = c / (k + 1) ** 0.101
    const delta = rng() < 0.5 ? -1 : 1
    const plus = sampleEnergy(terms, theta + ck * delta, shots, device, rng)
    const minus = sampleEnergy(terms, theta - ck * delta, shots, device, rng)
    evaluations += 2
    theta -= ak * ((plus - minus) / (2 * ck * delta))
    trace.push({ theta, energy: sampleEnergy(terms, theta, shots, device, rng) })
    evaluations += 1
  }
  return {
    theta,
    energy: energyAt(terms, theta),
    noisyEnergy: noisyEnergy(terms, theta, device),
    trace,
    evaluations,
    shotsUsed: evaluations * shots,
  }
}

/** The dissociation curve: Hartree-Fock and exact energies over a range of R. */
export function dissociation(from = 0.3, to = 2.5, step = 0.05) {
  const out = []
  for (let r = from; r <= to + 1e-9; r += step) {
    const t = h2Terms(Number(r.toFixed(4)))
    out.push({ R: t.R, hf: t.hf, exact: t.exact })
  }
  return out
}
