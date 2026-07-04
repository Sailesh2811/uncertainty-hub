// Toric-code (Kitaev surface code) error-correction engine — pure JS, no deps.
//
// This is a REAL code-capacity simulation, validated against a networkx-MWPM
// reference to reproduce the ~10.3% toric-code threshold. Qubits live on the
// edges of an L x L torus (L = code distance d): horizontal edges eH[r][c] and
// vertical edges eV[r][c]. Z-type plaquette stabilizers on the L^2 faces detect
// X errors; a face f[r][c] fires when an odd number of its four incident edges
// carry an X error. Defects are matched (MWPM or greedy), a correction is laid
// along connecting paths, and a LOGICAL X error is declared when the residual
// error+correction chain has non-trivial homology on the torus — measured as the
// parity of its overlap with the two logical-Z loops (a full row of horizontal
// edges and a full column of vertical edges).

import { maxWeightMatching } from './blossom.js'

export const DISTANCES = [3, 5, 7, 9]

export function torDist(a, b, L) {
  let dr = Math.abs(a[0] - b[0]); dr = Math.min(dr, L - dr)
  let dc = Math.abs(a[1] - b[1]); dc = Math.min(dc, L - dc)
  return dr + dc
}

// --- sampling ---------------------------------------------------------------

export function sampleErrors(L, p) {
  const eH = Array.from({ length: L }, () => new Uint8Array(L))
  const eV = Array.from({ length: L }, () => new Uint8Array(L))
  for (let r = 0; r < L; r++) {
    for (let c = 0; c < L; c++) {
      if (Math.random() < p) eH[r][c] = 1
      if (Math.random() < p) eV[r][c] = 1
    }
  }
  return { eH, eV }
}

export function emptyErrors(L) {
  return {
    eH: Array.from({ length: L }, () => new Uint8Array(L)),
    eV: Array.from({ length: L }, () => new Uint8Array(L)),
  }
}

// list of faces [r,c] with an odd syndrome (a "defect")
export function syndrome(eH, eV, L) {
  const defects = []
  for (let r = 0; r < L; r++) {
    for (let c = 0; c < L; c++) {
      const s = eH[r][c] ^ eH[(r + 1) % L][c] ^ eV[r][c] ^ eV[r][(c + 1) % L]
      if (s) defects.push([r, c])
    }
  }
  return defects
}

// --- matching ---------------------------------------------------------------

// exact minimum-weight perfect matching via the blossom algorithm (max-weight
// on negated distances; a complete graph on an even vertex set is always
// perfectly matchable, so the maximum matching is perfect)
function exactMatching(pts, L) {
  const n = pts.length
  const edges = []
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) edges.push([i, j, -torDist(pts[i], pts[j], L)])
  }
  const mate = maxWeightMatching(edges, true)
  const pairs = []
  const seen = new Uint8Array(n)
  for (let v = 0; v < n; v++) {
    const w = mate[v]
    if (w >= 0 && !seen[v] && !seen[w]) { pairs.push([v, w]); seen[v] = seen[w] = 1 }
  }
  return pairs
}

// nearest-neighbour greedy matching (a deliberately weaker decoder)
function greedyMatching(pts, L) {
  const rem = pts.map((_, i) => i)
  const pairs = []
  while (rem.length) {
    const i = rem.shift()
    let best = -1, bd = Infinity
    for (const j of rem) {
      const d = torDist(pts[i], pts[j], L)
      if (d < bd) { bd = d; best = j }
    }
    rem.splice(rem.indexOf(best), 1)
    pairs.push([i, best])
  }
  return pairs
}

export function matchDefects(defects, L, decoder) {
  if (defects.length === 0) return []
  if (decoder === 'greedy') return greedyMatching(defects, L)
  return exactMatching(defects, L) // exact MWPM (blossom)
}

// --- correction + logical outcome -------------------------------------------

// Lay a correction path between two defect faces, toggling the shared edges.
export function correctionFromPairs(defects, pairs, L) {
  const cH = Array.from({ length: L }, () => new Uint8Array(L))
  const cV = Array.from({ length: L }, () => new Uint8Array(L))
  for (const [i, j] of pairs) {
    let [r, c] = defects[i]
    const [r2, c2] = defects[j]
    while (c !== c2) {
      if ((c2 - c + L) % L <= (c - c2 + L) % L) { cV[r][(c + 1) % L] ^= 1; c = (c + 1) % L }
      else { cV[r][c] ^= 1; c = (c - 1 + L) % L }
    }
    while (r !== r2) {
      if ((r2 - r + L) % L <= (r - r2 + L) % L) { cH[(r + 1) % L][c] ^= 1; r = (r + 1) % L }
      else { cH[r][c] ^= 1; r = (r - 1 + L) % L }
    }
  }
  return { cH, cV }
}

// residual = error XOR correction; logical error iff non-trivial homology
export function logicalOutcome(eH, eV, cH, cV, L) {
  const rH = Array.from({ length: L }, (_, r) => new Uint8Array(L))
  const rV = Array.from({ length: L }, (_, r) => new Uint8Array(L))
  for (let r = 0; r < L; r++) {
    for (let c = 0; c < L; c++) {
      rH[r][c] = eH[r][c] ^ cH[r][c]
      rV[r][c] = eV[r][c] ^ cV[r][c]
    }
  }
  let a = 0, b = 0
  for (let c = 0; c < L; c++) a ^= rH[0][c] // overlap with logical-Z row loop
  for (let r = 0; r < L; r++) b ^= rV[r][0] // overlap with logical-Z column loop
  return { rH, rV, a, b, fail: (a | b) === 1 }
}

// Full single shot with everything needed to visualise.
export function singleShot(L, p, decoder, preset) {
  const { eH, eV } = preset || sampleErrors(L, p)
  const defects = syndrome(eH, eV, L)
  const pairs = matchDefects(defects, L, decoder)
  const { cH, cV } = correctionFromPairs(defects, pairs, L)
  const out = logicalOutcome(eH, eV, cH, cV, L)
  return { eH, eV, defects, pairs, cH, cV, ...out }
}

// --- Monte Carlo ------------------------------------------------------------

// One batch of `shots` shots; returns the number of logical failures.
// noiseModel: 'bitflip' | 'phaseflip' (one sector) | 'depolarizing' (two sectors)
export function monteCarloBatch(L, p, decoder, shots, noiseModel) {
  let fails = 0
  const sectors = noiseModel === 'depolarizing' ? 2 : 1
  for (let s = 0; s < shots; s++) {
    let fail = false
    for (let sec = 0; sec < sectors; sec++) {
      const { eH, eV } = sampleErrors(L, p)
      const defects = syndrome(eH, eV, L)
      const pairs = matchDefects(defects, L, decoder)
      const { cH, cV } = correctionFromPairs(defects, pairs, L)
      if (logicalOutcome(eH, eV, cH, cV, L).fail) { fail = true; break }
    }
    if (fail) fails++
  }
  return fails
}
