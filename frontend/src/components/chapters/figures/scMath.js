/**
 * The superconducting chip in closed forms. Chapter 2's figures and its lab
 * read from here. Units are the ones an engineer quotes: nA, kΩ, nm, MHz,
 * GHz, µs.
 *
 * Sources: Ambegaokar and Baratoff (1963) for I_c·R_n; Koch et al. (2007) for
 * the dispersive shift; Houck et al. (2008) for the Purcell rate.
 */

// Aluminium: superconducting gap Δ ≈ 180 µeV. I_c·R_n = πΔ/2e ≈ 0.283 mV.
export const AL_GAP_UEV = 180
const IC_RN_MV = (Math.PI * AL_GAP_UEV * 1e-6) / 2 * 1e3

/** Critical current in nA from the junction's room temperature resistance in kΩ. */
export const icFromRn = (rnKOhm) => (IC_RN_MV * 1e-3 / (rnKOhm * 1e3)) * 1e9

/** Room temperature resistance in kΩ that gives a wanted I_c in nA. */
export const rnFromIc = (icNa) => (IC_RN_MV * 1e-3 / (icNa * 1e-9)) / 1e3

/** Critical current in nA from junction side length (nm) and critical current density (µA/µm²). */
export const icFromArea = (sideNm, jcUaPerUm2 = 1) => (sideNm * sideNm * 1e-6) * jcUaPerUm2 * 1e3

/**
 * Dispersive shift χ in MHz: how far the readout resonator moves when the
 * qubit flips. g and Δ = f_r − f_q in MHz, α (negative) in MHz.
 * χ = (g²/Δ)·α/(Δ+α). The α/(Δ+α) factor is the transmon correction to the
 * two level result g²/Δ; it is what makes χ small and negative.
 */
export const dispersiveShift = (gMHz, deltaMHz, alphaMHz) =>
  ((gMHz * gMHz) / deltaMHz) * (alphaMHz / (deltaMHz + alphaMHz))

/**
 * Purcell limited T1 in µs: the qubit decays through the resonator it is read
 * through. T1 = (Δ/g)² / κ, κ the resonator linewidth in MHz (as 2π·κ rad/s).
 * A Purcell filter multiplies this by `filter` (typically 20 to 100).
 */
export const purcellT1Us = (gMHz, deltaMHz, kappaMHz, filter = 1) =>
  ((deltaMHz / gMHz) ** 2 / (2 * Math.PI * kappaMHz * 1e6)) * 1e6 * filter

/** Dielectric loss limited T1 in µs from internal quality factor and f01 in GHz. */
export const dielectricT1Us = (qInternal, f01GHz) => (qInternal / (2 * Math.PI * f01GHz * 1e9)) * 1e6

/** Combine independent loss channels: rates add. */
export const combineT1 = (...t1s) => 1 / t1s.filter((t) => t > 0).reduce((s, t) => s + 1 / t, 0)

/**
 * Frequency collisions for fixed frequency transmons with a cross resonance
 * gate, in schematic form. Two coupled qubits collide if their detuning is
 * within `band` of 0 (degenerate) or of |α| (the 0→1 of one lines up with the
 * 1→2 of the other). Real collision tables have seven conditions; these two
 * carry the idea and the scaling.
 */
export function countCollisions(freqsGHz, edges, alphaGHz = 0.25, band = 0.04) {
  let n = 0
  for (const [a, b] of edges) {
    const d = Math.abs(freqsGHz[a] - freqsGHz[b])
    if (d < band || Math.abs(d - alphaGHz) < band) n += 1
  }
  return n
}

/**
 * A heavy hex patch: hexagon corners are degree 3 qubits, edge midpoints are
 * degree 2 qubits. `rows` × `cols` hexagons. Returns { nodes: [{x,y}], edges: [[i,j]] }.
 * Coordinates are in hexagon units; scale in the figure.
 */
export function heavyHex(rows = 2, cols = 3) {
  const nodes = []
  const index = new Map()
  const key = (x, y) => `${x.toFixed(3)},${y.toFixed(3)}`
  const add = (x, y) => {
    const k = key(x, y)
    if (!index.has(k)) { index.set(k, nodes.length); nodes.push({ x, y }) }
    return index.get(k)
  }
  const edges = new Set()
  const w = Math.sqrt(3)
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const cx = c * w + (r % 2) * (w / 2)
      const cy = r * 1.5
      const corners = Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 6) + (i * Math.PI) / 3
        return [cx + Math.cos(a), cy + Math.sin(a)]
      })
      for (let i = 0; i < 6; i += 1) {
        const [x1, y1] = corners[i]
        const [x2, y2] = corners[(i + 1) % 6]
        const p = add(x1, y1), q = add(x2, y2), m = add((x1 + x2) / 2, (y1 + y2) / 2)
        edges.add([Math.min(p, m), Math.max(p, m)].join('-'))
        edges.add([Math.min(m, q), Math.max(m, q)].join('-'))
      }
    }
  }
  return { nodes, edges: [...edges].map((e) => e.split('-').map(Number)) }
}

/** A square lattice of the same node count, for comparison. */
export function squareLattice(n) {
  const side = Math.ceil(Math.sqrt(n))
  // Exactly n nodes, row by row, so the comparison is qubit for qubit.
  const nodes = Array.from({ length: n }, (_, i) => ({ x: i % side, y: Math.floor(i / side) }))
  const edges = []
  for (let i = 0; i < n; i += 1) {
    if ((i + 1) % side !== 0 && i + 1 < n) edges.push([i, i + 1])
    if (i + side < n) edges.push([i, i + side])
  }
  return { nodes, edges }
}
