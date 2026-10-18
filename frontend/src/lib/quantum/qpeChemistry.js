// Quantum phase estimation on a real molecular Hamiltonian.
//
// The project this serves used to "estimate" an energy it had been handed: it
// turned a hard-coded -1.137 Ha into a phase gate, read the phase back, and
// then used -1.137 again to decide which branch of the answer to report. No
// Hamiltonian appeared anywhere. Here the Hamiltonian is H2's, computed from
// its integrals at whatever bond length the student picks (lib/quantum/
// h2Vqe.js, shared with the VQE project), and QPE runs on U = e^{-iH tau}.
//
// Conventions, shared with the code track
// (backend/content/projects/quantum-phase-estimation-chemistry.json):
//   - H = gI I + gZ Z + gX X on one qubit, |0> the Hartree-Fock determinant;
//   - U = exp(-i H tau). An eigenstate with energy E picks up e^{-i E tau},
//     written e^{2 pi i phi}, so phi = (-E tau / 2 pi) mod 1;
//   - n counting qubits q0..q(n-1), target q_n. Counting qubit j controls
//     U^(2^j). After the inverse QFT the register reads k = sum_j bit_j 2^j,
//     Qiskit's little-endian integer, and phi_hat = k / 2^n;
//   - the reported energy unwraps phi_hat into [-1/2, 1/2), so the energy
//     window is [-pi/tau, pi/tau). tau is chosen from a bound on the norm of
//     H that needs no diagonalisation, never from the answer.

import { h2Terms, CHEMICAL_ACCURACY } from './h2Vqe.js'

export { CHEMICAL_ACCURACY }

const TWO_PI = 2 * Math.PI

/* ── The molecule ───────────────────────────────────────── */

/**
 * The spectrum of the one-qubit H2 Hamiltonian, and how much of each
 * eigenstate the Hartree-Fock state |0> contains.
 *
 * H = gI + w (cos(a) Z + sin(a) X) with w = sqrt(gZ^2 + gX^2). Its eigenvectors
 * are RY(a)|0> (energy gI + w) and RY(a + pi)|0> (energy gI - w). The ground
 * state is the second, so the Hartree-Fock overlap with it is sin^2(a / 2).
 */
export function molecule(R) {
  const t = h2Terms(R)
  const w = Math.hypot(t.gZ, t.gX)
  const a = Math.atan2(t.gX, t.gZ)
  return {
    R,
    gI: t.gI,
    gZ: t.gZ,
    gX: t.gX,
    E0: t.gI - w,
    E1: t.gI + w,
    hf: t.hf,
    // RY angle that prepares the ground state from |0>.
    groundAngle: a + Math.PI,
    hfGround: Math.sin(a / 2) ** 2,
  }
}

/**
 * A bound on the spectrum that costs nothing: |gI| + |gZ| + |gX|, the sum of
 * the Pauli weights. Every eigenvalue lies inside [-bound, bound], so an energy
 * window at least that wide cannot alias. Real chemistry does exactly this,
 * because diagonalising H to choose tau would make the algorithm pointless.
 */
export const normBound = ({ gI, gZ, gX }) => Math.abs(gI) + Math.abs(gZ) + Math.abs(gX)

/** The evolution time that fits [-bound, bound) into one period, with a margin. */
export const safeTau = (mol, margin = 1.05) => Math.PI / (normBound(mol) * margin)

/* ── Phases and energies ────────────────────────────────── */

export const phaseOf = (E, tau) => {
  const x = (-E * tau) / TWO_PI
  return x - Math.floor(x)
}

/** Read a phase back as an energy in the window [-pi/tau, pi/tau). */
export function energyOf(phiHat, tau) {
  const wrapped = phiHat >= 0.5 ? phiHat - 1 : phiHat
  return (-TWO_PI * wrapped) / tau
}

/** Width of one outcome bin, in Hartree. */
export const binWidth = (tau, n) => TWO_PI / (tau * 2 ** n)

/** Is every eigenvalue inside the window, or does one alias onto another's phase? */
export const aliases = (mol, tau) => [mol.E0, mol.E1].some((E) => E < -Math.PI / tau || E >= Math.PI / tau)

/**
 * Counting qubits needed so the nearest bin is within chemical accuracy. The
 * worst case is a phase half a bin away, so the bin must be at most twice the
 * tolerance. This is the rounding floor only; leakage adds to it.
 */
export function bitsForAccuracy(tau, eps = CHEMICAL_ACCURACY) {
  return Math.ceil(Math.log2(TWO_PI / (tau * 2 * eps)))
}

/* ── The ideal distribution ─────────────────────────────── */

/**
 * P(k | phi) for n counting qubits: the squared Dirichlet kernel,
 *   |(1/2^n) sum_x e^{2 pi i x (phi - k/2^n)}|^2.
 * One spike when phi is a multiple of 1/2^n, leakage into the neighbours when
 * it is not.
 */
export function dirichlet(phi, k, n) {
  const N = 2 ** n
  const d = phi - k / N
  const frac = d - Math.round(d)
  if (Math.abs(frac) < 1e-12) return 1
  const num = Math.sin(Math.PI * N * d)
  const den = Math.sin(Math.PI * d)
  return (num * num) / (den * den * N * N)
}

/** Weights of the two eigenstates in the input RY(theta)|0>. */
export function inputWeights(mol, theta) {
  // <ground|RY(theta)|0> = cos((theta - groundAngle) / 2)
  const g = Math.cos((theta - mol.groundAngle) / 2) ** 2
  return { ground: g, excited: 1 - g }
}

/**
 * The exact outcome distribution. The input state is a mixture as far as the
 * counting register can tell: each eigenstate contributes its own Dirichlet
 * peak, weighted by its overlap with the input. This is why a poor input state
 * is not a small error but a wrong answer some fraction of the time.
 */
export function idealDistribution(mol, tau, n, theta = 0) {
  const { ground, excited } = inputWeights(mol, theta)
  const p0 = phaseOf(mol.E0, tau)
  const p1 = phaseOf(mol.E1, tau)
  const N = 2 ** n
  const out = new Float64Array(N)
  for (let k = 0; k < N; k += 1) out[k] = ground * dirichlet(p0, k, n) + excited * dirichlet(p1, k, n)
  return out
}

/** The outcome nearest the ground-state phase, and the energy it reports. */
export function nearestBin(mol, tau, n) {
  const N = 2 ** n
  const k = ((Math.round(phaseOf(mol.E0, tau) * N) % N) + N) % N
  return { k, energy: energyOf(k / N, tau) }
}

/**
 * The chance one run reports the ground energy within a tolerance. With a
 * Hartree-Fock input this cannot exceed the overlap however many qubits are
 * spent, which is the state-preparation problem in one number.
 */
export function successWithin(dist, mol, tau, n, tol = CHEMICAL_ACCURACY) {
  const N = 2 ** n
  let p = 0
  for (let k = 0; k < N; k += 1) if (Math.abs(energyOf(k / N, tau) - mol.E0) <= tol) p += dist[k]
  return p
}

/* ── The circuit, and what it costs ─────────────────────── */

/** Two-qubit gates in the inverse QFT: a pair per controlled phase, three per swap. */
export const qftCX = (n) => n * (n - 1) + 3 * Math.floor(n / 2)

/**
 * Two-qubit gate count for the whole circuit.
 *
 * A controlled single-qubit unitary costs two CNOTs. The toy Hamiltonian is one
 * qubit, so U^(2^j) is computed classically and applied as ONE controlled gate:
 * the `compressed` count. That shortcut does not exist for a real molecule,
 * where U^(2^j) means running the (Trotterised) evolution 2^j times, so the
 * honest count is 2^n - 1 controlled evolutions. Precision is paid for in
 * circuit depth, doubling with every bit.
 */
export function circuitCost(n, { compressed = true, cxPerU = 2 } = {}) {
  const uses = compressed ? n : 2 ** n - 1
  return { uses, ladderCx: uses * cxPerU, qftCx: qftCX(n), cx: uses * cxPerU + qftCX(n), qubits: n + 1 }
}

/**
 * The gate list, in the order Qiskit would run it. Every two-qubit entry says
 * how many CNOTs Qiskit spends on it, because that is where the noise goes.
 */
export function qpeGates(mol, tau, n, { theta = 0, compressed = true } = {}) {
  const gates = []
  for (let q = 0; q < n; q += 1) gates.push({ op: 'h', q })
  if (theta) gates.push({ op: 'ry', q: n, angle: theta })
  for (let j = 0; j < n; j += 1) {
    if (compressed) gates.push({ op: 'cu', c: j, t: n, time: tau * 2 ** j, cx: 2 })
    else for (let r = 0; r < 2 ** j; r += 1) gates.push({ op: 'cu', c: j, t: n, time: tau, cx: 2 })
  }
  // Inverse QFT: swaps first, then the textbook ladder, as in the code track.
  for (let q = 0; q < Math.floor(n / 2); q += 1) gates.push({ op: 'swap', a: q, b: n - q - 1, cx: 3 })
  for (let j = 0; j < n; j += 1) {
    for (let m = 0; m < j; m += 1) gates.push({ op: 'cp', c: m, t: j, angle: -Math.PI / 2 ** (j - m), cx: 2 })
    gates.push({ op: 'h', q: j })
  }
  return gates
}

/* ── A small statevector engine ─────────────────────────── */

// exp(-i H time) for the one-qubit Hamiltonian, as a 2x2 complex matrix.
function evolution(mol, time) {
  const w = Math.hypot(mol.gZ, mol.gX)
  const nz = w ? mol.gZ / w : 1
  const nx = w ? mol.gX / w : 0
  const c = Math.cos(w * time)
  const s = Math.sin(w * time)
  // e^{-i gI t} (c I - i s (nz Z + nx X))
  const pr = Math.cos(-mol.gI * time)
  const pi = Math.sin(-mol.gI * time)
  const m = [
    [c, -s * nz, 0, -s * nx],   // [re, im] of entry 00 then entry 01
    [0, -s * nx, c, s * nz],    // entry 10 then entry 11
  ]
  const mul = (re, im) => [re * pr - im * pi, re * pi + im * pr]
  const [a, b] = mul(m[0][0], m[0][1])
  const [cc, d] = mul(m[0][2], m[0][3])
  const [e, f] = mul(m[1][0], m[1][1])
  const [g, h] = mul(m[1][2], m[1][3])
  return [[a, b, cc, d], [e, f, g, h]]
}

function applyH(re, im, q) {
  const bit = 1 << q
  const r = Math.SQRT1_2
  for (let i = 0; i < re.length; i += 1) {
    if (i & bit) continue
    const j = i | bit
    const ar = re[i]; const ai = im[i]; const br = re[j]; const bi = im[j]
    re[i] = r * (ar + br); im[i] = r * (ai + bi)
    re[j] = r * (ar - br); im[j] = r * (ai - bi)
  }
}

function applyRY(re, im, q, angle) {
  const bit = 1 << q
  const c = Math.cos(angle / 2)
  const s = Math.sin(angle / 2)
  for (let i = 0; i < re.length; i += 1) {
    if (i & bit) continue
    const j = i | bit
    const ar = re[i]; const ai = im[i]; const br = re[j]; const bi = im[j]
    re[i] = c * ar - s * br; im[i] = c * ai - s * bi
    re[j] = s * ar + c * br; im[j] = s * ai + c * bi
  }
}

// Controlled 2x2 unitary: acts on the target only where the control is 1.
function applyCU(re, im, c, t, U) {
  const cb = 1 << c
  const tb = 1 << t
  const [[ur, ui, vr, vi], [wr, wi, xr, xi]] = U
  for (let i = 0; i < re.length; i += 1) {
    if (!(i & cb) || (i & tb)) continue
    const j = i | tb
    const ar = re[i]; const ai = im[i]; const br = re[j]; const bi = im[j]
    re[i] = ur * ar - ui * ai + vr * br - vi * bi
    im[i] = ur * ai + ui * ar + vr * bi + vi * br
    re[j] = wr * ar - wi * ai + xr * br - xi * bi
    im[j] = wr * ai + wi * ar + xr * bi + xi * br
  }
}

function applyCP(re, im, c, t, angle) {
  const mask = (1 << c) | (1 << t)
  const cr = Math.cos(angle)
  const ci = Math.sin(angle)
  for (let i = 0; i < re.length; i += 1) {
    if ((i & mask) !== mask) continue
    const ar = re[i]; const ai = im[i]
    re[i] = ar * cr - ai * ci
    im[i] = ar * ci + ai * cr
  }
}

function applySwap(re, im, a, b) {
  const ab = 1 << a
  const bb = 1 << b
  for (let i = 0; i < re.length; i += 1) {
    if ((i & ab) && !(i & bb)) {
      const j = (i & ~ab) | bb
      const tr = re[i]; re[i] = re[j]; re[j] = tr
      const ti = im[i]; im[i] = im[j]; im[j] = ti
    }
  }
}

// One Pauli on one qubit: 1 = X, 2 = Y, 3 = Z.
function applyPauli(re, im, q, which) {
  if (!which) return
  const bit = 1 << q
  for (let i = 0; i < re.length; i += 1) {
    if (which === 3) {
      if (i & bit) { re[i] = -re[i]; im[i] = -im[i] }
      continue
    }
    if (i & bit) continue
    const j = i | bit
    const ar = re[i]; const ai = im[i]; const br = re[j]; const bi = im[j]
    if (which === 1) {
      re[i] = br; im[i] = bi; re[j] = ar; im[j] = ai
    } else {
      // Y = [[0, -i], [i, 0]]
      re[i] = bi; im[i] = -br; re[j] = -ai; im[j] = ar
    }
  }
}

/**
 * Run the gate list once. With `kicks` (a function returning a Pauli pair or
 * null for each CNOT) it is one noisy trajectory; without, the ideal state.
 */
function run(mol, n, gates, kicks = null) {
  const dim = 2 ** (n + 1)
  const re = new Float64Array(dim)
  const im = new Float64Array(dim)
  re[0] = 1
  const cache = new Map()
  const kickPair = (a, b, count) => {
    if (!kicks) return
    for (let s = 0; s < count; s += 1) {
      const pair = kicks()
      if (pair) { applyPauli(re, im, a, pair[0]); applyPauli(re, im, b, pair[1]) }
    }
  }
  for (const g of gates) {
    if (g.op === 'h') applyH(re, im, g.q)
    else if (g.op === 'ry') applyRY(re, im, g.q, g.angle)
    else if (g.op === 'cu') {
      if (!cache.has(g.time)) cache.set(g.time, evolution(mol, g.time))
      applyCU(re, im, g.c, g.t, cache.get(g.time))
      kickPair(g.c, g.t, g.cx)
    } else if (g.op === 'cp') { applyCP(re, im, g.c, g.t, g.angle); kickPair(g.c, g.t, g.cx) }
    else if (g.op === 'swap') { applySwap(re, im, g.a, g.b); kickPair(g.a, g.b, g.cx) }
  }
  return { re, im }
}

/** Marginal over the counting register (the low n bits of the index). */
function countingMarginal({ re, im }, n) {
  const N = 2 ** n
  const out = new Float64Array(N)
  for (let i = 0; i < re.length; i += 1) out[i & (N - 1)] += re[i] * re[i] + im[i] * im[i]
  return out
}

/** The ideal distribution, by running the circuit rather than by formula. */
export function circuitDistribution(mol, tau, n, opts = {}) {
  return countingMarginal(run(mol, n, qpeGates(mol, tau, n, opts)), n)
}

function drawFrom(probs, rng) {
  const u = rng()
  let acc = 0
  for (let k = 0; k < probs.length; k += 1) {
    acc += probs[k]
    if (u <= acc) return k
  }
  return probs.length - 1
}

/**
 * Shots on a noisy device, by trajectories.
 *
 * `p2` is Qiskit's depolarizing_error(p2, 2) after every CNOT: with probability
 * p2 the pair is replaced by the maximally mixed state, which is the same as
 * applying one of the sixteen two-qubit Paulis uniformly at random. That
 * channel commutes with every unitary on the same two qubits, so kicking the
 * pair after the whole controlled gate is exactly equivalent to kicking it
 * after each CNOT inside Qiskit's decomposition: this is Aer's model, not an
 * approximation of it. `readout` flips each counting bit independently.
 * Single-qubit gate errors are left out, and the lab says so.
 *
 * A trajectory with no error at all gives the ideal distribution, so those
 * shots are drawn from it directly and only the unlucky ones are simulated.
 */
export function noisyCounts(mol, tau, n, { shots = 1000, p2 = 0, readout = 0, theta = 0, compressed = true, rng = Math.random } = {}) {
  const gates = qpeGates(mol, tau, n, { theta, compressed })
  const ideal = countingMarginal(run(mol, n, gates), n)
  const totalCx = gates.reduce((s, g) => s + (g.cx || 0), 0)
  const clean = (1 - p2) ** totalCx
  const counts = new Float64Array(2 ** n)
  for (let s = 0; s < shots; s += 1) {
    let k
    if (!p2 || rng() < clean) k = drawFrom(ideal, rng)
    else {
      // At least one CNOT failed. The first failure sits at position i with
      // probability proportional to (1 - p2)^i p2, truncated to the circuit;
      // every CNOT after it fails independently as usual.
      const u = rng()
      const first = Math.min(totalCx - 1, Math.floor(Math.log(1 - u * (1 - clean)) / Math.log(1 - p2)))
      let index = -1
      const kicks = () => {
        index += 1
        const hit = index === first || (index > first && rng() < p2)
        if (!hit) return null
        const which = Math.floor(rng() * 16)
        return [which & 3, which >> 2]
      }
      k = drawFrom(countingMarginal(run(mol, n, gates, kicks), n), rng)
    }
    if (readout) for (let b = 0; b < n; b += 1) if (rng() < readout) k ^= 1 << b
    counts[k] += 1
  }
  return counts
}

/** mulberry32, so tests and the code track can share a seeded stream. */
export function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let x = t
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}
