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
  [ORBIT.INNER]: { rx: 0.235, ry: 0.225 },
  [ORBIT.OUTER]: { rx: 0.385, ry: 0.360 },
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
