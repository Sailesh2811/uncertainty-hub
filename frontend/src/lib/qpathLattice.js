// A small lattice for the Q-Path cryptography track, chapter 5 (locks built
// for after). A lattice is every point you can reach from the origin by
// taking whole steps along two arrows, the basis. The same lattice has many
// bases: GOOD is two short arrows at nearly a right angle, BAD is two long
// ones nearly in line, and both reach exactly the same points (the
// determinant, the area of the cell, is 10 for each). The closest-vector
// problem (CVP): given a point off the lattice, name the lattice point
// nearest to it. Babai's round-off answers it by writing the target in the
// basis, rounding each coordinate to a whole number, and stepping there. It
// works with the short arrows and fails with the long ones, which is the
// whole trick of a lattice lock: the short basis is the secret key, the long
// one is public.
//
// Everything here is real arithmetic on pairs of numbers. The sieve-cost
// line at the end is the one number taken from the literature: the best
// known lattice sieves cost about 2^(0.292 n) steps classically (Becker,
// Ducas, Gama and Laarhoven, 2016) and about 2^(0.265 n) with a quantum
// computer (Laarhoven, 2015, and Chailloux and Loyer, 2021 at 0.257). The
// quantum one is a square-root style saving, not an exponential one.

/** A basis is two arrows, [b1, b2], each [x, y]. */
export const GOOD = Object.freeze([Object.freeze([3, 1]), Object.freeze([-1, 3])])
export const BAD = Object.freeze([Object.freeze([5, 5]), Object.freeze([7, 9])])

/** The point the chapter asks about: off the lattice, near [4, 8]. */
export const TARGET = Object.freeze([4, 7])

/** The area of the basis cell, b1 x b2. The same for every basis of one lattice. */
export function det([[a, b], [c, d]]) {
  return a * d - b * c
}

/** The length of an arrow. */
export function norm([x, y]) {
  return Math.hypot(x, y)
}

/** Distance between two points. */
export function dist([x1, y1], [x2, y2]) {
  return Math.hypot(x1 - x2, y1 - y2)
}

/** m steps along the first arrow and n along the second. */
export function latticePoint([b1, b2], m, n) {
  return [m * b1[0] + n * b2[0], m * b1[1] + n * b2[1]]
}

/** The real coordinates [m, n] of any point t in the basis B (not rounded). */
export function coords(B, t) {
  const [[a, b], [c, d]] = B
  const D = det(B)
  return [(t[0] * d - t[1] * c) / D, (a * t[1] - b * t[0]) / D]
}

/** Babai's round-off: write t in the basis, round, step there. */
export function roundOff(B, t) {
  const [m, n] = coords(B, t)
  const rm = Math.round(m)
  const rn = Math.round(n)
  return { point: latticePoint(B, rm, rn), m: rm, n: rn, raw: [m, n] }
}

/** Every lattice point with |m|, |n| up to range, with its coordinates. */
export function latticePoints(B, range = 4) {
  const out = []
  for (let m = -range; m <= range; m++) {
    for (let n = -range; n <= range; n++) out.push({ m, n, point: latticePoint(B, m, n) })
  }
  return out
}

/** The true closest lattice point to t, by searching |m|, |n| up to range. */
export function closest(B, t, range = 6) {
  let best = null
  for (const { m, n, point } of latticePoints(B, range)) {
    const d = dist(point, t)
    if (best === null || d < best.dist - 1e-12) best = { point, m, n, dist: d }
  }
  return best
}

/** Two points are the same lattice point. */
export function samePoint(a, b) {
  return Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9
}

/** The best known sieve costs, as exponents: 2^bits steps for a lattice of dimension n. */
export const SIEVE_CLASSICAL = 0.292
export const SIEVE_QUANTUM = 0.265

export function sieveBits(n) {
  return { classical: SIEVE_CLASSICAL * n, quantum: SIEVE_QUANTUM * n }
}

/** The three standards of August 2024 and the job each one does. */
export const STANDARDS = Object.freeze([
  { key: 'ml-kem', name: 'ML-KEM', fips: 'FIPS 203', job: 'exchange', problem: 'module lattices' },
  { key: 'ml-dsa', name: 'ML-DSA', fips: 'FIPS 204', job: 'sign', problem: 'module lattices' },
  { key: 'slh-dsa', name: 'SLH-DSA', fips: 'FIPS 205', job: 'backup', problem: 'hash functions only' },
])

export const JOBS = Object.freeze([
  { key: 'exchange', name: 'Agree a key over the internet' },
  { key: 'sign', name: 'Sign a message or a software update' },
  { key: 'backup', name: 'A signature that rests on hashes alone, in case lattices fall' },
])
