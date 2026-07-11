// Quantum LDPC (bivariate-bicycle) codes + BP / BP+OSD decoding — pure JS.
//
// Reproduces the construction of Bravyi et al., "High-threshold and low-overhead
// fault-tolerant quantum memory" (2024, arXiv:2308.07915): a CSS code built from
// two commuting cyclic-shift matrices x, y on an l×m torus. With
//   A = Σ x^{a} y^{b},   B = Σ x^{c} y^{d},
//   Hx = [A | B],   Hz = [Bᵀ | Aᵀ],
// the CSS condition Hx·Hzᵀ = 0 holds automatically (x, y commute), giving a
// weight-6 LDPC code with n = 2lm physical qubits and k = n − rank(Hx) −
// rank(Hz) logical qubits — a *high rate* unlike the surface code.
//
// We decode Z errors from the X-check syndrome (Hx) with belief propagation
// (min-sum), falling back to ordered-statistics decoding (OSD-0) when BP fails —
// exactly the BP+OSD pipeline that makes these codes practically decodable.
//
// GF(2) rows are stored as BigInt bitmasks over the n columns (bit c ⇔ qubit c).

// --- bivariate-bicycle presets ----------------------------------------------
// Each term is a monomial [a, b] meaning x^a · y^b.
export const BB_CODES = {
  toy: { label: '[[18,12]] toy (3×3)', l: 3, m: 3, d: 2, A: [[0, 1], [1, 0], [2, 2]], B: [[0, 2], [2, 0], [1, 1]] },
  d6: { label: '[[72,12,6]]', l: 6, m: 6, d: 6, A: [[3, 0], [0, 1], [0, 2]], B: [[0, 3], [1, 0], [2, 0]] },
  gross: { label: '[[144,12,12]] gross', l: 12, m: 6, d: 12, A: [[3, 0], [0, 1], [0, 2]], B: [[0, 3], [1, 0], [2, 0]] },
}

// --- GF(2) helpers (rows as BigInt column-bitmasks) --------------------------

// Reduce `v` against a list of echelon basis rows {mask, pivot}; returns the
// remainder (0n iff v is in the row space).
function reduceVec(v, basis) {
  for (const { pivot, mask } of basis) {
    if ((v >> pivot) & 1n) v ^= mask
  }
  return v
}

// Row-echelon basis of a set of BigInt rows; also yields the rank.
function echelonBasis(rows) {
  const basis = [] // { pivot: BigInt bit index, mask }
  for (let r of rows) {
    r = reduceVec(r, basis)
    if (r === 0n) continue
    // highest set bit becomes the pivot
    let pivot = -1n, t = r, b = 0n
    while (t > 0n) { if (t & 1n) pivot = b; t >>= 1n; b++ }
    basis.push({ pivot, mask: r })
  }
  return basis
}

export function gf2Rank(rows) { return echelonBasis(rows).length }

// --- code construction -------------------------------------------------------

// Build the lm×lm boolean matrix (as row-BigInts over lm columns) for a sum of
// monomials. Convention: M[r][c] = 1 iff r = (c + shift) on the torus.
function polyMatrix(l, m, terms) {
  const lm = l * m
  const rows = new Array(lm).fill(0n)
  for (let ci = 0; ci < l; ci++) {
    for (let cj = 0; cj < m; cj++) {
      const c = ci * m + cj
      for (const [a, b] of terms) {
        const ri = (ci + a) % l, rj = (cj + b) % m
        const r = ri * m + rj
        rows[r] ^= (1n << BigInt(c))
      }
    }
  }
  return rows // rows[r] is a bitmask over lm columns
}

function transpose(rows, cols) {
  const t = new Array(cols).fill(0n)
  for (let r = 0; r < rows.length; r++) {
    let v = rows[r]
    while (v > 0n) {
      const c = Number((v & -v) === v ? bitIndex(v) : bitIndex(v & -v))
      t[c] ^= (1n << BigInt(r))
      v &= v - 1n
    }
  }
  return t
}
function bitIndex(x) { let i = 0n; while (x > 1n) { x >>= 1n; i++ } return i }

export function buildBBCode(preset) {
  const { l, m, A: aTerms, B: bTerms } = preset
  const lm = l * m
  const n = 2 * lm
  const A = polyMatrix(l, m, aTerms)
  const B = polyMatrix(l, m, bTerms)
  const At = transpose(A, lm)
  const Bt = transpose(B, lm)

  // Hx = [A | B]; left qubits are columns 0..lm-1, right qubits lm..2lm-1.
  const Hx = new Array(lm)
  const Hz = new Array(lm)
  for (let r = 0; r < lm; r++) {
    Hx[r] = A[r] | (B[r] << BigInt(lm))
    Hz[r] = Bt[r] | (At[r] << BigInt(lm)) // Hz = [Bᵀ | Aᵀ]
  }

  const rankX = gf2Rank(Hx)
  const rankZ = gf2Rank(Hz)
  const k = n - rankX - rankZ

  // adjacency for BP over the X-check Tanner graph
  const checkQubits = Hx.map((row) => bitsOf(row))            // check -> [qubits]
  const qubitChecks = Array.from({ length: n }, () => [])     // qubit -> [checks]
  checkQubits.forEach((qs, c) => qs.forEach((q) => qubitChecks[q].push(c)))

  const zBasis = echelonBasis(Hz) // for logical-error membership test

  return { l, m, lm, n, k, d: preset.d, rankX, rankZ, Hx, Hz, checkQubits, qubitChecks, zBasis, label: preset.label }
}

function bitsOf(mask) {
  const out = []
  let v = mask, i = 0
  while (v > 0n) { if (v & 1n) out.push(i); v >>= 1n; i++ }
  return out
}

// --- syndrome + errors -------------------------------------------------------

export function emptyErr(n) { return new Uint8Array(n) }

export function sampleZErrors(n, p) {
  const e = new Uint8Array(n)
  for (let q = 0; q < n; q++) if (Math.random() < p) e[q] = 1
  return e
}

// syndrome bit c = parity of error over the qubits in check c
export function syndromeOf(code, e) {
  const s = new Uint8Array(code.lm)
  for (let c = 0; c < code.lm; c++) {
    let par = 0
    for (const q of code.checkQubits[c]) par ^= e[q]
    s[c] = par
  }
  return s
}

// --- belief propagation (min-sum with syndrome) ------------------------------

export function bpDecode(code, syndrome, p, maxIter = 60) {
  const { n, lm, checkQubits, qubitChecks } = code
  const Lprior = Math.log((1 - p) / Math.max(p, 1e-9))
  // messages, indexed per (check,qubit) edge via maps keyed "c:q"
  const mVC = new Map() // variable -> check
  const mCV = new Map() // check -> variable
  for (let c = 0; c < lm; c++) for (const q of checkQubits[c]) { mVC.set(c * n + q, Lprior); mCV.set(c * n + q, 0) }

  const ehat = new Uint8Array(n)
  for (let it = 0; it < maxIter; it++) {
    // check update (min-sum)
    for (let c = 0; c < lm; c++) {
      const qs = checkQubits[c]
      const sign0 = syndrome[c] ? -1 : 1
      for (const q of qs) {
        let prod = sign0, minAbs = Infinity
        for (const q2 of qs) {
          if (q2 === q) continue
          const v = mVC.get(c * n + q2)
          prod *= v < 0 ? -1 : 1
          const a = Math.abs(v)
          if (a < minAbs) minAbs = a
        }
        mCV.set(c * n + q, prod * (minAbs === Infinity ? 0 : minAbs))
      }
    }
    // variable update + posterior
    for (let q = 0; q < n; q++) {
      const cs = qubitChecks[q]
      let post = Lprior
      for (const c of cs) post += mCV.get(c * n + q)
      ehat[q] = post < 0 ? 1 : 0
      for (const c of cs) mVC.set(c * n + q, post - mCV.get(c * n + q))
    }
    // converged?
    if (matchesSyndrome(code, ehat, syndrome)) {
      return { ehat, converged: true, iters: it + 1 }
    }
  }
  // final posterior reliabilities for OSD ordering
  const post = new Float64Array(n)
  for (let q = 0; q < n; q++) {
    let s = Lprior
    for (const c of qubitChecks[q]) s += mCV.get(c * n + q)
    post[q] = s
  }
  return { ehat, converged: false, post }
}

function matchesSyndrome(code, e, syndrome) {
  for (let c = 0; c < code.lm; c++) {
    let par = 0
    for (const q of code.checkQubits[c]) par ^= e[q]
    if (par !== syndrome[c]) return false
  }
  return true
}

// --- OSD-0 (ordered-statistics fallback) -------------------------------------
//
// Order qubits by BP reliability (most-likely-error first), Gaussian-eliminate
// Hx columns in that order to pick a full-rank information set, set all other
// error bits to 0, and solve Hx·e = s on the chosen columns.
export function osd0(code, syndrome, order) {
  const { Hx, n, lm } = code
  // working copy of check rows (BigInt over n cols) + syndrome
  const rows = Hx.map((r) => r)
  const synd = Uint8Array.from(syndrome)
  const pivotCol = new Array(lm).fill(-1)
  const usedRow = new Array(lm).fill(false)
  const chosen = [] // {col, row}

  for (const col of order) {
    // find a not-yet-used row with a 1 in this column
    let pr = -1
    for (let r = 0; r < lm; r++) {
      if (!usedRow[r] && ((rows[r] >> BigInt(col)) & 1n)) { pr = r; break }
    }
    if (pr === -1) continue
    // eliminate this column from all other rows
    for (let r = 0; r < lm; r++) {
      if (r !== pr && ((rows[r] >> BigInt(col)) & 1n)) { rows[r] ^= rows[pr]; synd[r] ^= synd[pr] }
    }
    usedRow[pr] = true
    pivotCol[pr] = col
    chosen.push({ col, row: pr })
    if (chosen.length >= code.rankX) break
  }

  const ehat = new Uint8Array(n)
  for (const { col, row } of chosen) ehat[col] = synd[row] & 1
  return ehat
}

// Full BP + OSD-0 decode of Z errors from an X-check syndrome.
export function decode(code, syndrome, p, maxIter = 60) {
  const bp = bpDecode(code, syndrome, p, maxIter)
  if (bp.converged) return { ehat: bp.ehat, method: 'BP', iters: bp.iters }
  // OSD ordering: ascending posterior LLR ⇒ most likely to be an error first
  const order = Array.from({ length: code.n }, (_, q) => q)
  order.sort((a, b) => bp.post[a] - bp.post[b])
  const ehat = osd0(code, syndrome, order)
  return { ehat, method: 'BP+OSD' }
}

// --- logical outcome ---------------------------------------------------------

// residual r = e ⊕ ehat. If Hx·r = 0 it is undetectable; it is a *logical* error
// iff r is not a Z-stabilizer, i.e. r ∉ rowspace(Hz).
export function isLogicalError(code, e, ehat) {
  let r = 0n
  for (let q = 0; q < code.n; q++) if (e[q] ^ ehat[q]) r |= (1n << BigInt(q))
  // detectable residual (decoder failed to match syndrome) counts as failure too
  if (!residualHasZeroSyndrome(code, e, ehat)) return true
  return reduceVec(r, code.zBasis) !== 0n
}

function residualHasZeroSyndrome(code, e, ehat) {
  for (let c = 0; c < code.lm; c++) {
    let par = 0
    for (const q of code.checkQubits[c]) par ^= (e[q] ^ ehat[q])
    if (par) return false
  }
  return true
}

// --- Monte Carlo -------------------------------------------------------------

export function monteCarlo(code, p, shots, maxIter = 40) {
  let fails = 0
  for (let s = 0; s < shots; s++) {
    const e = sampleZErrors(code.n, p)
    const syndrome = syndromeOf(code, e)
    const { ehat } = decode(code, syndrome, p, maxIter)
    if (isLogicalError(code, e, ehat)) fails++
  }
  return fails
}

// --- overhead comparison vs the surface code --------------------------------

// Rotated surface code: ~2d²−1 physical qubits protect ONE logical at distance d.
export function surfaceCodePhysical(d) { return 2 * d * d - 1 }

// Physical qubits per logical qubit, at matched distance, for a BB code vs the
// surface code protecting the same number (k) of logical qubits.
export function overheadComparison(code, d) {
  const bbPerLogical = code.n / code.k
  const surfacePerLogical = surfaceCodePhysical(d)
  return {
    bbTotal: code.n, bbLogical: code.k, bbPerLogical,
    surfaceTotal: surfacePerLogical * code.k, surfacePerLogical,
    saving: surfacePerLogical / bbPerLogical,
  }
}
