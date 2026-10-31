/**
 * Topological Matter (QTM 09): the numbers the chapter, its figures and
 * BerryPhaseLab draw from.
 *
 *  - winding numbers of closed curves, by summing angle steps
 *  - the Berry phase of a spin-1/2 on a cone, exact and as the gauge-invariant
 *    product of overlaps around a loop of N points
 *  - Aharonov-Bohm ring interference and its field period
 *  - the SSH chain: bulk bands, winding number, open chain spectrum and the
 *    edge state
 *  - the Qi-Wu-Zhang Chern insulator: Chern number by the Fukui-Hatsugai-Suzuki
 *    lattice method, bulk gap, and the spectrum of a strip
 *  - the integer quantum Hall resistance h/(νe²)
 *  - the Kitaev chain: bulk gap and the open chain spectrum
 *
 * Conventions follow Asbóth, Oroszlány and Pályi, A Short Course on
 * Topological Insulators (SSH and QWZ), and Berry (1984) for the Berry phase.
 * Energies are in units of the hopping unless a unit is given.
 */
import { symmetricEigenvalues } from '../quantum/eigen.js'
import { jacobiEigen } from '../quantum/quantumWalk.js'

// SI constants (2019 SI: h and e exact).
export const H_PLANCK = 6.62607015e-34
export const E_CHARGE = 1.602176634e-19
export const HBAR = H_PLANCK / (2 * Math.PI)
/** The flux quantum for a single electron, h/e, in webers. */
export const PHI0_E = H_PLANCK / E_CHARGE
/** The superconducting flux quantum h/2e, in webers. */
export const PHI0_SC = H_PLANCK / (2 * E_CHARGE)
/** The von Klitzing constant h/e², in ohms. */
export const R_K = H_PLANCK / (E_CHARGE * E_CHARGE)

const TAU = 2 * Math.PI
const deg = (r) => (r * 180) / Math.PI

/** Wrap an angle into (−π, π]. */
export function wrap(a) {
  let x = a % TAU
  if (x <= -Math.PI) x += TAU
  if (x > Math.PI) x -= TAU
  return x
}

// ── Winding numbers ──

/**
 * The winding number of a closed curve, given as N points [x, y] (the last
 * joins back to the first), around the point p. Sums the angle step between
 * neighbouring points, each wrapped into (−π, π], and divides by 2π.
 */
export function windingNumber(points, p = [0, 0]) {
  let total = 0
  const n = points.length
  for (let i = 0; i < n; i += 1) {
    const a = points[i]
    const b = points[(i + 1) % n]
    const ta = Math.atan2(a[1] - p[1], a[0] - p[0])
    const tb = Math.atan2(b[1] - p[1], b[0] - p[0])
    total += wrap(tb - ta)
  }
  return Math.round(total / TAU) + 0
}

/** The limaçon r = 1 + 2 cos t, which loops twice around points in its inner loop. */
export function limacon(n = 400) {
  return Array.from({ length: n }, (_, i) => {
    const t = (TAU * i) / n
    const r = 1 + 2 * Math.cos(t)
    return [r * Math.cos(t), r * Math.sin(t)]
  })
}

/** The test points of the winding figure, with the windings they give. */
export const WINDING_POINTS = [
  { key: 'inner', label: 'Inside the inner loop', p: [0.5, 0] },
  { key: 'outer', label: 'Inside the outer loop only', p: [2, 0] },
  { key: 'outside', label: 'Outside the curve', p: [-1, 0] },
]

/** Euler characteristic 2 − 2g of a closed surface with g holes. */
export const eulerCharacteristic = (g) => 2 - 2 * g

// ── Berry phase of a spin-1/2 ──

/** The spin-up state along the direction (θ, φ): (cos θ/2, e^{iφ} sin θ/2), as [re, im] pairs. */
export function spinState(theta, phi) {
  return [
    [Math.cos(theta / 2), 0],
    [Math.cos(phi) * Math.sin(theta / 2), Math.sin(phi) * Math.sin(theta / 2)],
  ]
}

const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const conj = (a) => [a[0], -a[1]]
/** ⟨u|v⟩ for vectors of [re, im] pairs. */
export function overlap(u, v) {
  let re = 0
  let im = 0
  for (let i = 0; i < u.length; i += 1) {
    const p = cmul(conj(u[i]), v[i])
    re += p[0]
    im += p[1]
  }
  return [re, im]
}

/** The solid angle 2π(1 − cos θ) a cone of half-angle θ cuts on the unit sphere. */
export const solidAngle = (theta) => TAU * (1 - Math.cos(theta))

/** The exact Berry phase −Ω/2 of a spin aligned with a field that sweeps a cone of half-angle θ, in radians. */
export const berryPhaseExact = (theta) => -solidAngle(theta) / 2

/**
 * The discrete Berry phase −arg(⟨n1|n2⟩⟨n2|n3⟩ ... ⟨nN|n1⟩) for N states
 * evenly spaced around the cone. Gauge invariant: each |nj⟩ appears once as a
 * bra and once as a ket, so any phase put on it cancels. Returned in
 * (−2π, 0], the range of −Ω/2, so it can be compared with the exact value.
 */
export function berryPhaseDiscrete(theta, N) {
  const states = Array.from({ length: N }, (_, j) => spinState(theta, (TAU * j) / N))
  let prod = [1, 0]
  for (let j = 0; j < N; j += 1) prod = cmul(prod, overlap(states[j], states[(j + 1) % N]))
  let g = -Math.atan2(prod[1], prod[0])
  if (g > 1e-12) g -= TAU
  return g
}

/** The Berry curvature of the aligned spin-1/2 per unit solid angle: 1/2 everywhere on the sphere. */
export const SPIN_CURVATURE = 0.5
/** Total curvature flux over the whole sphere divided by 2π: the spin-1/2 Chern number, 1. */
export const spinChern = () => (SPIN_CURVATURE * 4 * Math.PI) / TAU

export const berryDeg = (theta) => deg(berryPhaseExact(theta))
export const berryDiscreteDeg = (theta, N) => deg(berryPhaseDiscrete(theta, N))

// ── Aharonov-Bohm ──

/** The Aharonov-Bohm phase eΦ/ħ = 2πΦ/(h/e), in radians, for a flux Φ in webers. */
export const abPhase = (flux) => (E_CHARGE * flux) / HBAR

/** Ring transmission cos²(πΦ/Φ0) for an ideal two-arm ring, Φ0 = h/e. */
export const ringTransmission = (fluxQuanta) => Math.cos(Math.PI * fluxQuanta) ** 2

/** The field step that adds one flux quantum h/e through a ring of radius r (metres), in tesla. */
export const abFieldPeriod = (r, phi0 = PHI0_E) => phi0 / (Math.PI * r * r)

// ── SSH chain ──

/** d(k) = v + w e^{ik}, the off-diagonal element of the SSH Bloch Hamiltonian. */
export const sshD = (k, v, w) => [v + w * Math.cos(k), w * Math.sin(k)]

/** The SSH bulk bands ±|v + w e^{ik}|. */
export const sshEnergy = (k, v, w) => Math.hypot(...sshD(k, v, w))

/** The SSH bulk gap 2|v − w|. */
export const sshGap = (v, w) => 2 * Math.abs(v - w)

/** The winding number of d(k) around the origin as k runs once across the zone. */
export function sshWinding(v, w, n = 400) {
  if (Math.abs(v - w) < 1e-12) return null
  return windingNumber(Array.from({ length: n }, (_, i) => sshD((TAU * i) / n, v, w)))
}

/** The open SSH chain of N cells (2N sites): v inside each cell, w between cells. */
export function sshMatrix(N, v, w) {
  const n = 2 * N
  const M = Array.from({ length: n }, () => new Array(n).fill(0))
  for (let i = 0; i < n - 1; i += 1) {
    const t = i % 2 === 0 ? v : w
    M[i][i + 1] = t
    M[i + 1][i] = t
  }
  return M
}

/** The sorted energies of the open SSH chain. */
export const sshOpenSpectrum = (N, v, w) => symmetricEigenvalues(sshMatrix(N, v, w))

/** The two energies closest to zero of the open chain, as their absolute values, sorted. */
export function sshEdgeEnergies(N, v, w) {
  return sshOpenSpectrum(N, v, w).map(Math.abs).sort((a, b) => a - b).slice(0, 2)
}

/**
 * The zero mode of the semi-infinite chain lives on the A sites only and
 * shrinks by −v/w per cell. Its probability per cell falls by (v/w)², so the
 * localisation length in cells, for the probability, is 1/(2 ln(w/v)); for
 * the amplitude it is 1/ln(w/v).
 */
export const sshLocalisation = (v, w) => 1 / Math.log(w / v)

/**
 * The lowest positive state of the open chain, as probability per site.
 * Uses the full eigenvectors; returns the site weights of the state whose
 * energy is closest to zero from above.
 */
export function sshEdgeProfile(N, v, w) {
  const { values, vectors } = jacobiEigen(sshMatrix(N, v, w))
  let best = -1
  for (let k = 0; k < values.length; k += 1) {
    if (values[k] >= -1e-15 && (best < 0 || values[k] < values[best])) best = k
  }
  return vectors.map((row) => row[best] ** 2)
}

// ── Qi-Wu-Zhang Chern insulator ──

/** d(k) of H = sin kx σx + sin ky σy + (m + cos kx + cos ky) σz. */
export const qwzD = (kx, ky, m) => [Math.sin(kx), Math.sin(ky), m + Math.cos(kx) + Math.cos(ky)]

/** The lower-band eigenvector of d·σ, as [re, im] pairs; either of two gauges, chosen to avoid a zero. */
function lowerState(d) {
  const [dx, dy, dz] = d
  const D = Math.hypot(dx, dy, dz)
  const a = [[dx, -dy], [-(dz + D), 0]]
  const b = [[D - dz, 0], [-dx, -dy]]
  const na = Math.hypot(dx, dy, dz + D)
  const nb = Math.hypot(D - dz, dx, dy)
  const [v, nv] = na > nb ? [a, na] : [b, nb]
  return v.map((c) => [c[0] / nv, c[1] / nv])
}

/** The smallest |d(k)| on an L × L grid that includes 0 and π: half the bulk gap. */
export function qwzHalfGap(m, L = 60) {
  let min = Infinity
  for (let i = 0; i < L; i += 1) {
    for (let j = 0; j < L; j += 1) {
      min = Math.min(min, Math.hypot(...qwzD((TAU * i) / L, (TAU * j) / L, m)))
    }
  }
  return min
}

/** The QWZ bulk gap 2 min |d(k)|. */
export const qwzGap = (m, L = 60) => 2 * qwzHalfGap(m, L)

/**
 * The Chern number of the lower band by the Fukui-Hatsugai-Suzuki method
 * (J. Phys. Soc. Jpn. 74, 1674 (2005)). On an L × L grid of the zone, the
 * link variables U = ⟨u(k)|u(k + step)⟩/|...| are multiplied around each
 * plaquette; the phase of that product is the Berry flux through it, and the
 * sum over plaquettes is 2π times an integer for any grid fine enough. It is
 * gauge invariant, so the arbitrary phase of each eigenvector does not matter.
 * Returns null when the gap closes (m = 0 or ±2).
 */
export function qwzChern(m, L = 24) {
  if (qwzHalfGap(m) < 1e-9) return null
  const u = []
  for (let i = 0; i < L; i += 1) {
    u.push([])
    for (let j = 0; j < L; j += 1) u[i].push(lowerState(qwzD((TAU * i) / L, (TAU * j) / L, m)))
  }
  const link = (a, b) => {
    const o = overlap(a, b)
    const r = Math.hypot(o[0], o[1])
    return [o[0] / r, o[1] / r]
  }
  let total = 0
  for (let i = 0; i < L; i += 1) {
    for (let j = 0; j < L; j += 1) {
      const i1 = (i + 1) % L
      const j1 = (j + 1) % L
      let p = link(u[i][j], u[i1][j])
      p = cmul(p, link(u[i1][j], u[i1][j1]))
      p = cmul(p, link(u[i1][j1], u[i][j1]))
      p = cmul(p, link(u[i][j1], u[i][j]))
      total += Math.atan2(p[1], p[0])
    }
  }
  return Math.round(total / TAU) + 0
}

/**
 * The QWZ model on a strip: periodic in x (wavevector kx), Ny sites across
 * in y with open edges. In this basis every entry is real: the on-site block
 * is sin kx σx + (m + cos kx) σz, and the bond from row y + 1 back to row y is
 * T = (σz − iσy)/2 = [[1/2, −1/2], [1/2, −1/2]], since −iσy is real. So the
 * 2Ny × 2Ny Bloch matrix is real symmetric.
 */
export function qwzStripMatrix(kx, m, Ny) {
  const n = 2 * Ny
  const A = Array.from({ length: n }, () => new Array(n).fill(0))
  const T = [[0.5, -0.5], [0.5, -0.5]]
  for (let y = 0; y < Ny; y += 1) {
    const o = 2 * y
    A[o][o] = m + Math.cos(kx)
    A[o + 1][o + 1] = -(m + Math.cos(kx))
    A[o][o + 1] = Math.sin(kx)
    A[o + 1][o] = Math.sin(kx)
    if (y + 1 < Ny) {
      const p = o + 2
      for (let a = 0; a < 2; a += 1) {
        for (let b = 0; b < 2; b += 1) {
          A[o + a][p + b] += T[a][b]
          A[p + b][o + a] += T[a][b]
        }
      }
    }
  }
  return A
}

/** The sorted energies of the strip at one kx. */
export const qwzStripSpectrum = (kx, m, Ny) => symmetricEigenvalues(qwzStripMatrix(kx, m, Ny))

/** Every strip energy on nk + 1 values of kx across the zone, as [kx, E] points. */
export function qwzStripPoints(m, Ny, nk = 40) {
  const out = []
  for (let i = 0; i <= nk; i += 1) {
    const kx = -Math.PI + (TAU * i) / nk
    for (const E of qwzStripSpectrum(kx, m, Ny)) out.push([kx, E])
  }
  return out
}

/** The smallest |E| of the strip over a grid of kx: about zero when edge states cross the gap. */
export function qwzStripMinEnergy(m, Ny, nk = 40) {
  let min = Infinity
  for (let i = 0; i <= nk; i += 1) {
    const kx = -Math.PI + (TAU * i) / nk
    for (const E of qwzStripSpectrum(kx, m, Ny)) min = Math.min(min, Math.abs(E))
  }
  return min
}

// ── Quantum Hall ──

/** The Hall resistance h/(νe²) of the ν-th plateau, in ohms. */
export const hallResistance = (nu) => R_K / nu
/** The Hall conductance νe²/h, in siemens. */
export const hallConductance = (nu) => nu / R_K

// ── Kitaev chain ──

/** The Kitaev bulk bands ±√((2t cos k + μ)² + 4Δ² sin² k). */
export const kitaevEnergy = (k, mu, t = 1, delta = 1) =>
  Math.hypot(2 * t * Math.cos(k) + mu, 2 * delta * Math.sin(k))

/** The Kitaev chain is topological, with Majorana end modes, when |μ| < 2|t|. */
export const kitaevTopological = (mu, t = 1) => Math.abs(mu) < 2 * Math.abs(t)

/**
 * The Bogoliubov-de Gennes matrix of an open Kitaev chain of N sites:
 * [[h, D], [−D, −h]], h the hopping and chemical potential, D the
 * antisymmetric p-wave pairing. Real symmetric for real t, Δ and μ.
 */
export function kitaevBdG(N, mu, t = 1, delta = 1) {
  const n = 2 * N
  const M = Array.from({ length: n }, () => new Array(n).fill(0))
  for (let i = 0; i < N; i += 1) {
    M[i][i] = -mu
    M[i + N][i + N] = mu
    if (i + 1 < N) {
      M[i][i + 1] = -t
      M[i + 1][i] = -t
      M[i + N][i + N + 1] = t
      M[i + N + 1][i + N] = t
      M[i][i + 1 + N] = delta
      M[i + 1][i + N] = -delta
      M[i + 1 + N][i] = delta
      M[i + N][i + 1] = -delta
    }
  }
  return M
}

/** The BdG energies of the open chain that are ≥ 0, sorted: the quasiparticle energies. */
export function kitaevOpenEnergies(N, mu, t = 1, delta = 1) {
  return symmetricEigenvalues(kitaevBdG(N, mu, t, delta)).filter((_, i) => i >= N)
}

/** The lowest quasiparticle energy of the open chain: about zero in the topological phase. */
export const kitaevLowest = (N, mu, t = 1, delta = 1) => Math.abs(kitaevOpenEnergies(N, mu, t, delta)[0])

/** The bulk gap of the Kitaev chain, 2 min over k of the band energy. */
export function kitaevBulkGap(mu, t = 1, delta = 1, nk = 2000) {
  let min = Infinity
  for (let i = 0; i <= nk; i += 1) min = Math.min(min, kitaevEnergy((Math.PI * i) / nk, mu, t, delta))
  return 2 * min
}

// Defaults the figures and the lab share.
export const SSH_N = 10
export const STRIP_NY = 12
