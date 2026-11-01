/**
 * Crystal Structure: the maths behind the first lesson of the Solid State
 * Physics elective (CrystalStructureChapter.jsx, its figures and CrystalLab).
 *
 * Conventions shared with the Phonons and Electrons in Solids lessons:
 * lattice constant a, primitive vectors a1, a2, a3, reciprocal vectors b_i
 * with a_i · b_j = 2π δ_ij (the physics convention), Miller indices (hkl),
 * interplanar spacing d_hkl, Bragg's law 2d sin θ = nλ. Lengths are in
 * ångström, so reciprocal lengths are in Å⁻¹.
 *
 * Follows Kittel (crystal structure, reciprocal lattice), Ashcroft and
 * Mermin (crystal lattices, the reciprocal lattice, X-ray diffraction) and
 * Marder. The powder pattern is a simplified model: equal point atoms, no
 * atomic form factor and no temperature factor, so only peak positions and
 * which peaks are missing are exact.
 */
import { seededRng } from '../quantum/densityMatrix.js'

export const CU_KALPHA = 1.5406 // Å, the copper Kα line used in most lab diffractometers
export const MO_KALPHA = 0.7107 // Å
const AMU = 1.66053906660e-27 // kg

const deg = (r) => (r * 180) / Math.PI
const rad = (d) => (d * Math.PI) / 180

// ── Bravais lattices ──────────────────────────────────────────────────────

/** The five 2D Bravais lattices. */
export const BRAVAIS_2D = [
  { key: 'oblique', name: 'Oblique', rule: 'a ≠ b, angle not 90° or 120°' },
  { key: 'rectangular', name: 'Rectangular', rule: 'a ≠ b, angle 90°' },
  { key: 'centred', name: 'Centred rectangular', rule: 'a ≠ b, angle 90°, an extra point at the centre' },
  { key: 'square', name: 'Square', rule: 'a = b, angle 90°' },
  { key: 'hexagonal', name: 'Hexagonal', rule: 'a = b, angle 120°' },
]

/** The fourteen 3D Bravais lattices, grouped by the seven crystal systems. */
export const BRAVAIS_3D = [
  { system: 'Triclinic', centring: 'P', rule: 'a ≠ b ≠ c, no angle fixed' },
  { system: 'Monoclinic', centring: 'P', rule: 'α = γ = 90°, β not 90°' },
  { system: 'Monoclinic', centring: 'C', rule: 'α = γ = 90°, β not 90°' },
  { system: 'Orthorhombic', centring: 'P', rule: 'a ≠ b ≠ c, all angles 90°' },
  { system: 'Orthorhombic', centring: 'C', rule: 'a ≠ b ≠ c, all angles 90°' },
  { system: 'Orthorhombic', centring: 'I', rule: 'a ≠ b ≠ c, all angles 90°' },
  { system: 'Orthorhombic', centring: 'F', rule: 'a ≠ b ≠ c, all angles 90°' },
  { system: 'Tetragonal', centring: 'P', rule: 'a = b ≠ c, all angles 90°' },
  { system: 'Tetragonal', centring: 'I', rule: 'a = b ≠ c, all angles 90°' },
  { system: 'Trigonal', centring: 'R', rule: 'a = b = c, α = β = γ not 90°' },
  { system: 'Hexagonal', centring: 'P', rule: 'a = b ≠ c, α = β = 90°, γ = 120°' },
  { system: 'Cubic', centring: 'P', rule: 'a = b = c, all angles 90°' },
  { system: 'Cubic', centring: 'I', rule: 'a = b = c, all angles 90°' },
  { system: 'Cubic', centring: 'F', rule: 'a = b = c, all angles 90°' },
]

export const CENTRING_NAMES = { P: 'primitive', C: 'base-centred', I: 'body-centred', F: 'face-centred', R: 'rhombohedral' }

/**
 * Primitive vectors of a 2D Bravais lattice. `ratio` is b/a and `gamma` the
 * angle between a and b in degrees (oblique only).
 */
export function lattice2D(type, { a = 1, ratio = 1.5, gamma = 70 } = {}) {
  const b = a * ratio
  switch (type) {
    case 'square': return { a1: [a, 0], a2: [0, a] }
    case 'rectangular': return { a1: [a, 0], a2: [0, b] }
    case 'centred': return { a1: [a, 0], a2: [a / 2, b / 2], conventional: [[a, 0], [0, b]] }
    case 'hexagonal': return { a1: [a, 0], a2: [-a / 2, (a * Math.sqrt(3)) / 2] }
    case 'oblique': return { a1: [a, 0], a2: [b * Math.cos(rad(gamma)), b * Math.sin(rad(gamma))] }
    default: throw new Error(`Unknown 2D lattice ${type}`)
  }
}

const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0)
const norm = (u) => Math.sqrt(dot(u, u))
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
const scale = (u, s) => u.map((x) => x * s)
const add = (u, v) => u.map((x, i) => x + v[i])

export const length = norm

/** Area of the 2D cell spanned by a1 and a2. */
export const cellArea = (a1, a2) => Math.abs(a1[0] * a2[1] - a1[1] * a2[0])

/** Volume of the 3D cell spanned by a1, a2, a3. */
export const cellVolume = (a1, a2, a3) => Math.abs(dot(a1, cross(a2, a3)))

/** Lattice points n a1 + m a2 within a disc of radius R about the origin. */
export function latticePoints(a1, a2, R) {
  const out = []
  const nMax = Math.ceil((2 * R) / Math.min(norm(a1), norm(a2))) + 2
  for (let n = -nMax; n <= nMax; n += 1) {
    for (let m = -nMax; m <= nMax; m += 1) {
      const p = add(scale(a1, n), scale(a2, m))
      if (norm(p) <= R + 1e-9) out.push({ n, m, p })
    }
  }
  return out
}

// ── Wigner-Seitz cells and Brillouin zones ────────────────────────────────

/** Clip a convex polygon to the half-plane x · g ≤ |g|²/2 (Sutherland-Hodgman). */
function clip(poly, g) {
  const c = dot(g, g) / 2
  const inside = (p) => dot(p, g) <= c + 1e-12
  const out = []
  for (let i = 0; i < poly.length; i += 1) {
    const p = poly[i]
    const q = poly[(i + 1) % poly.length]
    const pin = inside(p)
    const qin = inside(q)
    if (pin) out.push(p)
    if (pin !== qin) {
      const t = (c - dot(p, g)) / dot(add(q, scale(p, -1)), g)
      out.push(add(p, scale(add(q, scale(p, -1)), t)))
    }
  }
  return out
}

/**
 * The Wigner-Seitz cell of the 2D lattice spanned by a1 and a2: every point
 * closer to the origin than to any other lattice point. Built by cutting
 * with the perpendicular bisector of each nearby lattice vector.
 * Returns the vertices in order, with near-duplicates removed.
 */
export function wignerSeitz2D(a1, a2) {
  const L = 4 * (norm(a1) + norm(a2))
  let poly = [[-L, -L], [L, -L], [L, L], [-L, L]]
  for (let n = -3; n <= 3; n += 1) {
    for (let m = -3; m <= 3; m += 1) {
      if (n === 0 && m === 0) continue
      poly = clip(poly, add(scale(a1, n), scale(a2, m)))
    }
  }
  const tol = 1e-9 * (norm(a1) + norm(a2))
  const out = []
  for (const p of poly) {
    if (!out.some((q) => norm(add(p, scale(q, -1))) < tol)) out.push(p)
  }
  // Drop vertices that sit on a straight edge (collinear with neighbours).
  const corners = out.filter((p, i) => {
    const prev = out[(i - 1 + out.length) % out.length]
    const next = out[(i + 1) % out.length]
    const turn = (p[0] - prev[0]) * (next[1] - p[1]) - (p[1] - prev[1]) * (next[0] - p[0])
    return Math.abs(turn) > 1e-9 * (norm(a1) + norm(a2)) ** 2
  })
  return corners
}

/** Shoelace area of a polygon. */
export function polygonArea(poly) {
  let s = 0
  for (let i = 0; i < poly.length; i += 1) {
    const p = poly[i]
    const q = poly[(i + 1) % poly.length]
    s += p[0] * q[1] - q[0] * p[1]
  }
  return Math.abs(s) / 2
}

/** Reciprocal vectors in 2D, with a_i · b_j = 2π δ_ij. */
export function reciprocal2D(a1, a2) {
  const det = a1[0] * a2[1] - a1[1] * a2[0]
  return {
    b1: [(2 * Math.PI * a2[1]) / det, (-2 * Math.PI * a2[0]) / det],
    b2: [(-2 * Math.PI * a1[1]) / det, (2 * Math.PI * a1[0]) / det],
  }
}

/** Reciprocal vectors in 3D, with a_i · b_j = 2π δ_ij. */
export function reciprocal3D(a1, a2, a3) {
  const v = dot(a1, cross(a2, a3))
  return {
    b1: scale(cross(a2, a3), (2 * Math.PI) / v),
    b2: scale(cross(a3, a1), (2 * Math.PI) / v),
    b3: scale(cross(a1, a2), (2 * Math.PI) / v),
  }
}

/** The first Brillouin zone in 2D: the Wigner-Seitz cell of the reciprocal lattice. */
export function brillouinZone2D(a1, a2) {
  const { b1, b2 } = reciprocal2D(a1, a2)
  return wignerSeitz2D(b1, b2)
}

/** The first Brillouin zone of a 1D chain of spacing a: from −π/a to π/a. */
export const zone1D = (a) => [-Math.PI / a, Math.PI / a]

/** Everything the lattice figures and the lab show for one 2D lattice. */
export function lattice2DReport(type, opts) {
  const { a1, a2 } = lattice2D(type, opts)
  const ws = wignerSeitz2D(a1, a2)
  const { b1, b2 } = reciprocal2D(a1, a2)
  const bz = wignerSeitz2D(b1, b2)
  return {
    a1, a2, b1, b2, ws, bz,
    area: cellArea(a1, a2),
    wsArea: polygonArea(ws),
    bzArea: polygonArea(bz),
    wsSides: ws.length,
    bzSides: bz.length,
  }
}

// ── Cubic cells ───────────────────────────────────────────────────────────

/** Fractional positions of the atoms in one conventional cubic cell. */
export const BASES = {
  sc: [[0, 0, 0]],
  bcc: [[0, 0, 0], [0.5, 0.5, 0.5]],
  fcc: [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]],
  diamond: [
    [0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0],
    [0.25, 0.25, 0.25], [0.25, 0.75, 0.75], [0.75, 0.25, 0.75], [0.75, 0.75, 0.25],
  ],
}

export const STRUCTURE_NAMES = { sc: 'Simple cubic', bcc: 'Body-centred cubic', fcc: 'Face-centred cubic', diamond: 'Diamond' }

/**
 * Atoms per conventional cell, nearest-neighbour count, nearest-neighbour
 * distance in units of a, and packing fraction (touching hard spheres).
 */
export const CUBIC = {
  sc: { atoms: 1, coordination: 6, nn: 1, packing: Math.PI / 6 },
  bcc: { atoms: 2, coordination: 8, nn: Math.sqrt(3) / 2, packing: (Math.sqrt(3) * Math.PI) / 8 },
  fcc: { atoms: 4, coordination: 12, nn: 1 / Math.SQRT2, packing: Math.PI / (3 * Math.SQRT2) },
  diamond: { atoms: 8, coordination: 4, nn: Math.sqrt(3) / 4, packing: (Math.sqrt(3) * Math.PI) / 16 },
}

/** Count atoms per cell from shares: 8 corners × 1/8, faces × 1/2, body × 1. */
export function atomsPerCell({ corners = 8, faces = 0, body = 0 }) {
  return corners / 8 + faces / 2 + body
}

/** Packing fraction from a basis: atoms × (4/3)π r³ / a³ with r = half the nearest-neighbour distance. */
export function packingFromBasis(structure) {
  const { atoms, nn } = CUBIC[structure]
  const r = nn / 2
  return (atoms * (4 / 3) * Math.PI * r ** 3)
}

/** Primitive vectors of the cubic Bravais lattices (lattice constant a). */
export function cubicPrimitive(type, a = 1) {
  const h = a / 2
  if (type === 'sc') return [[a, 0, 0], [0, a, 0], [0, 0, a]]
  if (type === 'bcc') return [[-h, h, h], [h, -h, h], [h, h, -h]]
  if (type === 'fcc') return [[0, h, h], [h, 0, h], [h, h, 0]]
  throw new Error(`No primitive vectors for ${type}`)
}

/** Mass density in g/cm³ from the lattice constant (Å), atoms per cell and atomic mass (u). */
export function density(a, atoms, massU) {
  const kg = atoms * massU * AMU
  const m3 = (a * 1e-10) ** 3
  return kg / m3 / 1000
}

// ── Planes, d-spacing and diffraction ─────────────────────────────────────

/** Interplanar spacing of the (hkl) planes of a cubic crystal. */
export const dSpacing = (a, h, k, l) => a / Math.sqrt(h * h + k * k + l * l)

/** Spacing of the (hk) lines of a 2D square lattice. */
export const dSpacing2D = (a, h, k) => a / Math.sqrt(h * h + k * k)

/** Bragg angle θ in degrees for first-order reflection, or null if λ > 2d. */
export function braggTheta(d, lambda, n = 1) {
  const s = (n * lambda) / (2 * d)
  return s > 1 ? null : deg(Math.asin(s))
}

/** The structure factor |F| for equal point atoms at the basis positions. */
export function structureFactor(structure, h, k, l) {
  let re = 0
  let im = 0
  for (const [x, y, z] of BASES[structure]) {
    const ph = 2 * Math.PI * (h * x + k * y + l * z)
    re += Math.cos(ph)
    im -= Math.sin(ph)
  }
  return Math.hypot(re, im)
}

/** The textbook selection rules, written out. structureFactor agrees with them. */
export function allowed(structure, h, k, l) {
  const allEven = h % 2 === 0 && k % 2 === 0 && l % 2 === 0
  const allOdd = Math.abs(h % 2) === 1 && Math.abs(k % 2) === 1 && Math.abs(l % 2) === 1
  if (structure === 'sc') return true
  if (structure === 'bcc') return (h + k + l) % 2 === 0
  if (structure === 'fcc') return allEven || allOdd
  if (structure === 'diamond') return allOdd || (allEven && (h + k + l) % 4 === 0)
  throw new Error(`Unknown structure ${structure}`)
}

/** Number of distinct (±h, ±k, ±l) permutations: the multiplicity of a powder line. */
export function multiplicity(h, k, l) {
  const seen = new Set()
  const perms = [[h, k, l], [h, l, k], [k, h, l], [k, l, h], [l, h, k], [l, k, h]]
  for (const [x, y, z] of perms) {
    for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
      seen.add(`${sx * x},${sy * y},${sz * z}`)
    }
  }
  return seen.size
}

export const millerText = (h, k, l) => `(${h}${k}${l})`

/**
 * A generic fall-off of scattered intensity with sin θ / λ, standing in for
 * the squared atomic form factor and the thermal factor together. Real
 * atoms scatter less at high angle because their electron cloud has a size;
 * this one curve is a rough stand-in, so relative heights are approximate.
 */
export const fallOff = (s) => Math.exp(-10 * s * s)

/**
 * The powder pattern of a cubic crystal: one line per family {hkl} with
 * h ≥ k ≥ l ≥ 0, in order of h² + k² + l², with its spacing, Bragg angle,
 * whether it is allowed, and a simplified intensity (multiplicity × |F|² ×
 * the Lorentz-polarisation factor), scaled so the strongest line is 100.
 */
export function powderPattern(structure, a, lambda, maxIndex = 4) {
  const lines = []
  for (let h = 0; h <= maxIndex; h += 1) {
    for (let k = 0; k <= h; k += 1) {
      for (let l = 0; l <= k; l += 1) {
        if (h + k + l === 0) continue
        const d = dSpacing(a, h, k, l)
        const theta = braggTheta(d, lambda)
        const F = structureFactor(structure, h, k, l)
        const ok = F > 1e-6
        let I = 0
        if (ok && theta !== null) {
          const t = rad(theta)
          const lp = (1 + Math.cos(2 * t) ** 2) / (Math.sin(t) ** 2 * Math.cos(t))
          I = multiplicity(h, k, l) * F * F * lp * fallOff(Math.sin(t) / lambda)
        }
        lines.push({ hkl: [h, k, l], label: millerText(h, k, l), s: h * h + k * k + l * l, d, theta, twoTheta: theta === null ? null : 2 * theta, allowed: ok, F, I })
      }
    }
  }
  lines.sort((x, y) => x.s - y.s || y.hkl[0] - x.hkl[0])
  const top = Math.max(1e-12, ...lines.map((x) => x.I))
  return lines.map((x) => ({ ...x, I: (100 * x.I) / top }))
}

/** A typical diffractometer scans 2θ up to about 150°. */
export const MAX_TWO_THETA = 150

/** Only the lines a measurement would show: allowed, reachable (λ < 2d) and inside the scan. */
export const visibleLines = (structure, a, lambda, maxIndex = 4) =>
  powderPattern(structure, a, lambda, maxIndex).filter((x) => x.allowed && x.theta !== null && x.twoTheta <= MAX_TWO_THETA)

/** The lattice constant recovered from one indexed peak: a = d √(h² + k² + l²). */
export function aFromPeak(twoTheta, lambda, h, k, l) {
  const d = lambda / (2 * Math.sin(rad(twoTheta / 2)))
  return d * Math.sqrt(h * h + k * k + l * l)
}

/** Materials the diffraction bench offers. Lattice constants at room temperature, in Å. */
export const MATERIALS = {
  copper: { label: 'Copper', structure: 'fcc', a: 3.615, mass: 63.546 },
  iron: { label: 'Iron', structure: 'bcc', a: 2.8665, mass: 55.845 },
  polonium: { label: 'Polonium', structure: 'sc', a: 3.359, mass: 209 },
  silicon: { label: 'Silicon', structure: 'diamond', a: 5.431, mass: 28.0855 },
  diamond: { label: 'Diamond', structure: 'diamond', a: 3.567, mass: 12.011 },
}

// ── Laue condition and the Ewald construction, in 2D ──────────────────────

/**
 * The Ewald construction for a 2D square lattice of spacing a (Å). The
 * incident wavevector k has length 2π/λ and points at angle phi (degrees,
 * from +x). Its tip sits at the reciprocal origin, so the circle of radius
 * |k| is centred at −k. A reciprocal point G on the circle satisfies the
 * Laue condition |k + G| = |k|, which is Bragg's law. `tol` is the relative
 * miss allowed.
 */
export function ewald2D(a, lambda, phi, { range = 4, tol = 0.01 } = {}) {
  const kmag = (2 * Math.PI) / lambda
  const k = [kmag * Math.cos(rad(phi)), kmag * Math.sin(rad(phi))]
  const b = (2 * Math.PI) / a
  const hits = []
  const points = []
  for (let h = -range; h <= range; h += 1) {
    for (let l = -range; l <= range; l += 1) {
      const G = [h * b, l * b]
      const miss = (norm(add(k, G)) - kmag) / kmag
      const hit = (h !== 0 || l !== 0) && Math.abs(miss) < tol
      points.push({ h, l, G, miss, hit })
      if (hit) hits.push({ h, l, G, miss, kOut: add(k, G) })
    }
  }
  return { k, kmag, b, centre: scale(k, -1), points, hits }
}

/** The incidence angle (degrees, from +x) at which the (1, 0) point of a square lattice meets the circle. */
export function laueAngle10(a, lambda) {
  const c = -lambda / (2 * a)
  return Math.abs(c) > 1 ? null : deg(Math.acos(c))
}

// ── Order: crystal against glass ──────────────────────────────────────────

function gauss(rng) {
  const u = Math.max(rng(), 1e-12)
  const v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/**
 * A 1D chain of atoms whose bond lengths are a + δ, with δ Gaussian of
 * spread sigma. sigma = 0 is a crystal. For sigma > 0 the near neighbours
 * stay at about a (short-range order), but the error in the n-th neighbour's
 * position grows as sigma √n, so long-range order is lost: a model glass.
 */
export function chain1D(nAtoms, a, sigma, seed = 1) {
  const rng = seededRng(seed)
  const x = [0]
  for (let i = 1; i < nAtoms; i += 1) x.push(x[i - 1] + a + sigma * gauss(rng))
  return x
}

/** Measured spread of the n-th neighbour distance over many seeded chains. */
export function neighbourSpread(n, a, sigma, chains = 400, seed = 1) {
  const ds = []
  for (let c = 0; c < chains; c += 1) {
    const x = chain1D(n + 1, a, sigma, seed + c)
    ds.push(x[n] - x[0])
  }
  const mean = ds.reduce((s, v) => s + v, 0) / ds.length
  const sd = Math.sqrt(ds.reduce((s, v) => s + (v - mean) ** 2, 0) / ds.length)
  return { mean, sd }
}

/** The expected spread: sigma √n. */
export const expectedSpread = (n, sigma) => sigma * Math.sqrt(n)
