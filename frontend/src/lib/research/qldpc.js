// Quantum LDPC codes and BP+OSD decoding, for studio 21 (QLDPCStudio.jsx and
// OverheadLab.jsx). Pure JS, seeded, no UI.
//
// Codes. A bivariate-bicycle (BB) code (Bravyi et al. 2024, arXiv 2308.07915)
// lives on an l x m torus. x = S_l (x) I_m and y = I_l (x) S_m, with S the
// cyclic shift whose row i has its 1 in column i + 1 (the paper's
// convention), so the monomial x^a y^b sends row (i, j) to column
// (i + a, j + b) and index i*m + j matches numpy's kron. With
//   A = sum of x^a y^b,  B = sum of x^c y^d,
//   Hx = [A | B],  Hz = [B^T | A^T],
// Hx Hz^T = AB + BA = 0 because x and y commute. n = 2lm data qubits,
// k = n - rank(Hx) - rank(Hz). The toric code is the same construction with
// A = 1 + x and B = 1 + y (weight-4 checks, k = 2, d = L), which is how this
// studio puts the code BP+OSD was first benchmarked on (Roffe et al. 2020,
// arXiv 2005.07016) on the same footing as the BB codes.
//
// Noise is code capacity: errors on data qubits only, perfect syndromes.
// 'bitflip' flips each qubit with probability p (one error type, decoded on
// one Tanner graph; this is Roffe et al.'s channel). 'depolarizing' puts X,
// Y or Z with p/3 each; the X and Z parts are decoded separately, each with
// the marginal prior 2p/3, and the shot fails if either part fails.
//
// Decoders. Min-sum BP exactly as Roffe et al. Algorithm 1: channel LLR
// log((1-p)/p), scaling factor alpha = 1 - 2^-iter, at most n iterations,
// stop as soon as the hard decision reproduces the syndrome. If it does not,
// OSD: rank the qubits by BP's posterior (most likely in error first), pick
// the first rank(H) independent columns, solve on them (OSD-0), and for
// OSD-CS also try every single flip of the other columns and every pair among
// the first lambda of them, keeping the lowest-weight solution (the
// "combination sweep", Roffe et al. section V).
//
// A shot fails if the residual (error XOR correction) has a non-zero
// syndrome (the decoder did not even match) or is not in the row space of the
// other check matrix (a logical operator). A logical residual's weight is an
// upper bound on the distance, which is how the studio reports "lightest
// logical seen".

import { mulberry32, mixSeed, monteCarloBatch as toricMatchingBatch } from './surfaceCode.js'

export { mulberry32, mixSeed }

// --- the code roster ------------------------------------------------------------
// Monomials are [a, b] = x^a y^b. BB parameters and distances: Bravyi et al.
// Table 3 (distances by mixed-integer programming). Toric distances are L.
const toric = (L) => ({
  family: 'toric', label: `Toric L = ${L}`, short: `toric ${L}`, l: L, m: L, d: L,
  dSource: 'd = L, exact', A: [[0, 0], [1, 0]], B: [[0, 0], [0, 1]],
})
const BB_A = [[3, 0], [0, 1], [0, 2]] // x^3 + y + y^2
const BB_B = [[0, 3], [1, 0], [2, 0]] // y^3 + x + x^2

export const CODES = {
  toric5: toric(5),
  toric7: toric(7),
  toric9: toric(9),
  bb72: { family: 'bb', label: '[[72,12,6]]', short: '[[72,12,6]]', l: 6, m: 6, d: 6, dSource: 'Bravyi et al., Table 3', A: BB_A, B: BB_B },
  bb108: { family: 'bb', label: '[[108,8,10]]', short: '[[108,8,10]]', l: 9, m: 6, d: 10, dSource: 'Bravyi et al., Table 3', A: BB_A, B: BB_B },
  bb144: { family: 'bb', label: '[[144,12,12]] gross', short: '[[144,12,12]]', l: 12, m: 6, d: 12, dSource: 'Bravyi et al., Table 3', A: BB_A, B: BB_B },
}

export const FAMILIES = {
  toric: { label: 'Toric codes', codes: ['toric5', 'toric7', 'toric9'], blurb: 'Weight-4 checks, k = 2, rate falls as 2/n. The code BP+OSD was first benchmarked on.' },
  bb: { label: 'Bivariate bicycle', codes: ['bb72', 'bb108', 'bb144'], blurb: 'Weight-6 checks, same polynomials on a growing torus: k = 12, 8, 12 at n = 72, 108, 144.' },
}

export const NOISE = {
  bitflip: { label: 'One error type', blurb: 'Each data qubit flips with probability p; perfect syndromes. Roffe et al.\'s channel.' },
  depolarizing: { label: 'Depolarizing', blurb: 'X, Y or Z with probability p/3 each. X and Z parts decoded separately, each with prior 2p/3.' },
}

export const DECODERS = {
  bp: { label: 'BP only', blurb: 'Min-sum belief propagation, adaptive scaling, up to n iterations. Fails if it never matches the syndrome.' },
  osd0: { label: 'BP+OSD-0', blurb: 'BP, then ordered-statistics decoding on BP\'s ranking when BP does not converge.' },
  osdcs: { label: 'BP+OSD-CS', blurb: 'OSD-0 plus the combination sweep: every single flip, and every pair among the first λ, lowest weight wins.' },
  mwpm: { label: 'MWPM', blurb: 'Minimum-weight perfect matching (studio 19\'s blossom). Toric codes only: BB checks are not pairwise.' },
}

// --- GF(2) rows as Uint32 words ----------------------------------------------------

const popcount = (x) => {
  x -= (x >>> 1) & 0x55555555
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333)
  return (((x + (x >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24
}

const getBit = (row, c) => (row[c >>> 5] >>> (c & 31)) & 1
const flipBit = (row, c) => { row[c >>> 5] ^= 1 << (c & 31) }

function denseRows(rows, n) {
  const W = (n + 31) >>> 5
  return rows.map((cols) => {
    const r = new Uint32Array(W)
    for (const c of cols) flipBit(r, c)
    return r
  })
}

// Row-echelon basis; each entry { row, pivot }. Reducing a vector against it
// leaves 0 exactly when the vector is in the row space.
function echelon(rows) {
  const basis = []
  for (const r0 of rows) {
    const r = Uint32Array.from(r0)
    reduce(r, basis)
    let pivot = -1
    for (let w = r.length - 1; w >= 0 && pivot < 0; w--) if (r[w]) pivot = w * 32 + 31 - Math.clz32(r[w])
    if (pivot >= 0) basis.push({ row: r, pivot })
  }
  return basis
}

function reduce(v, basis) {
  for (const { row, pivot } of basis) {
    if (getBit(v, pivot)) for (let w = 0; w < v.length; w++) v[w] ^= row[w]
  }
  return v
}

export const gf2Rank = (rows, n) => echelon(denseRows(rows, n)).length

// --- construction --------------------------------------------------------------------

// Column lists of each row of sum_t x^a y^b on the l x m torus.
function polyRows(l, m, terms) {
  const rows = []
  for (let i = 0; i < l; i++) {
    for (let j = 0; j < m; j++) {
      const cols = new Map()
      for (const [a, b] of terms) {
        const c = ((i + a) % l) * m + ((j + b) % m)
        cols.set(c, (cols.get(c) || 0) ^ 1)
      }
      rows.push([...cols].filter(([, v]) => v).map(([c]) => c).sort((x, y) => x - y))
    }
  }
  return rows
}

function transposeRows(rows, size) {
  const t = Array.from({ length: size }, () => [])
  rows.forEach((cols, r) => cols.forEach((c) => t[c].push(r)))
  return t
}

// One decoding problem: the checks that see this error type, and the
// stabilisers of the same type (the other matrix) for the logical test.
function sector(checks, stabilisers, n) {
  const m = checks.length
  const off = new Int32Array(m + 1)
  checks.forEach((cols, c) => { off[c + 1] = off[c] + cols.length })
  const edgeVar = new Int32Array(off[m])
  checks.forEach((cols, c) => cols.forEach((q, i) => { edgeVar[off[c] + i] = q }))
  const varEdges = Array.from({ length: n }, () => [])
  for (let e = 0; e < edgeVar.length; e++) varEdges[edgeVar[e]].push(e)
  const vOff = new Int32Array(n + 1)
  varEdges.forEach((es, v) => { vOff[v + 1] = vOff[v] + es.length })
  const vEdges = new Int32Array(vOff[n])
  varEdges.forEach((es, v) => es.forEach((e, i) => { vEdges[vOff[v] + i] = e }))
  const dense = denseRows(checks, n)
  const rank = echelon(dense).length
  return { m, n, checks, off, edgeVar, vOff, vEdges, dense, rank, stab: echelon(denseRows(stabilisers, n)) }
}

export function buildCode(key) {
  const spec = CODES[key]
  const { l, m } = spec
  const lm = l * m
  const n = 2 * lm
  const A = polyRows(l, m, spec.A)
  const B = polyRows(l, m, spec.B)
  const At = transposeRows(A, lm)
  const Bt = transposeRows(B, lm)
  const Hx = A.map((cols, r) => [...cols, ...B[r].map((c) => c + lm)])
  const Hz = Bt.map((cols, r) => [...cols, ...At[r].map((c) => c + lm)])
  const zSector = sector(Hx, Hz, n) // Z errors, seen by the X checks
  const xSector = sector(Hz, Hx, n) // X errors, seen by the Z checks
  const k = n - zSector.rank - xSector.rank
  return {
    key, ...spec, n, lm, k, Hx, Hz, rankX: zSector.rank, rankZ: xSector.rank,
    checkWeight: Hx[0].length, z: zSector, x: xSector,
  }
}

const cache = new Map()
export function codeFor(key) {
  if (!cache.has(key)) cache.set(key, buildCode(key))
  return cache.get(key)
}

// Commutation check Hx Hz^T = 0 over GF(2).
export function cssHolds(code) {
  const W = (code.n + 31) >>> 5
  const z = denseRows(code.Hz, code.n)
  for (const xr of denseRows(code.Hx, code.n)) {
    for (const zr of z) {
      let par = 0
      for (let w = 0; w < W; w++) par ^= popcount(xr[w] & zr[w]) & 1
      if (par) return false
    }
  }
  return true
}

// --- noise and syndromes -----------------------------------------------------------------

export function syndromeOf(sec, e) {
  const s = new Uint8Array(sec.m)
  for (let c = 0; c < sec.m; c++) {
    let par = 0
    for (let i = sec.off[c]; i < sec.off[c + 1]; i++) par ^= e[sec.edgeVar[i]]
    s[c] = par
  }
  return s
}

const matches = (sec, e, s) => {
  for (let c = 0; c < sec.m; c++) {
    let par = 0
    for (let i = sec.off[c]; i < sec.off[c + 1]; i++) par ^= e[sec.edgeVar[i]]
    if (par !== s[c]) return false
  }
  return true
}

// { z, x } error vectors (x is null for one error type).
export function sampleNoise(n, p, model, rng) {
  const z = new Uint8Array(n)
  if (model === 'bitflip') {
    for (let q = 0; q < n; q++) if (rng() < p) z[q] = 1
    return { z, x: null }
  }
  const x = new Uint8Array(n)
  for (let q = 0; q < n; q++) {
    if (rng() < p) {
      const which = Math.floor(rng() * 3) // 0 X, 1 Y, 2 Z
      if (which !== 2) x[q] = 1
      if (which !== 0) z[q] = 1
    }
  }
  return { z, x }
}

export const priorFor = (p, model) => (model === 'bitflip' ? p : (2 * p) / 3)

// --- belief propagation (min-sum, Roffe et al. Algorithm 1) -----------------------------

export function bp(sec, s, p, { maxIter = sec.n, scaling = 'adaptive' } = {}) {
  const { m, n, off, edgeVar, vOff, vEdges } = sec
  const prior = Math.log((1 - p) / Math.max(p, 1e-12))
  const E = edgeVar.length
  const vc = new Float64Array(E).fill(prior)
  const cv = new Float64Array(E)
  const post = new Float64Array(n)
  const ehat = new Uint8Array(n)
  for (let it = 1; it <= maxIter; it++) {
    const alpha = scaling === 'adaptive' ? 1 - 2 ** -it : scaling
    for (let c = 0; c < m; c++) {
      let sign = s[c] ? -1 : 1
      let min1 = Infinity, min2 = Infinity, arg = -1
      for (let i = off[c]; i < off[c + 1]; i++) {
        const v = vc[i]
        if (v < 0) sign = -sign
        const a = Math.abs(v)
        if (a < min1) { min2 = min1; min1 = a; arg = i } else if (a < min2) min2 = a
      }
      for (let i = off[c]; i < off[c + 1]; i++) {
        const own = vc[i] < 0 ? -1 : 1
        cv[i] = sign * own * alpha * (i === arg ? min2 : min1)
      }
    }
    for (let v = 0; v < n; v++) {
      let sum = prior
      for (let j = vOff[v]; j < vOff[v + 1]; j++) sum += cv[vEdges[j]]
      post[v] = sum
      ehat[v] = sum < 0 ? 1 : 0
      for (let j = vOff[v]; j < vOff[v + 1]; j++) vc[vEdges[j]] = sum - cv[vEdges[j]]
    }
    if (matches(sec, ehat, s)) return { ehat, converged: true, iters: it, post }
  }
  return { ehat, converged: false, iters: maxIter, post }
}

// --- ordered-statistics decoding ------------------------------------------------------------
//
// `post` ranks the columns (lowest LLR = most likely in error first).
// Returns { ehat, weight0, weight, tried }.
export function osd(sec, s, post, lambda = 0) {
  const { m, n, dense } = sec
  const W = dense[0].length
  const rows = dense.map((r) => Uint32Array.from(r))
  const syn = Uint8Array.from(s)
  const order = Array.from({ length: n }, (_, q) => q).sort((a, b) => post[a] - post[b] || a - b)
  const used = new Uint8Array(m)
  const pivotOfRow = new Int32Array(m).fill(-1)
  const nonPivot = []
  let pivots = 0
  for (const col of order) {
    if (pivots >= sec.rank) { nonPivot.push(col); continue }
    let pr = -1
    for (let r = 0; r < m; r++) if (!used[r] && getBit(rows[r], col)) { pr = r; break }
    if (pr < 0) { nonPivot.push(col); continue }
    const prow = rows[pr]
    for (let r = 0; r < m; r++) {
      if (r !== pr && getBit(rows[r], col)) {
        const row = rows[r]
        for (let w = 0; w < W; w++) row[w] ^= prow[w]
        syn[r] ^= syn[pr]
      }
    }
    used[pr] = 1
    pivotOfRow[pr] = col
    pivots++
  }
  // e_S as a bitset over pivot rows; each non-pivot column as the bitset of
  // pivot rows it touches after elimination.
  const pivotRows = []
  for (let r = 0; r < m; r++) if (pivotOfRow[r] >= 0) pivotRows.push(r)
  const R = pivotRows.length
  const RW = (R + 31) >>> 5
  const base = new Uint32Array(RW)
  pivotRows.forEach((r, i) => { if (syn[r]) base[i >>> 5] |= 1 << (i & 31) })
  const weightOf = (vec) => { let w = 0; for (let i = 0; i < RW; i++) w += popcount(vec[i]); return w }
  const weight0 = weightOf(base)
  let best = { cols: [], weight: weight0 }
  let tried = 1
  if (lambda > 0 && nonPivot.length) {
    const colBits = nonPivot.map((c) => {
      const v = new Uint32Array(RW)
      pivotRows.forEach((r, i) => { if (getBit(rows[r], c)) v[i >>> 5] |= 1 << (i & 31) })
      return v
    })
    const tmp = new Uint32Array(RW)
    const consider = (list) => {
      tried++
      for (let i = 0; i < RW; i++) {
        let v = base[i]
        for (const j of list) v ^= colBits[j][i]
        tmp[i] = v
      }
      const w = weightOf(tmp) + list.length
      if (w < best.weight) best = { cols: list.map((j) => nonPivot[j]), weight: w, bits: Uint32Array.from(tmp) }
    }
    for (let j = 0; j < nonPivot.length; j++) consider([j])
    const top = Math.min(lambda, nonPivot.length)
    for (let a = 0; a < top; a++) for (let b = a + 1; b < top; b++) consider([a, b])
  }
  const ehat = new Uint8Array(n)
  const bits = best.bits || base
  pivotRows.forEach((r, i) => { if ((bits[i >>> 5] >>> (i & 31)) & 1) ehat[pivotOfRow[r]] = 1 })
  for (const c of best.cols) ehat[c] = 1
  return { ehat, weight0, weight: best.weight, tried }
}

// Decode one sector. `decoder` is 'bp', 'osd0' or 'osdcs'.
export function decodeSector(sec, s, p, decoder, { lambda = 20, maxIter } = {}) {
  const r = bp(sec, s, p, { maxIter: maxIter ?? sec.n })
  if (r.converged || decoder === 'bp') return { ehat: r.ehat, converged: r.converged, iters: r.iters, osd: false }
  const o = osd(sec, s, r.post, decoder === 'osdcs' ? lambda : 0)
  return { ehat: o.ehat, converged: false, iters: r.iters, osd: true }
}

// { fail, logical, weight }: weight is the residual's weight when it is a
// logical operator (an upper bound on d), else 0.
export function judge(sec, e, ehat) {
  const r = new Uint8Array(sec.n)
  let wt = 0
  for (let q = 0; q < sec.n; q++) { r[q] = e[q] ^ ehat[q]; wt += r[q] }
  if (wt === 0) return { fail: false, logical: false, weight: 0 }
  const zero = new Uint8Array(sec.m)
  if (!matches(sec, r, zero)) return { fail: true, logical: false, weight: 0 }
  const v = new Uint32Array(sec.dense[0].length)
  for (let q = 0; q < sec.n; q++) if (r[q]) flipBit(v, q)
  reduce(v, sec.stab)
  const logical = v.some((w) => w !== 0)
  return { fail: logical, logical, weight: logical ? wt : 0 }
}

// One shot of the noise model through one decoder.
export function shot(code, p, model, decoder, rng, opts = {}) {
  const { z, x } = sampleNoise(code.n, p, model, rng)
  const prior = priorFor(p, model)
  let fail = false, weight = 0, converged = true, iters = 0
  for (const [sec, e] of [[code.z, z], [code.x, x]]) {
    if (!e) continue
    const d = decodeSector(sec, syndromeOf(sec, e), prior, decoder, opts)
    const j = judge(sec, e, d.ehat)
    fail = fail || j.fail
    if (j.weight && (!weight || j.weight < weight)) weight = j.weight
    converged = converged && d.converged
    iters += d.iters
  }
  return { fail, weight, converged, iters }
}

// A batch: { fails, lightest, converged, iters }. MWPM goes to studio 19's
// toric matcher, which is the same code (Hx of the toric BB code is the
// plaquette matrix of an L x L torus).
export function batch(code, p, model, decoder, shots, rng, opts = {}) {
  if (decoder === 'mwpm') {
    if (code.family !== 'toric') throw new Error('MWPM needs a toric code')
    return { fails: toricMatchingBatch(code.l, p, 'mwpm', shots, model, rng), lightest: 0, converged: 0, iters: 0 }
  }
  let fails = 0, lightest = 0, converged = 0, iters = 0
  for (let i = 0; i < shots; i++) {
    const r = shot(code, p, model, decoder, rng, opts)
    if (r.fail) fails++
    if (r.weight && (!lightest || r.weight < lightest)) lightest = r.weight
    if (r.converged) converged++
    iters += r.iters
  }
  return { fails, lightest, converged, iters }
}

// --- decoder comparison on shared errors -----------------------------------------------------
//
// Every shot is decoded by BP, BP+OSD-0 and BP+OSD-CS on the same error, so
// the differences are not sampling noise. BP runs once per sector and its
// output feeds both OSD variants; the timings split BP from each OSD step.

export function createComparison({ key, p, model, lambda = 20, seed = 1, shots = 2000 }) {
  return {
    config: { key, p, model, lambda, seed, shots },
    rng: mulberry32(mixSeed(seed, 77, Math.round(p * 1e6))),
    done: 0,
    fails: { bp: 0, osd0: 0, osdcs: 0 },
    ms: { bp: 0, osd0: 0, osdcs: 0 },
    bpConverged: 0,
    iters: 0,
    tried: 0,
    finished: false,
  }
}

export function stepComparison(cmp, budgetMs = 30, now = () => performance.now()) {
  const { key, p, model, lambda, shots } = cmp.config
  const code = codeFor(key)
  const prior = priorFor(p, model)
  const t0 = now()
  while (cmp.done < shots) {
    const { z, x } = sampleNoise(code.n, p, model, cmp.rng)
    const fail = { bp: false, osd0: false, osdcs: false }
    let conv = true
    for (const [sec, e] of [[code.z, z], [code.x, x]]) {
      if (!e) continue
      const s = syndromeOf(sec, e)
      let t = now()
      const r = bp(sec, s, prior)
      cmp.ms.bp += now() - t
      cmp.iters += r.iters
      if (r.converged) {
        const f = judge(sec, e, r.ehat).fail
        fail.bp ||= f; fail.osd0 ||= f; fail.osdcs ||= f
        continue
      }
      conv = false
      fail.bp = true
      t = now()
      const o0 = osd(sec, s, r.post, 0)
      cmp.ms.osd0 += now() - t
      fail.osd0 ||= judge(sec, e, o0.ehat).fail
      t = now()
      const cs = osd(sec, s, r.post, lambda)
      cmp.ms.osdcs += now() - t
      cmp.tried += cs.tried
      fail.osdcs ||= judge(sec, e, cs.ehat).fail
    }
    if (conv) cmp.bpConverged++
    for (const k of ['bp', 'osd0', 'osdcs']) if (fail[k]) cmp.fails[k]++
    cmp.done++
    if (now() - t0 >= budgetMs) break
  }
  if (cmp.done >= shots) cmp.finished = true
  return cmp
}

// --- overhead accounting -----------------------------------------------------------------------
//
// Like for like means counting every physical qubit on both sides. A BB
// memory uses n data qubits plus one ancilla per check, n in total (Bravyi et
// al.: 288 qubits for the gross code). A rotated surface-code patch of
// distance d uses d^2 data plus d^2 - 1 measure qubits.

export const surfacePatch = (d) => 2 * d * d - 1
export const blockQubits = (code) => 2 * code.n

export function overhead(code, dSurface = code.d) {
  const bb = blockQubits(code)
  const surface = code.k * surfacePatch(dSurface)
  return {
    bb, surface, dSurface,
    bbPerLogical: bb / code.k,
    surfacePerLogical: surfacePatch(dSurface),
    saving: surface / bb,
    dataOnly: surfacePatch(dSurface) / (code.n / code.k), // the old, unequal comparison
  }
}

// Whole blocks only: a partial BB block encodes nothing.
export function budgetSplit(budget, code, dSurface = code.d) {
  const blocks = Math.floor(budget / blockQubits(code))
  const patches = Math.floor(budget / surfacePatch(dSurface))
  return { blocks, bbLogical: blocks * code.k, bbUsed: blocks * blockQubits(code), patches, surfaceLogical: patches, surfaceUsed: patches * surfacePatch(dSurface) }
}

// Bravyi et al. abstract: 12 logical qubits for nearly one million syndrome
// cycles with 288 physical qubits at p = 0.1% (circuit-level), against
// "nearly 3000" for the surface code at the same suppression.
export const BRAVYI = { bb: 288, surface: 3000, p: 0.001, threshold: 0.008, pseudoGross: 0.0065, pLGross: 2e-7 }

// Roffe et al. Table III: code-capacity thresholds, toric code, one error type.
export const ROFFE = { osd0: 0.092, osd0Err: 0.002, osdcs: 0.099, osdcsErr: 0.002, lambda: 60 }
