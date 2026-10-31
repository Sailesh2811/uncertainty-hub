/**
 * Isogeny and Multivariate Cryptography: the maths behind the fifth lesson
 * of the Post-Quantum Cryptography elective.
 *
 * Everything is TOY SIZED and NOT SECURE. The numbers are small so that a
 * reader can follow every step and the tests can check every claim.
 *
 * Three parts.
 *
 *  1. Elliptic curves y² = x³ + Ax + B over a finite field: the group law,
 *     scalar multiplication, point counting and the j-invariant. One field
 *     interface serves both a prime field F_p and F_(p²) = F_p(i) for
 *     p ≡ 3 (mod 4), where i² = −1.
 *
 *  2. Isogenies. Vélu's formulas (Washington, Elliptic Curves, Thm 12.16)
 *     for a kernel of order 2 or 3; the supersingular 2-isogeny graph for
 *     p = 431 = 2⁴·3³ − 1, which is precomputed (see GRAPH_431_*) and checked
 *     in the test by factoring the modular polynomial Φ₂ at every vertex; and
 *     a complete toy SIDH key exchange on E0: y² = x³ + x over F_(431²), the
 *     example of Costello's "Supersingular isogeny key exchange for
 *     beginners". The exchange is computed, not drawn: both parties really
 *     arrive at the same j-invariant.
 *
 *  3. Oil and vinegar over GF(q): key generation, signing by fixing the
 *     vinegar variables and solving a linear system for the oil, verifying,
 *     forging by brute force at toy size, and the invariant-subspace check
 *     behind the Kipnis-Shamir attack on balanced oil and vinegar.
 */
import { seededRng } from '../quantum/densityMatrix.js'

export { seededRng }

const mod = (a, p) => ((a % p) + p) % p

// ── fields ──────────────────────────────────────────────────────────────────

/** Inverse of a mod p (p prime, a ≠ 0), by the extended Euclidean algorithm. */
export function invMod(a, p) {
  let [r0, r1] = [mod(a, p), p]
  let [s0, s1] = [1, 0]
  while (r1 !== 0) {
    const qt = Math.floor(r0 / r1)
    ;[r0, r1] = [r1, r0 - qt * r1]
    ;[s0, s1] = [s1, s0 - qt * s1]
  }
  if (r0 !== 1) throw new Error(`${a} has no inverse mod ${p}`)
  return mod(s0, p)
}

/** The prime field F_p. Elements are integers 0 to p − 1. */
export function primeField(p) {
  let roots = null
  const F = {
    p,
    kind: 'Fp',
    zero: 0,
    one: 1,
    from: (n) => mod(n, p),
    add: (x, y) => mod(x + y, p),
    sub: (x, y) => mod(x - y, p),
    neg: (x) => mod(-x, p),
    mul: (x, y) => mod(x * y, p),
    inv: (x) => invMod(x, p),
    eq: (x, y) => x === y,
    isZero: (x) => x === 0,
    str: (x) => String(x),
    /** A square root of x, or null. Found by table, which is fine at toy size. */
    sqrt(x) {
      if (!roots) {
        roots = new Map()
        for (let y = 0; y < p; y += 1) { const s = mod(y * y, p); if (!roots.has(s)) roots.set(s, y) }
      }
      return roots.has(x) ? roots.get(x) : null
    },
    *elements() { for (let a = 0; a < p; a += 1) yield a },
  }
  return F
}

/** F_(p²) = F_p(i), i² = −1, for p ≡ 3 (mod 4). Elements are [a, b] = a + b i. */
export function quadraticField(p) {
  if (p % 4 !== 3) throw new Error('F_(p²) is built as F_p(i), which needs p ≡ 3 (mod 4)')
  let roots = null
  const F = {
    p,
    kind: 'Fp2',
    zero: [0, 0],
    one: [1, 0],
    from: (n) => [mod(n, p), 0],
    add: (x, y) => [mod(x[0] + y[0], p), mod(x[1] + y[1], p)],
    sub: (x, y) => [mod(x[0] - y[0], p), mod(x[1] - y[1], p)],
    neg: (x) => [mod(-x[0], p), mod(-x[1], p)],
    mul: (x, y) => [mod(x[0] * y[0] - x[1] * y[1], p), mod(x[0] * y[1] + x[1] * y[0], p)],
    inv(x) {
      const n = invMod(x[0] * x[0] + x[1] * x[1], p)
      return [mod(x[0] * n, p), mod(-x[1] * n, p)]
    },
    eq: (x, y) => x[0] === y[0] && x[1] === y[1],
    isZero: (x) => x[0] === 0 && x[1] === 0,
    str: (x) => (x[1] === 0 ? String(x[0]) : x[0] === 0 ? `${x[1]}i` : `${x[0]} + ${x[1]}i`),
    sqrt(x) {
      if (!roots) {
        roots = new Map()
        for (let a = 0; a < p; a += 1) {
          for (let b = 0; b < p; b += 1) {
            const s = F.mul([a, b], [a, b])
            const k = s[0] * p + s[1]
            if (!roots.has(k)) roots.set(k, [a, b])
          }
        }
      }
      const k = x[0] * p + x[1]
      return roots.has(k) ? roots.get(k) : null
    },
    *elements() { for (let a = 0; a < p; a += 1) for (let b = 0; b < p; b += 1) yield [a, b] },
  }
  return F
}

const fieldCache = new Map()
/** One shared F_(p²) per p, so its square-root table is built once. */
export function fp2(p) {
  if (!fieldCache.has(p)) fieldCache.set(p, quadraticField(p))
  return fieldCache.get(p)
}

// ── elliptic curves ─────────────────────────────────────────────────────────

/** The curve y² = x³ + Ax + B over F. Points are {x, y}; the point at infinity is null. */
export function curve(F, A, B) {
  const a = typeof A === 'number' ? F.from(A) : A
  const b = typeof B === 'number' ? F.from(B) : B
  const disc = F.add(F.mul(F.from(4), F.mul(a, F.mul(a, a))), F.mul(F.from(27), F.mul(b, b)))
  if (F.isZero(disc)) throw new Error('4A³ + 27B² = 0: the curve is singular')
  return { F, A: a, B: b }
}

const rhs = (E, x) => {
  const { F } = E
  return F.add(F.add(F.mul(x, F.mul(x, x)), F.mul(E.A, x)), E.B)
}

export const onCurve = (E, P) => P === null || E.F.eq(E.F.mul(P.y, P.y), rhs(E, P.x))
export const negPoint = (E, P) => (P === null ? null : { x: P.x, y: E.F.neg(P.y) })
export const samePoint = (E, P, Q) => (P === null || Q === null ? P === Q : E.F.eq(P.x, Q.x) && E.F.eq(P.y, Q.y))

/** P + Q by the chord and tangent rule. */
export function addPoints(E, P, Q) {
  const { F } = E
  if (P === null) return Q
  if (Q === null) return P
  let lambda
  if (F.eq(P.x, Q.x)) {
    if (F.isZero(F.add(P.y, Q.y))) return null
    // Doubling: λ = (3x² + A) / 2y.
    lambda = F.mul(F.add(F.mul(F.from(3), F.mul(P.x, P.x)), E.A), F.inv(F.mul(F.from(2), P.y)))
  } else {
    lambda = F.mul(F.sub(Q.y, P.y), F.inv(F.sub(Q.x, P.x)))
  }
  const x = F.sub(F.sub(F.mul(lambda, lambda), P.x), Q.x)
  const y = F.sub(F.mul(lambda, F.sub(P.x, x)), P.y)
  return { x, y }
}

/** kP by double and add. Negative k uses −P. */
export function mulPoint(E, k, P) {
  let n = Math.trunc(k)
  let base = P
  if (n < 0) { n = -n; base = negPoint(E, P) }
  let acc = null
  while (n > 0) {
    if (n & 1) acc = addPoints(E, acc, base)
    base = addPoints(E, base, base)
    n = Math.floor(n / 2)
  }
  return acc
}

/** The order of P: the least k ≥ 1 with kP = ∞ (a walk, fine at toy size). */
export function pointOrder(E, P) {
  let k = 1
  let Q = P
  while (Q !== null) { Q = addPoints(E, Q, P); k += 1; if (k > 1e6) throw new Error('order too large') }
  return k
}

/** Every point of a curve over a prime field, in x order, then ∞ last. */
export function allPoints(E) {
  const { F } = E
  if (F.kind !== 'Fp') throw new Error('allPoints walks a prime field only')
  const pts = []
  for (const x of F.elements()) {
    const r = rhs(E, x)
    const y = F.sqrt(r)
    if (y === null) continue
    if (y === 0) pts.push({ x, y: 0 })
    else { const y2 = F.neg(y); pts.push({ x, y: Math.min(y, y2) }, { x, y: Math.max(y, y2) }) }
  }
  return pts
}

/** #E(F_p), counting the point at infinity. */
export const groupOrder = (E) => allPoints(E).length + 1

/** j = 1728 · 4A³ / (4A³ + 27B²). Isomorphic curves share j, and j tells curves apart up to isomorphism. */
export function jInvariant(E) {
  const { F } = E
  const a3 = F.mul(F.from(4), F.mul(E.A, F.mul(E.A, E.A)))
  return F.mul(F.from(1728), F.mul(a3, F.inv(F.add(a3, F.mul(F.from(27), F.mul(E.B, E.B))))))
}

// The toy prime-field curve of part 01.
export const TOY_P = 97
export const TOY_A = 3
export const TOY_B = 2
export const toyCurve = () => curve(primeField(TOY_P), TOY_A, TOY_B)

/** A toy elliptic-curve Diffie-Hellman exchange: each side multiplies G by its secret. */
export function toyEcdh(E, G, a, b) {
  const pubA = mulPoint(E, a, G)
  const pubB = mulPoint(E, b, G)
  return { pubA, pubB, sharedA: mulPoint(E, a, pubB), sharedB: mulPoint(E, b, pubA) }
}

/** Solve kG = Q by trying k = 1, 2, 3, ...: the discrete logarithm by brute force. Returns k and the tries. */
export function bruteLog(E, G, Q) {
  let P = G
  for (let k = 1; k <= 1e6; k += 1) {
    if (samePoint(E, P, Q)) return { k, tries: k }
    P = addPoints(E, P, G)
  }
  return null
}

// ── isogenies: Vélu ─────────────────────────────────────────────────────────

/**
 * Vélu's formulas for the isogeny E → E′ whose kernel is generated by K, of
 * order 2 or 3. Returns E′ and a function pushing a point not in the kernel.
 * Washington, Elliptic Curves, Theorem 12.16: S holds one point from each
 * pair {Q, −Q} of nonzero kernel points (for order 2, Q = −Q, so S = {K}).
 */
export function veluIsogeny(E, K, ell) {
  const { F } = E
  if (ell !== 2 && ell !== 3) throw new Error('this toy implements kernels of order 2 and 3')
  const two = ell === 2
  const xQ = K.x
  const yQ = K.y
  const gx = F.add(F.mul(F.from(3), F.mul(xQ, xQ)), E.A)
  const gy = F.mul(F.from(-2), yQ)
  const vQ = two ? gx : F.mul(F.from(2), gx)
  const uQ = F.mul(gy, gy)
  const w = F.add(uQ, F.mul(xQ, vQ))
  const target = curve(F, F.sub(E.A, F.mul(F.from(5), vQ)), F.sub(E.B, F.mul(F.from(7), w)))
  const push = (P) => {
    if (P === null) return null
    const d = F.sub(P.x, xQ)
    if (F.isZero(d)) throw new Error('the point is in the kernel')
    const di = F.inv(d)
    const di2 = F.mul(di, di)
    const di3 = F.mul(di2, di)
    const X = F.add(P.x, F.add(F.mul(vQ, di), F.mul(uQ, di2)))
    const corr = F.sub(
      F.add(F.mul(F.mul(uQ, F.mul(F.from(2), P.y)), di3), F.mul(F.mul(vQ, F.sub(P.y, yQ)), di2)),
      F.mul(F.mul(gx, gy), di2),
    )
    return { x: X, y: F.sub(P.y, corr) }
  }
  return { E: target, push }
}

/**
 * The isogeny with cyclic kernel ⟨R⟩, R of order ellᵉ, as a chain of e
 * steps of degree ell: at each step the kernel point is ell^(left − 1)·R.
 * `carry` are points pushed through the whole chain. Returns every curve on
 * the way, the final curve and the carried images.
 */
export function isogenyChain(E0, R, ell, e, carry = []) {
  let E = E0
  let Rk = R
  let pts = carry
  const curves = [E0]
  for (let left = e; left >= 1; left -= 1) {
    const K = mulPoint(E, ell ** (left - 1), Rk)
    const { E: E2, push } = veluIsogeny(E, K, ell)
    pts = pts.map(push)
    Rk = left > 1 ? push(Rk) : null
    E = E2
    curves.push(E)
  }
  return { curves, E, images: pts }
}

// ── the p = 431 graph and toy SIDH ──────────────────────────────────────────

/** SIDH's toy prime, the one in Costello's tutorial: p = 2⁴·3³ − 1. */
export const SIDH_P = 431
export const SIDH_EA = 4
export const SIDH_EB = 3

/** Number of supersingular j-invariants in characteristic p: ⌊p/12⌋ plus 0, 1, 1, 2 for p ≡ 1, 5, 7, 11 (mod 12). */
export function supersingularCount(p) {
  const extra = { 1: 0, 5: 1, 7: 1, 11: 2 }[p % 12]
  if (extra === undefined) throw new Error('p must be a prime greater than 3')
  return Math.floor(p / 12) + extra
}

/**
 * The supersingular 2-isogeny graph over F_(431²), PRECOMPUTED: vertex j is
 * GRAPH_431_J[v] = [a, b] meaning a + b i, and GRAPH_431_ADJ[v] lists the
 * three neighbours, counted with multiplicity: the roots of the modular
 * polynomial Φ₂(j, Y). The roots were found by trying all 431² values of Y;
 * the test checks that Φ₂(j, Y) = (Y − n₁)(Y − n₂)(Y − n₃) at every vertex.
 * Vertex 0 is j = 1728 (4 mod 431), the starting curve y² = x³ + x.
 */
export const GRAPH_431_J = [[4,0],[19,0],[234,0],[241,0],[189,0],[242,0],[118,209],[118,222],[150,0],[67,0],[65,81],[315,299],[65,350],[315,132],[143,0],[304,67],[304,364],[141,42],[190,87],[381,0],[426,125],[141,389],[190,344],[426,306],[125,0],[422,0],[319,0],[419,0],[107,0],[358,0],[379,325],[379,106],[0,0],[102,0],[356,0],[61,0],[316,0]]

export const GRAPH_431_ADJ = [[0,1,1],[0,2,3],[1,4,5],[1,6,7],[2,8,8],[9,2,5],[10,3,11],[12,3,13],[4,4,14],[5,15,16],[6,17,18],[6,19,20],[7,21,22],[7,19,23],[24,8,25],[9,18,26],[9,22,26],[10,27,20],[10,28,15],[13,11,29],[17,11,30],[12,27,23],[12,28,16],[21,13,31],[32,33,14],[14,34,27],[33,15,16],[17,21,25],[35,18,22],[35,33,19],[36,31,20],[36,30,23],[24,24,24],[24,26,29],[35,36,25],[28,34,29],[34,31,30]]

/** Φ₂(X, Y), the level 2 modular polynomial, evaluated over F (coefficients reduced into F). */
export function phi2(F, X, Y) {
  const c = (n) => F.from(Number(((BigInt(n) % BigInt(F.p)) + BigInt(F.p)) % BigInt(F.p)))
  const X2 = F.mul(X, X)
  const Y2 = F.mul(Y, Y)
  let s = F.add(F.mul(X2, X), F.mul(Y2, Y))
  s = F.sub(s, F.mul(X2, Y2))
  s = F.add(s, F.mul(c(1488), F.add(F.mul(X2, Y), F.mul(X, Y2))))
  s = F.sub(s, F.mul(c(162000), F.add(X2, Y2)))
  s = F.add(s, F.mul(c(40773375), F.mul(X, Y)))
  s = F.add(s, F.mul(c(8748000000n), F.add(X, Y)))
  s = F.sub(s, c(157464000000000n))
  return s
}

/** The index of j in the 431 graph, or −1. */
export function graphIndex(j) {
  return GRAPH_431_J.findIndex((v) => v[0] === j[0] && v[1] === j[1])
}

/** Breadth-first distances from vertex `from` in the 431 graph. */
export function graphDistances(from) {
  const dist = GRAPH_431_J.map(() => -1)
  dist[from] = 0
  const queue = [from]
  while (queue.length) {
    const v = queue.shift()
    for (const n of GRAPH_431_ADJ[v]) if (dist[n] < 0) { dist[n] = dist[v] + 1; queue.push(n) }
  }
  return dist
}

/** The largest distance between two vertices of the 431 graph. */
export function graphDiameter() {
  let d = 0
  for (let v = 0; v < GRAPH_431_J.length; v += 1) d = Math.max(d, ...graphDistances(v))
  return d
}

/** A shortest path from `from` to `to` in the 431 graph (vertex indices), by breadth-first search. */
export function shortestPath(from, to) {
  const prev = GRAPH_431_J.map(() => -1)
  const seen = GRAPH_431_J.map(() => false)
  seen[from] = true
  const queue = [from]
  while (queue.length) {
    const v = queue.shift()
    if (v === to) break
    for (const n of GRAPH_431_ADJ[v]) if (!seen[n]) { seen[n] = true; prev[n] = v; queue.push(n) }
  }
  const path = [to]
  while (path[0] !== from) path.unshift(prev[path[0]])
  return path
}

/**
 * Probability of being at each vertex after `steps` steps of a random walk
 * from `from` (each of the three edges taken with probability 1/3), and the
 * total variation distance from the uniform distribution.
 */
export function walkSpread(from, steps) {
  const n = GRAPH_431_J.length
  let pr = new Array(n).fill(0)
  pr[from] = 1
  for (let s = 0; s < steps; s += 1) {
    const next = new Array(n).fill(0)
    pr.forEach((w, v) => { for (const t of GRAPH_431_ADJ[v]) next[t] += w / 3 })
    pr = next
  }
  const tv = 0.5 * pr.reduce((s, w) => s + Math.abs(w - 1 / n), 0)
  return { probs: pr, tv }
}

/** The starting curve E0: y² = x³ + x over F_(431²), with j = 1728. */
export function sidhStart() {
  return curve(fp2(SIDH_P), 1, 0)
}

/**
 * Torsion bases on E0: P, Q of order 2⁴ = 16 for Alice and of order
 * 3³ = 27 for Bob, found deterministically. #E0(F_(431²)) = 432², so every
 * point of order dividing 432 is defined over F_(431²). Candidates are the
 * points with x = a + b i in the order b = 0, 1, ..., then a = 0, 1, ...,
 * multiplied by 432/16 or 432/27.
 * Two points of order ℓᵉ form a basis exactly when their multiples of order
 * ℓ are independent: distinct for ℓ = 2, and not ± each other for ℓ = 3.
 */
let basisCache = null
export function sidhBases() {
  if (basisCache) return basisCache
  const E = sidhStart()
  const { F } = E
  const candidates = function* () {
    for (let b = 0; b < SIDH_P; b += 1) {
      for (let a = 0; a < SIDH_P; a += 1) {
        const x = [a, b]
        const y = F.sqrt(rhs(E, x))
        if (y) yield { x, y }
      }
    }
  }
  const find = (cof, ell, e) => {
    const top = ell ** (e - 1)
    let P = null
    for (const R of candidates()) {
      const S = mulPoint(E, cof, R)
      const low = mulPoint(E, top, S)
      if (low === null) continue
      if (!P) { P = S; continue }
      const lowP = mulPoint(E, top, P)
      const dependent = samePoint(E, low, lowP) || (ell === 3 && samePoint(E, low, negPoint(E, lowP)))
      if (!dependent) return { P, Q: S }
    }
    throw new Error('no basis found')
  }
  basisCache = { E, A: find(27, 2, 4), B: find(16, 3, 3) }
  return basisCache
}

/**
 * A toy SIDH exchange on E0 with Alice's secret a (0 to 15) and Bob's b
 * (0 to 26). Alice's kernel is ⟨P_A + a·Q_A⟩ (order 16), walked as four
 * 2-isogenies; Bob's is ⟨P_B + b·Q_B⟩ (order 27), three 3-isogenies. Each
 * publishes the curve reached and the images of the OTHER party's basis:
 * that extra information is what makes the exchange work, and what the 2022
 * attacks used. Each then walks from the other's curve with the pushed basis.
 */
export function toySidh(a, b) {
  const { E, A: bA, B: bB } = sidhBases()
  const kerA = addPoints(E, bA.P, mulPoint(E, a, bA.Q))
  const kerB = addPoints(E, bB.P, mulPoint(E, b, bB.Q))
  const alice = isogenyChain(E, kerA, 2, SIDH_EA, [bB.P, bB.Q])
  const bob = isogenyChain(E, kerB, 3, SIDH_EB, [bA.P, bA.Q])
  const EB = bob.E
  const [PAonB, QAonB] = bob.images
  const aliceShared = isogenyChain(EB, addPoints(EB, PAonB, mulPoint(EB, a, QAonB)), 2, SIDH_EA)
  const EA = alice.E
  const [PBonA, QBonA] = alice.images
  const bobShared = isogenyChain(EA, addPoints(EA, PBonA, mulPoint(EA, b, QBonA)), 3, SIDH_EB)
  const j = (C) => jInvariant(C)
  return {
    start: j(E),
    alicePath: alice.curves.map(j),
    bobPath: bob.curves.map(j),
    alicePublic: { j: j(EA), images: alice.images },
    bobPublic: { j: j(EB), images: bob.images },
    aliceSharedPath: aliceShared.curves.map(j),
    bobSharedPath: bobShared.curves.map(j),
    aliceKey: j(aliceShared.E),
    bobKey: j(bobShared.E),
  }
}

// ── multivariate: oil and vinegar ───────────────────────────────────────────

/** GF(q) helpers for the multivariate part. */
const gf = (q) => ({
  q,
  add: (a, b) => mod(a + b, q),
  sub: (a, b) => mod(a - b, q),
  mul: (a, b) => mod(a * b, q),
  inv: (a) => invMod(a, q),
})

const randInt = (rng, q) => Math.floor(rng() * q)

/** Matrix product mod q. */
export function matMulQ(A, B, q) {
  return A.map((row) => B[0].map((_, j) => mod(row.reduce((s, a, k) => s + a * B[k][j], 0), q)))
}

const transpose = (A) => A[0].map((_, j) => A.map((r) => r[j]))

/** Solve M x = r mod q by Gaussian elimination. Returns x, or null when M is singular. */
export function solveQ(M, r, q) {
  const n = M.length
  const A = M.map((row, i) => [...row, r[i]].map((v) => mod(v, q)))
  for (let c = 0; c < n; c += 1) {
    let piv = -1
    for (let i = c; i < n; i += 1) if (A[i][c] !== 0) { piv = i; break }
    if (piv < 0) return null
    ;[A[c], A[piv]] = [A[piv], A[c]]
    const inv = invMod(A[c][c], q)
    A[c] = A[c].map((v) => mod(v * inv, q))
    for (let i = 0; i < n; i += 1) {
      if (i === c || A[i][c] === 0) continue
      const f = A[i][c]
      A[i] = A[i].map((v, k) => mod(v - f * A[c][k], q))
    }
  }
  return A.map((row) => row[n])
}

/** The rank of a matrix mod q. */
export function rankQ(M, q) {
  const A = M.map((row) => row.map((v) => mod(v, q)))
  let rank = 0
  const cols = A[0].length
  for (let c = 0; c < cols && rank < A.length; c += 1) {
    let piv = -1
    for (let i = rank; i < A.length; i += 1) if (A[i][c] !== 0) { piv = i; break }
    if (piv < 0) continue
    ;[A[rank], A[piv]] = [A[piv], A[rank]]
    const inv = invMod(A[rank][c], q)
    A[rank] = A[rank].map((v) => mod(v * inv, q))
    for (let i = 0; i < A.length; i += 1) {
      if (i === rank || A[i][c] === 0) continue
      const f = A[i][c]
      A[i] = A[i].map((v, k) => mod(v - f * A[rank][k], q))
    }
    rank += 1
  }
  return rank
}

/** The inverse of a square matrix mod q, or null. */
export function invertQ(M, q) {
  const cols = M.map((_, j) => solveQ(M, M.map((__, i) => (i === j ? 1 : 0)), q))
  if (cols.some((c) => c === null)) return null
  return M.map((_, i) => cols.map((c) => c[i]))
}

/** The quadratic form xᵀ M x mod q. */
export const quadForm = (M, x, q) => mod(M.reduce((s, row, i) => s + row.reduce((t, m, j) => t + m * x[i] * x[j], 0), 0), q)

/**
 * An oil-and-vinegar key pair over GF(q) with v vinegar and o oil
 * variables and o equations. Variables 0 to v − 1 are vinegar, v to
 * v + o − 1 oil. Each secret form F_k is upper triangular with no oil-times-
 * oil terms: that missing block is the trapdoor. The secret map T is a random
 * invertible matrix; the public forms are P_k = Tᵀ F_k T, so P_k(s) = F_k(T s).
 */
export function ovKeygen({ q = 31, v = 4, o = 2, seed = 1 } = {}) {
  const rng = seededRng(seed)
  const n = v + o
  const F = []
  for (let k = 0; k < o; k += 1) {
    F.push(Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => {
      if (j < i) return 0
      if (i >= v && j >= v) return 0
      return randInt(rng, q)
    })))
  }
  let T = null
  while (!T || !invertQ(T, q)) T = Array.from({ length: n }, () => Array.from({ length: n }, () => randInt(rng, q)))
  const Tt = transpose(T)
  const P = F.map((Fk) => matMulQ(matMulQ(Tt, Fk, q), T, q))
  return { q, v, o, n, secret: { F, T, Tinv: invertQ(T, q) }, public: P }
}

/** Evaluate the public map at s: the o values P_k(s). */
export const ovPublic = (key, s) => key.public.map((P) => quadForm(P, s, key.q))

/**
 * Sign the target t (o values in GF(q)). Fix the vinegar variables to seeded
 * random values; every F_k is then LINEAR in the oil variables, so solve
 * that o by o system. Retry with new vinegar if it is singular. Returns the
 * signature s = T⁻¹ x and every intermediate the lab shows.
 */
export function ovSign(key, t, seed = 1) {
  const { q, v, o, n, secret } = key
  const g = gf(q)
  const rng = seededRng(seed)
  for (let attempt = 1; attempt <= 50; attempt += 1) {
    const vin = Array.from({ length: v }, () => randInt(rng, q))
    const L = []
    const rhsv = []
    secret.F.forEach((Fk, k) => {
      // f_k(x) = Σ_{i≤j} F[i][j] x_i x_j with x_i fixed for i < v.
      let constant = 0
      const coef = new Array(o).fill(0)
      for (let i = 0; i < n; i += 1) {
        for (let j = i; j < n; j += 1) {
          const c = Fk[i][j]
          if (!c) continue
          if (i < v && j < v) constant = g.add(constant, g.mul(c, g.mul(vin[i], vin[j])))
          else if (i < v) coef[j - v] = g.add(coef[j - v], g.mul(c, vin[i]))
        }
      }
      L.push(coef)
      rhsv.push(g.sub(t[k], constant))
    })
    const oil = solveQ(L, rhsv, q)
    if (!oil) continue
    const x = [...vin, ...oil]
    const s = secret.Tinv.map((row) => mod(row.reduce((acc, m, j) => acc + m * x[j], 0), q))
    return { vinegar: vin, system: L, rhs: rhsv, oil, x, s, attempts: attempt }
  }
  return null
}

/** True when P(s) equals the target t. Anyone can check this with the public key alone. */
export const ovVerify = (key, s, t) => ovPublic(key, s).every((val, k) => val === mod(t[k], key.q))

/**
 * Forge by brute force: try seeded random s until P(s) = t. Each try hits
 * with probability q⁻ᵒ, so the expected number of tries is qᵒ: 961 here,
 * hopeless when qᵒ is beyond 2¹²⁸.
 */
export function ovForge(key, t, seed = 1, maxTries = 100000) {
  const rng = seededRng(seed)
  for (let tries = 1; tries <= maxTries; tries += 1) {
    const s = Array.from({ length: key.n }, () => randInt(rng, key.q))
    if (ovVerify(key, s, t)) return { s, tries }
  }
  return null
}

/**
 * The structure Kipnis and Shamir found. The oil space O is the set of
 * inputs whose secret coordinates have zero vinegar: O = T⁻¹(span of the
 * oil axes). Every public form vanishes on O. With symmetric matrices
 * S_k = P_k + P_kᵀ, Kipnis and Shamir showed that for BALANCED oil and
 * vinegar (v = o) the map S₁⁻¹ S₂ sends O into O, so O is an invariant
 * subspace that linear algebra on the PUBLIC key can find. When v > o this
 * fails: S₁⁻¹ S₂ sends O to a larger space. Returns the rank of
 * [basis of O | S₁⁻¹S₂ · basis of O]: o means O is invariant.
 */
export function oilInvariance(key) {
  const { q, v, o, n, secret } = key
  const basis = Array.from({ length: o }, (_, k) => {
    const x = new Array(n).fill(0)
    x[v + k] = 1
    return secret.Tinv.map((row) => mod(row.reduce((acc, m, j) => acc + m * x[j], 0), q))
  })
  const S = key.public.map((P) => P.map((row, i) => row.map((m, j) => mod(m + P[j][i], q))))
  const S1inv = invertQ(S[0], q)
  if (!S1inv) return null
  const M = matMulQ(S1inv, S[1], q)
  const images = basis.map((b) => M.map((row) => mod(row.reduce((acc, m, j) => acc + m * b[j], 0), q)))
  const vanishes = basis.every((b) => key.public.every((P) => quadForm(P, b, q) === 0))
  return { oilDim: o, spanRank: rankQ([...basis, ...images], q), vanishes, invariant: rankQ([...basis, ...images], q) === o }
}

/** log₂ of qᵐ, the expected brute-force tries to hit m targets in GF(q). */
export const bruteForceBits = (q, m) => m * Math.log2(q)

/**
 * The three 2-isogenies out of E0: y² = x³ + x. Its points of order 2 are
 * (0, 0), (i, 0) and (−i, 0), the roots of x³ + x. Each is the kernel of one
 * 2-isogeny; Vélu gives the target curve and its j. These are the three
 * edges out of j = 1728 in the graph.
 */
export function startNeighbours() {
  const E = sidhStart()
  const { F } = E
  return [
    { label: 'x = 0', x: [0, 0] },
    { label: 'x = i', x: [0, 1] },
    { label: 'x = −i', x: [0, SIDH_P - 1] },
  ].map((k) => {
    const { E: E2 } = veluIsogeny(E, { x: k.x, y: F.zero }, 2)
    const j = jInvariant(E2)
    return { ...k, A: E2.A, B: E2.B, j, vertex: graphIndex(j) }
  })
}

/**
 * What Alice's public data gives away at toy size. For every possible
 * secret a′ (0 to 15), walk Alice's isogeny and compare with what the true
 * secret a published: the j of the curve, and the images of Bob's basis.
 * Several secrets can share a j; only the true one reproduces the images.
 * (At real size there are 2²¹⁶ secrets and no one can try them all; the
 * 2022 attacks used the images in a cleverer way. This only shows that the
 * images carry information about the secret.)
 */
export function secretScan(a) {
  const { E, A: bA, B: bB } = sidhBases()
  const { F } = E
  const walk = (s) => isogenyChain(E, addPoints(E, bA.P, mulPoint(E, s, bA.Q)), 2, SIDH_EA, [bB.P, bB.Q])
  const truth = walk(a)
  const same = (P, Q) => samePoint(truth.E, P, Q)
  return Array.from({ length: 2 ** SIDH_EA }, (_, s) => {
    const r = s === a ? truth : walk(s)
    const sameJ = F.eq(jInvariant(r.E), jInvariant(truth.E))
    const sameCurve = F.eq(r.E.A, truth.E.A) && F.eq(r.E.B, truth.E.B)
    const sameImages = sameCurve && same(r.images[0], truth.images[0]) && same(r.images[1], truth.images[1])
    return { secret: s, j: jInvariant(r.E), sameJ, sameImages }
  })
}

/** j as text, a + b i. */
export const jText = (j) => fp2(SIDH_P).str(j)
