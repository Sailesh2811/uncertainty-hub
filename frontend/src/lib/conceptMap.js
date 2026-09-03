import { TRACKS } from './lessons.js'

/**
 * The concept maps — one radial map per track, and the editorial matter that
 * frames it.
 *
 * The syllabus this replaced was a numbered list, which encodes exactly one
 * relationship: what comes after what. That is the least interesting thing
 * about a curriculum. What a reader actually needs to know is *why* the next
 * lesson follows — that measurement is interesting because superposition is,
 * that Grover and Deutsch–Jozsa are the same oracle trick used twice, that
 * error correction exists because of the noise model two lessons earlier. A
 * map can carry that; a list cannot.
 *
 * ── The layout rule, and it is a rule, not decoration ──
 *
 * Each map has a **core**: the one object the whole track is about. A lesson
 * sits on the **inner orbit** if and only if it is directly about that object,
 * and inner-orbit lessons are the ones drawn spoked to the centre. Everything
 * else sits on the outer orbit and is reached through its relations. So the
 * two radii are not two sizes of importance — they answer a specific question
 * ("is this lesson about the core, or about something the core makes
 * possible?") and the drawing answers it the same way every time.
 *
 * Angles are hand-set rather than generated. Twenty-six nodes across four maps
 * is small enough to tune, and a generated ring either collides labels or
 * spaces them evenly at the cost of putting unrelated topics next to each
 * other. Node order runs clockwise from twelve o'clock in curriculum order, so
 * the reading sequence is still recoverable from the map — it is just no
 * longer the only thing the map says.
 *
 * ── Angle convention ──
 *
 * Degrees, screen space: 0° is east, 90° is *south* (y grows downward in both
 * SVG and CSS), 180° west, 270° north. Written as compass-free numbers on
 * purpose — the renderer does `x = cx + rx·cos θ`, `y = cy + ry·sin θ` with no
 * sign flips to remember.
 *
 * ── Relations ──
 *
 * Every edge carries a label, and the label is the point: an unlabelled line
 * between two topics asserts that they are related without saying how, which
 * is a decoration of knowledge rather than a piece of it.
 *
 * The labels are *not* drawn on the curves. A chord's midpoint lands under a
 * node chip about half the time, and three chords meeting at one node stack
 * their captions in the same square inch — so the figure lights the edges and
 * the readout beneath it prints what they say, at a size meant for reading.
 *
 * Edges are undirected. Prerequisite order is already carried by the clockwise
 * layout and by the lesson numbering; drawing arrowheads as well would claim a
 * strictness the material does not have (you can read the noise model before
 * VQE or after, and both ways work).
 *
 * Maps are deliberately self-contained per track: no edge crosses a track
 * boundary. Cross-track dependencies are real, but drawing them would require
 * every map to render nodes belonging to other maps, and the honest place for
 * "this level assumes the last one" is the prose beside the map, where it
 * already is.
 */

const ORBIT = { INNER: 'inner', OUTER: 'outer' }

/**
 * Exported for the test suite only. `buildMap` filters unknown ids rather than
 * throwing — a runtime blank figure beats a runtime crash — which means a
 * lesson renamed in lib/lessons.js would silently vanish from its own map. The
 * test asserts against the raw spec so that drift fails a build instead.
 */
export const MAP_SPECS = {
  // ── Level 1 ─────────────────────────────────────────────────────────
  beginner: {
    core: {
      label: 'The Qubit',
      caption: 'One two-level system, and everything you can do to a single one of them.',
    },
    scope:
      'The whole of this level is one object seen from five sides: what a qubit is, what moves it, what it means for it to be in two states at once, what happens when you look, and what changes when there are two of them.',
    prereq: 'Complex numbers and matrix multiplication. No physics.',
    nodes: {
      qubits_states: {
        angle: 270,
        orbit: ORBIT.INNER,
        caption: 'Amplitudes, Dirac notation, and the Bloch sphere the state lives on.',
      },
      single_gates: {
        angle: 342,
        orbit: ORBIT.INNER,
        caption: 'Unitary rotations — the only moves the state is allowed to make.',
      },
      superposition: {
        angle: 54,
        orbit: ORBIT.OUTER,
        caption: 'Both outcomes at once, with a relative phase that decides what happens next.',
      },
      measurement: {
        angle: 126,
        orbit: ORBIT.OUTER,
        caption: 'The Born rule, and the one irreversible thing in the whole theory.',
      },
      entanglement: {
        angle: 198,
        orbit: ORBIT.OUTER,
        caption: 'Two qubits with one state between them, which neither owns alone.',
      },
    },
    relations: [
      ['qubits_states', 'single_gates', 'gates rotate the state'],
      ['qubits_states', 'superposition', 'a state can be both at once'],
      ['single_gates', 'superposition', 'H is what makes one'],
      ['superposition', 'measurement', 'collapses the moment you read it'],
      ['superposition', 'entanglement', 'superposition shared across two qubits'],
      ['measurement', 'entanglement', 'reading one fixes the other'],
    ],
  },

  // ── Level 2 ─────────────────────────────────────────────────────────
  intermediate: {
    core: {
      label: 'The Register',
      caption: 'Many qubits held as one inseparable state. Every protocol here is a way of steering it.',
    },
    scope:
      'Once there is more than one qubit, interference becomes something you can aim. This level is the catalogue of what people have aimed it at — communication protocols, the oracle algorithms, the Fourier machinery underneath most of them — and the first honest look at what noise does to all of it.',
    prereq: 'Level 1, or an equivalent grip on Dirac notation and tensor products.',
    nodes: {
      multi_qubit_system: {
        angle: 270,
        orbit: ORBIT.INNER,
        caption: 'Tensor products, and why 2ⁿ amplitudes will not factor into n qubits.',
      },
      superdense_coding: {
        angle: 306,
        orbit: ORBIT.OUTER,
        caption: 'Two classical bits carried by one qubit, given a pair shared in advance.',
      },
      quantum_teleportation: {
        angle: 342,
        orbit: ORBIT.OUTER,
        caption: 'An unknown state moved with two classical bits and no copy left behind.',
      },
      deutsch_jozsa: {
        angle: 18,
        orbit: ORBIT.OUTER,
        caption: 'One query where classically you would need exponentially many.',
      },
      qft: {
        angle: 54,
        orbit: ORBIT.INNER,
        caption: 'The change of basis that turns a period into something you can measure.',
      },
      phase_estimation: {
        angle: 90,
        orbit: ORBIT.OUTER,
        caption: 'Reading an eigenvalue off a unitary, to as many bits as you can afford.',
      },
      grovers_algorithm: {
        angle: 126,
        orbit: ORBIT.OUTER,
        caption: 'Amplitude amplification: a quadratic speedup, and provably no better.',
      },
      vqe: {
        angle: 162,
        orbit: ORBIT.OUTER,
        caption: 'A shallow ansatz plus a classical optimizer, built for hardware that is not ready.',
      },
      noise_model: {
        angle: 198,
        orbit: ORBIT.INNER,
        caption: 'Decoherence, gate error and readout error — what the register actually does.',
      },
      quantum_error_correction: {
        angle: 234,
        orbit: ORBIT.OUTER,
        caption: 'Spreading one logical qubit over many physical ones so errors can be caught.',
      },
    },
    relations: [
      ['multi_qubit_system', 'superdense_coding', 'the first thing a shared pair is good for'],
      ['multi_qubit_system', 'deutsch_jozsa', 'queries the whole register at once'],
      ['multi_qubit_system', 'quantum_error_correction', 'spreads one qubit over many'],
      ['superdense_coding', 'quantum_teleportation', 'the same Bell pair, run backwards'],
      ['deutsch_jozsa', 'grovers_algorithm', 'the same oracle trick, used twice'],
      ['deutsch_jozsa', 'qft', 'phase kickback, generalised'],
      ['qft', 'phase_estimation', 'reads the phase off the register'],
      ['qft', 'grovers_algorithm', 'both are interference, aimed differently'],
      ['phase_estimation', 'vqe', 'the exact answer VQE approximates'],
      ['noise_model', 'quantum_error_correction', 'the errors it exists to undo'],
      ['noise_model', 'vqe', 'why the ansatz has to stay shallow'],
      ['quantum_teleportation', 'quantum_error_correction', 'measure-and-correct, same shape'],
    ],
  },

  // ── Level 3 ─────────────────────────────────────────────────────────
  advance: {
    core: {
      label: 'Scale',
      caption: 'Depth, qubit count and error budget — the three numbers that decide whether an algorithm is real.',
    },
    scope:
      'These are the algorithms whose value is not in dispute and whose cost is. Each one is studied twice over: what it computes, and what it would take to run — which is why the surface code belongs in the same level rather than in an appendix.',
    prereq: 'Level 2, plus comfort with unitary operators and complexity classes.',
    nodes: {
      shors_algorithm: {
        angle: 270,
        orbit: ORBIT.INNER,
        caption: 'Factoring in polynomial time — period finding wearing a number-theory hat.',
      },
      hamiltonian_simulation: {
        angle: 342,
        orbit: ORBIT.OUTER,
        caption: 'Trotter, qubitization, and the application quantum computers were proposed for.',
      },
      qaoa: {
        angle: 54,
        orbit: ORBIT.OUTER,
        caption: 'Cost and mixer Hamiltonians alternated p times, tuned from the outside.',
      },
      quantum_walks: {
        angle: 126,
        orbit: ORBIT.OUTER,
        caption: 'Diffusion that interferes with itself, and spreads quadratically faster for it.',
      },
      surface_code: {
        angle: 198,
        orbit: ORBIT.INNER,
        caption: 'Stabilizer measurement on a lattice, and the threshold that makes scale possible.',
      },
    },
    relations: [
      ['shors_algorithm', 'surface_code', 'what makes that much depth survivable'],
      ['hamiltonian_simulation', 'qaoa', 'the same Trotter machinery'],
      ['hamiltonian_simulation', 'quantum_walks', 'a continuous-time walk is a simulation'],
      ['qaoa', 'quantum_walks', 'both search a graph, differently'],
      ['surface_code', 'hamiltonian_simulation', 'the same overhead question, asked of chemistry'],
      ['shors_algorithm', 'quantum_walks', 'period finding is a walk on a cycle'],
    ],
  },

  // ── Level 4 ─────────────────────────────────────────────────────────
  research: {
    core: {
      label: 'The Frontier',
      caption: 'Where the answer is not settled. Each of these is a live argument with a simulator attached.',
    },
    scope:
      'No quiz closes these lessons, because a quiz would have to pretend the answers are known. Each one ends on the open questions instead, and each is paired with a studio built for that topic so you can push on the claim yourself.',
    prereq: 'Level 3, and enough mathematics to read a paper without flinching.',
    nodes: {
      variational_quantum_algorithms: {
        angle: 270,
        orbit: ORBIT.INNER,
        caption: 'The whole NISQ programme, and the barren-plateau problem underneath it.',
      },
      quantum_machine_learning: {
        angle: 330,
        orbit: ORBIT.OUTER,
        caption: 'Quantum kernels and where a provable separation has actually been shown.',
      },
      topological_quantum_computing: {
        angle: 30,
        orbit: ORBIT.OUTER,
        caption: 'Anyons braided into gates that are protected by their own geometry.',
      },
      quantum_chemistry: {
        angle: 90,
        orbit: ORBIT.OUTER,
        caption: 'Ground-state energies, and the resource estimates that keep moving.',
      },
      fault_tolerant_quantum_computing: {
        angle: 150,
        orbit: ORBIT.INNER,
        caption: 'Magic states, code distance, and the real cost of a logical operation.',
      },
      quantum_networking: {
        angle: 210,
        orbit: ORBIT.OUTER,
        caption: 'Repeaters, entanglement distribution, and computers made of several computers.',
      },
    },
    relations: [
      ['variational_quantum_algorithms', 'quantum_machine_learning', 'the ansatz becomes the model'],
      ['variational_quantum_algorithms', 'quantum_chemistry', 'its first and best-argued target'],
      ['fault_tolerant_quantum_computing', 'topological_quantum_computing', 'correction built into the hardware instead'],
      ['fault_tolerant_quantum_computing', 'quantum_chemistry', 'what an exact answer would actually cost'],
      ['fault_tolerant_quantum_computing', 'quantum_networking', 'logical qubits spread across machines'],
      ['quantum_chemistry', 'quantum_machine_learning', 'learned wavefunctions, from both directions'],
    ],
  },
}

/**
 * The drawing surface, in its own units. Node positions are stored as
 * fractions of these, so the SVG edge layer and the absolutely-positioned HTML
 * node chips are laid out from the same numbers and cannot drift apart. The
 * container is given this exact aspect ratio in CSS, which is what keeps the
 * SVG from distorting stroke widths.
 *
 * Wider than tall because labels run horizontally: an ellipse gives the nodes
 * at east and west the room their text needs without pushing the ones at north
 * and south off the top of the figure. Flat enough, too, that a whole level —
 * its header, its scope note and its map — fits on one screen; at 4:3 the
 * figure alone was taller than the viewport and you could never see a level as
 * a single object, which is the only reason to draw one.
 */
export const MAP_W = 1400
export const MAP_H = 880

/**
 * Orbit radii as fractions of the drawing surface. Exported because the
 * renderer draws the two rings the nodes sit on, and a ring that does not pass
 * exactly through its own nodes is worse than no ring at all — so both have to
 * read the same numbers.
 */
export const ORBIT_RADII = {
  [ORBIT.INNER]: { rx: 0.205, ry: 0.196 },
  [ORBIT.OUTER]: { rx: 0.330, ry: 0.312 },
}

const RADII = ORBIT_RADII

const MAPS = MAP_SPECS

function position(angle, orbit) {
  const { rx, ry } = RADII[orbit] ?? RADII[ORBIT.OUTER]
  const theta = (angle * Math.PI) / 180
  return {
    x: MAP_W / 2 + rx * MAP_W * Math.cos(theta),
    y: MAP_H / 2 + ry * MAP_H * Math.sin(theta),
  }
}

export const CENTRE = { x: MAP_W / 2, y: MAP_H / 2 }

/**
 * Where a spoke starts. Not the centre point: the core carries a label and a
 * caption, and a line drawn from the true centre strikes straight through
 * them. Spokes begin on this ellipse instead — just outside the core's
 * halo — so the centre reads as a thing the spokes point at rather than a
 * junction box they all pass through.
 */
const CORE_GAP = { rx: 0.118, ry: 0.155 }

/**
 * Build the drawable map for one track: nodes already positioned, edges
 * already resolved to coordinates, and the spokes implied by the inner orbit.
 *
 * Returns null for a track with no map rather than throwing, so adding a track
 * to lib/lessons.js without a map here degrades to "no figure" instead of a
 * blank page.
 */
export function buildMap(trackKey) {
  const spec = MAPS[trackKey]
  const track = TRACKS.find((t) => t.key === trackKey)
  if (!spec || !track) return null

  const nodes = track.lessons
    .filter((lesson) => spec.nodes[lesson.id])
    .map((lesson, index) => {
      const node = spec.nodes[lesson.id]
      return {
        id: lesson.id,
        label: lesson.label,
        index,
        caption: node.caption,
        orbit: node.orbit,
        angle: node.angle,
        ...position(node.angle, node.orbit),
      }
    })

  const byId = new Map(nodes.map((n) => [n.id, n]))

  // Spokes are derived, never authored: the inner orbit *is* the set of
  // lessons about the core, so a node cannot end up drawn inner and unspoked.
  const spokes = nodes
    .filter((n) => n.orbit === ORBIT.INNER)
    .map((n) => {
      const theta = (n.angle * Math.PI) / 180
      return {
        id: `core-${n.id}`,
        to: n.id,
        from: null,
        x1: CENTRE.x + CORE_GAP.rx * MAP_W * Math.cos(theta),
        y1: CENTRE.y + CORE_GAP.ry * MAP_H * Math.sin(theta),
        x2: n.x,
        y2: n.y,
      }
    })

  const edges = spec.relations
    .filter(([a, b]) => byId.has(a) && byId.has(b))
    .map(([a, b, label]) => {
      const from = byId.get(a)
      const to = byId.get(b)
      // Chords bow toward the centre so they read as crossing the ring rather
      // than cutting across the figure, and so two edges between neighbouring
      // nodes stay visually distinct from the ring itself.
      const mx = (from.x + to.x) / 2
      const my = (from.y + to.y) / 2
      const cx = mx + (CENTRE.x - mx) * 0.32
      const cy = my + (CENTRE.y - my) * 0.32
      return {
        id: `${a}--${b}`,
        from: a,
        to: b,
        label,
        x1: from.x,
        y1: from.y,
        x2: to.x,
        y2: to.y,
        cx,
        cy,
      }
    })

  return {
    track,
    core: spec.core,
    scope: spec.scope,
    prereq: spec.prereq,
    nodes,
    spokes,
    edges,
  }
}

/** Every track that has a map, in curriculum order. */
export const CONCEPT_MAPS = TRACKS.map((t) => buildMap(t.key)).filter(Boolean)

/* ═══════════════════════════════════════════════════════════════════════
   THE ARCHIPELAGO — the four maps as one figure

   The four maps above are correct and were unreachable as a set: each one
   was a separate figure down a scrolling page, so the reader could see a
   level but never the course. Nothing said how Level 2 follows Level 1,
   because no line could cross a figure boundary.

   The archipelago is the containing view. One surface, four islands, and a
   labelled strait between consecutive levels — the same rule as inside a
   map: an unlabelled line asserts a relationship without saying which.
   Selecting an island expands it in place, and the map already authored
   above is what it expands into. So there is one figure, at two zooms, and
   the zoom is the navigation.

   Both states share MAP_W × MAP_H. That is not a coincidence to be tidied
   away later: the surface must not change aspect ratio between the two
   states, or the expansion is a jump-cut rather than a zoom.
═══════════════════════════════════════════════════════════════════════ */

/**
 * Island silhouettes. Each is a closed spline through a ring of points whose
 * radii are jittered by a seeded generator, so a track's coastline is
 * distinctive, stable across reloads, and not hand-drawn four times.
 *
 * Drawn in a local 0..200 box and stretched to whatever box the island
 * occupies, which is what lets one path serve both the small island and the
 * expanded one without re-deriving anything.
 */
export const ISLE_BOX = 200

function hashSeed(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function seededRandom(seed) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

const round2 = (n) => Math.round(n * 100) / 100

/**
 * Closed Catmull-Rom through `pts`, emitted as cubic beziers. A polygon
 * reads as a gem and a circle reads as a bubble; only a smooth closed curve
 * with unequal radii reads as land.
 */
function closedSpline(pts) {
  const n = pts.length
  let d = `M ${round2(pts[0].x)} ${round2(pts[0].y)}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }
    d += ` C ${round2(c1.x)} ${round2(c1.y)}, ${round2(c2.x)} ${round2(c2.y)}, ${round2(p2.x)} ${round2(p2.y)}`
  }
  return `${d} Z`
}

/**
 * Where an island's high ground is: the point its contour rings nest around.
 * Not the centre of the box — rings that nest concentrically read as a target
 * or as tree rings, and terrain never does that. Seeded from the same string
 * as the coastline, so a track's hill is where its hill has always been.
 */
export function islandPeak(seed) {
  const rand = seededRandom(hashSeed(`${seed}-peak`))
  const c = ISLE_BOX / 2
  return {
    x: round2(c + (rand() * 2 - 1) * c * 0.22),
    y: round2(c + (rand() * 2 - 1) * c * 0.22),
  }
}

export const ISLE_POINTS = 19

/**
 * The harmonics the coastline is built from, and how far each one pushes.
 *
 * A radius drawn per point from an independent random number gives a rim that
 * jitters in and out point to point, which reads as a wobbly circle rather
 * than as a coast: every feature is one point wide, so there are no bays and
 * no headlands, only noise. A short Fourier series gives the opposite. The
 * second harmonic decides the island's overall lean, the third and fifth cut
 * the bays, and the seventh roughens what is left, so features arrive at four
 * different sizes the way a real shoreline's do.
 *
 * It is also exactly periodic, so the last point meets the first with no seam
 * to hide, which an independent-per-point radius cannot promise.
 */
const COAST_HARMONICS = [
  { h: 2, amp: 1.0 },
  { h: 3, amp: 0.62 },
  { h: 5, amp: 0.38 },
  { h: 7, amp: 0.2 },
]

export const ISLE_POINTS_DEFAULT_WOBBLE = 0.31

/**
 * The points a coastline is splined through, already fitted to the box.
 *
 * Exported because the island has to *contain* the topics seated on it: a seat
 * outside the coast is a territory clipped away to nothing and a label
 * floating in the sea. The ring bounds the curve from below — a closed spline
 * never dips further inside than the chord between two of its points — so the
 * test can check the containment rigorously without evaluating any beziers.
 *
 * That bound is what caps `wobble`. The deepest inlet the profile cuts has to
 * stay outside the outermost seat, and conceptMap.test.js fails the build if
 * it does not, so this number cannot be raised on looks alone.
 */
export function islandRing(seed, { points = ISLE_POINTS, wobble = ISLE_POINTS_DEFAULT_WOBBLE } = {}) {
  const rand = seededRandom(hashSeed(seed))
  const c = ISLE_BOX / 2

  // One phase per harmonic, drawn once so the shape is stable per track.
  const phases = COAST_HARMONICS.map(() => rand() * Math.PI * 2)
  const norm = COAST_HARMONICS.reduce((s, t) => s + t.amp, 0)

  const ring = []
  for (let i = 0; i < points; i++) {
    const theta = (i / points) * Math.PI * 2
    let d = 0
    COAST_HARMONICS.forEach((term, j) => {
      d += term.amp * Math.sin(term.h * theta + phases[j])
    })
    // d is in [-norm, norm]; map to [0, 1] so the radius only ever comes in
    // from the box edge, never out past it.
    const k = 1 - wobble * (0.5 + d / (2 * norm))
    ring.push({ x: c + c * k * Math.cos(theta), y: c + c * k * Math.sin(theta) })
  }

  // Fit the curve to the box, rather than the ring it was built from. A spline
  // bulges past its own points between them, so a ring drawn at the box edge
  // produces a coastline that spills out of it — and since the box is what
  // keeps two islands apart, a spill is two islands touching. Scaling by the
  // control hull is a safe over-estimate: a bezier never leaves it.
  const hull = closedSpline(ring)
    .match(/-?\d+(?:\.\d+)?/g)
    .map(Number)
  const spread = Math.max(...hull.map((n) => Math.abs(n - c)))
  const fit = (c - 2) / spread // 2 units of margin for the stroke

  return ring.map((p) => ({
    x: round2(c + (p.x - c) * fit),
    y: round2(c + (p.y - c) * fit),
  }))
}

export function islandPath(seed, options) {
  return closedSpline(islandRing(seed, options))
}

/**
 * Where each island sits, and how big it is, as fractions of the surface.
 * Deliberately not a 2×2 grid: a grid is a table with rounded corners, and
 * the point of the figure is that the four levels are places rather than
 * rows. The boxes do not overlap — checked in conceptMap.test.js, because
 * two islands that touch read as one landmass.
 */
export const ISLAND_SPECS = {
  beginner:     { part: '1', name: 'Beginner',     x: 0.225, y: 0.300, w: 0.300, h: 0.400 },
  intermediate: { part: '2', name: 'Intermediate', x: 0.680, y: 0.245, w: 0.310, h: 0.400 },
  advance:      { part: '3', name: 'Advanced',     x: 0.300, y: 0.740, w: 0.300, h: 0.390 },
  research:     { part: '4', name: 'Research',     x: 0.765, y: 0.705, w: 0.300, h: 0.400 },
}

/**
 * The expanded island: the box the coastline grows into once a level is
 * selected. Wide enough to sit behind the outer orbit (0.385 / 0.360 of the
 * surface, so the ring's extremes are at ±0.385 and ±0.360 from centre) with
 * a margin of coast beyond the outermost node chip.
 */
export const ISLAND_EXPANDED = { x: 0.5, y: 0.5, w: 0.94, h: 0.94 }

/**
 * The straits. One per consecutive pair of levels, and each says what the
 * crossing costs you — which is the one thing four separate figures could
 * never state, since no line could leave a figure.
 *
 * Only consecutive pairs: Level 1 does not connect to Level 3 with an edge
 * saying "eventually", and a mesh of six lines between four islands would
 * assert that every level leans on every other.
 */
export const STRAIT_SPECS = [
  ['beginner', 'intermediate', 'one qubit becomes a register, and the register can be entangled'],
  ['intermediate', 'advance', 'the algorithms only pay off on hardware that survives its own noise'],
  ['advance', 'research', 'once errors are correctable, the open questions are what is left'],
]

/* ── Territories ─────────────────────────────────────────────────────────
 *
 * An open island is partitioned: the core object holds the interior and every
 * topic holds the ground around its own coordinate, with a drawn frontier
 * between neighbours. The topics used to be cards floating over the map, and
 * a card is a list item that happens to have coordinates — it says a topic is
 * *at* a place, where a region says the topic *is* a place, with an extent and
 * with neighbours. The frontier between two regions is then the same fact the
 * chord between two nodes carries, drawn once more in the ground.
 *
 * The partition is an additively weighted Voronoi diagram over the topic
 * coordinates the map already declares, so no second layout exists to drift
 * from the first: move a node and its territory moves with it.
 *
 * All of it is computed in the island's own 0..ISLE_BOX box, the same box the
 * coastline is drawn in, so the browser can clip the regions to the coast and
 * one non-uniform stretch carries coast and frontiers together.
 */

/** Surface fraction to island-local, through the expanded island's box. */
function toIsleLocal(fx, fy) {
  const { x, y, w, h } = ISLAND_EXPANDED
  return {
    x: ((fx - (x - w / 2)) / w) * ISLE_BOX,
    y: ((fy - (y - h / 2)) / h) * ISLE_BOX,
  }
}

/**
 * The core's weight, in island units. Unweighted, the capital's cell is
 * bounded by the bisectors to the inner orbit and comes out smaller than the
 * label printed on it — the region would be a detail inside its own caption.
 * The weight pushes each of those bisectors outward by half of it.
 */
export const CORE_WEIGHT = 30

/** Keep the half-plane clipping starting well outside the coast. */
const ISLE_MARGIN = 40

/**
 * Clip a convex polygon to the half-plane of points closer to `a` than to
 * `b`, with the dividing plane shifted by the two weights. Sutherland-Hodgman
 * against one line, which is all a Voronoi cell ever needs: a cell is the
 * intersection of one half-plane per other site.
 */
function clipToHalfPlane(poly, a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy)
  if (len === 0) return poly
  const nx = dx / len
  const ny = dy / len
  // Midpoint, then pushed toward b by half the weight difference, which is
  // what gives the core a capital-sized region without moving any site.
  const shift = ((a.w ?? 0) - (b.w ?? 0)) / 2
  const mx = (a.x + b.x) / 2 + nx * shift
  const my = (a.y + b.y) / 2 + ny * shift

  const side = (p) => (p.x - mx) * nx + (p.y - my) * ny
  const out = []
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]
    const q = poly[(i + 1) % poly.length]
    const dp = side(p)
    const dq = side(q)
    if (dp <= 0) out.push(p)
    if ((dp <= 0) !== (dq <= 0)) {
      const t = dp / (dp - dq)
      out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })
    }
  }
  return out
}

/**
 * One convex cell per site. O(n²) in the number of sites, which for eleven of
 * them is nothing, and it needs no half-edge structure to be read back.
 */
export function voronoiCells(sites) {
  const lo = -ISLE_MARGIN
  const hi = ISLE_BOX + ISLE_MARGIN
  return sites.map((site, i) => {
    let cell = [
      { x: lo, y: lo },
      { x: hi, y: lo },
      { x: hi, y: hi },
      { x: lo, y: hi },
    ]
    for (let j = 0; j < sites.length; j++) {
      if (j !== i) cell = clipToHalfPlane(cell, site, sites[j])
    }
    return cell
  })
}

const polygonPath = (poly) =>
  `${poly.map((p, i) => `${i ? 'L' : 'M'} ${round2(p.x)} ${round2(p.y)}`).join(' ')} Z`

/** The regions of one level: the core's, then one per topic in reading order. */
export function islandRegions(map) {
  const sites = [
    { id: 'core', kind: 'core', ...toIsleLocal(0.5, 0.5), w: CORE_WEIGHT },
    ...map.nodes.map((node) => ({
      id: node.id,
      kind: 'topic',
      ...toIsleLocal(node.x / MAP_W, node.y / MAP_H),
      w: 0,
    })),
  ]

  return voronoiCells(sites).map((cell, i) => ({
    id: sites[i].id,
    kind: sites[i].kind,
    seat: { x: round2(sites[i].x), y: round2(sites[i].y) },
    polygon: cell.map((p) => ({ x: round2(p.x), y: round2(p.y) })),
    d: polygonPath(cell),
  }))
}

/**
 * Build the archipelago: every island positioned and given a coastline, its
 * territories, and every strait resolved to coordinates.
 *
 * Islands carry their own map, so a caller holds one object per level rather
 * than joining two lists by track key at render time.
 */
export function buildArchipelago() {
  const islands = CONCEPT_MAPS.map((map) => {
    const spec = ISLAND_SPECS[map.track.key]
    if (!spec) return null
    return {
      key: map.track.key,
      part: spec.part,
      name: spec.name,
      map,
      path: islandPath(map.track.key),
      peak: islandPeak(map.track.key),
      regions: islandRegions(map),
      // Fractions of the surface, because the islands are HTML boxes laid
      // over the same coordinate space the wires are drawn in.
      box: { x: spec.x, y: spec.y, w: spec.w, h: spec.h },
      // Absolute, for the straits, which are SVG.
      cx: spec.x * MAP_W,
      cy: spec.y * MAP_H,
    }
  }).filter(Boolean)

  const byKey = new Map(islands.map((i) => [i.key, i]))

  const straits = STRAIT_SPECS.filter(([a, b]) => byKey.has(a) && byKey.has(b)).map(
    ([a, b, label]) => {
      const from = byKey.get(a)
      const to = byKey.get(b)
      // Bowed away from the centre of the surface, the opposite of a chord
      // inside a map: a strait bowed inward would run under whichever island
      // sits opposite, and the two curvatures also keep the two kinds of line
      // from being read as the same kind of statement.
      const mx = (from.cx + to.cx) / 2
      const my = (from.cy + to.cy) / 2

      // Pulled back to the coast at both ends. Run to the centres and the
      // line shows through the translucent land as a spoke into the middle of
      // the island, which says the crossing arrives somewhere in particular
      // when what it means is that it arrives at the island.
      const dx = to.cx - from.cx
      const dy = to.cy - from.cy
      const len = Math.hypot(dx, dy) || 1
      const off = (isle) =>
        (Math.abs((dx / len) * isle.box.w * MAP_W) + Math.abs((dy / len) * isle.box.h * MAP_H)) / 2

      const fromGap = off(from)
      const toGap = off(to)

      return {
        id: `${a}~${b}`,
        from: a,
        to: b,
        label,
        x1: from.cx + (dx / len) * fromGap,
        y1: from.cy + (dy / len) * fromGap,
        x2: to.cx - (dx / len) * toGap,
        y2: to.cy - (dy / len) * toGap,
        cx: mx + (mx - MAP_W / 2) * 0.30,
        cy: my + (my - MAP_H / 2) * 0.30,
      }
    }
  )

  return { islands, straits }
}

export const ARCHIPELAGO = buildArchipelago()
