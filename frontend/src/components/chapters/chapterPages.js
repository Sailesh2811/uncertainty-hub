/**
 * Chapter pagination — how a long-form chapter is cut into pages.
 *
 * A chapter is written as one continuous argument, which is the right way to
 * write it and the wrong way to read it: the first chapter runs ten numbered
 * parts, eleven live figures, four worked examples and a lab, and a reader who
 * meets all of that as a single scroll has no idea where they are, no place to
 * stop, and no sense of having finished anything until the very end.
 *
 * So the parts are grouped into pages, each one a self-contained sitting with
 * its own address (`/lesson/:id/:slug`). Nothing about the chapter's content
 * changes — the parts keep their numbering, and figure numbers still run 1..11
 * across the whole chapter, because the prose says things like "as Fig. 8
 * showed" and those references have to survive the cut. Only what is on screen
 * at once changes.
 *
 * This module is deliberately data-only and cheap to import: the page list has
 * to be readable by the router and the pager *without* pulling in the chapter
 * component, which is lazy for good reason (bespoke SVG, continuous
 * animation).
 *
 * Rules that hold for every chapter listed here:
 *  - The first page carries the chapter cover.
 *  - The last page carries the exit panel, the lab and the knowledge check —
 *    that is where a lesson is completed, so it must be reachable by paging
 *    forward and must not be duplicated on any earlier page.
 *  - `parts` are the DOM ids of the `<Part>`s on that page, in order, and
 *    double as the page's section rail.
 */

/** Pages of the beginner chapter "Qubits and Quantum States". */
const QUBITS_STATES_PAGES = [
  {
    slug: 'the-bit',
    label: 'The bit',
    title: 'Where a qubit comes from',
    lede: 'The ordinary case, stated precisely, and three physical systems that really are qubits.',
    parts: [
      { id: 'part-bit', label: 'The bit' },
      { id: 'part-hardware', label: 'Hardware' },
    ],
  },
  {
    slug: 'writing-a-state',
    label: 'State vector',
    title: 'Writing a state down',
    lede: 'Two numbers describe a qubit, and the fact that they may be negative is the whole story.',
    parts: [
      { id: 'part-vector', label: 'State vector' },
      { id: 'part-interference', label: 'Interference' },
    ],
  },
  {
    slug: 'probability-and-phase',
    label: 'Born rule',
    title: 'From amplitude to probability',
    lede: 'What squaring buys you, what it throws away, and the phase that survives in the gap.',
    parts: [
      { id: 'part-born', label: 'Born rule' },
      { id: 'part-complex', label: 'Complex' },
      { id: 'part-phase', label: 'Phase' },
    ],
  },
  {
    slug: 'bloch-sphere',
    label: 'Bloch sphere',
    title: 'Every state, on one sphere',
    lede: 'The picture, earned rather than memorised. It only makes sense once phase exists.',
    parts: [
      { id: 'part-bloch', label: 'Bloch sphere' },
    ],
  },
  {
    slug: 'measurement',
    label: 'Measurement',
    title: 'Measurement, and what it costs',
    lede: 'The part that takes something away, then the traps, the lab, and the knowledge check.',
    parts: [
      { id: 'part-measure', label: 'Measurement' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the beginner chapter "Single Qubit Gates". */
const SINGLE_GATES_PAGES = [
  {
    slug: 'what-a-gate-is',
    label: 'What a gate is',
    title: 'The other thing you can do to a qubit',
    lede: 'One verb that can be undone, one that cannot, and the single multiplication that defines the first.',
    parts: [
      { id: 'part-what', label: 'The other verb' },
      { id: 'part-matrix', label: 'The product' },
    ],
  },
  {
    slug: 'flip-and-sign',
    label: 'X and Z',
    title: 'The flip that is not a flip, and the gate you cannot see',
    lede: 'Two gates, each taught on the input where it does the surprising thing rather than the obvious one.',
    parts: [
      { id: 'part-x', label: 'X' },
      { id: 'part-z', label: 'Z' },
    ],
  },
  {
    slug: 'hadamard-and-order',
    label: 'H and order',
    title: 'Making superposition, and the order it is made in',
    lede: 'The gate every circuit opens with, then proof that the same gates in a different order are a different circuit.',
    parts: [
      { id: 'part-h', label: 'Hadamard' },
      { id: 'part-order', label: 'Order' },
    ],
  },
  {
    slug: 'rotations',
    label: 'Rotations',
    title: 'Every gate, on one sphere',
    lede: 'The picture that ties four unrelated matrices together, earned only now that the algebra is in hand.',
    parts: [
      { id: 'part-rotation', label: 'Axis and angle' },
      { id: 'part-dials', label: 'S and T' },
    ],
  },
  {
    slug: 'the-rule',
    label: 'The rule',
    title: 'Why every gate is reversible',
    lede: 'What breaks when a gate is not unitary, the full gate table, then the lab and the knowledge check.',
    parts: [
      { id: 'part-unitary', label: 'Unitary' },
      { id: 'part-traps', label: 'Gate table' },
    ],
  },
]

/** Pages of the beginner chapter "Superposition". */
const SUPERPOSITION_PAGES = [
  {
    slug: 'what-it-is',
    label: 'One state',
    title: 'What a superposition actually is',
    lede: 'One arrow rather than two values, and a split that does not have to be even.',
    parts: [
      { id: 'part-what', label: 'One state' },
      { id: 'part-uneven', label: 'Uneven splits' },
    ],
  },
  {
    slug: 'not-a-coin',
    label: 'Not a coin',
    title: 'The hidden coin, and how to rule it out',
    lede: 'The objection taken seriously, then the experiment that settles it in two counters.',
    parts: [
      { id: 'part-coin', label: 'The objection' },
      { id: 'part-test', label: 'The test' },
    ],
  },
  {
    slug: 'interference',
    label: 'Interference',
    title: 'The mechanism that makes it pay',
    lede: 'Four routes, two sums, and the one formula worth memorising from this chapter.',
    parts: [
      { id: 'part-paths', label: 'Routes' },
      { id: 'part-curve', label: 'The curve' },
    ],
  },
  {
    slug: 'many-qubits',
    label: 'Many qubits',
    title: 'Two to the n amplitudes, and one answer',
    lede: 'The scale is real and the readout is one outcome. Everything hard about algorithms lives in that gap.',
    parts: [
      { id: 'part-register', label: 'Scale' },
      { id: 'part-parallel', label: 'Parallelism' },
    ],
  },
  {
    slug: 'the-question',
    label: 'The question',
    title: 'Superposition of what?',
    lede: 'Superposition is relative to the question you ask. Then the summary table, the lab and the knowledge check.',
    parts: [
      { id: 'part-basis', label: 'Basis' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the beginner chapter "Measurement". */
const MEASUREMENT_PAGES = [
  {
    slug: 'choosing-the-question',
    label: 'The question',
    title: 'A measurement is a question you choose',
    lede: 'The Born rule in the form that works for any basis, and what the qubit is left holding afterwards.',
    parts: [
      { id: 'part-question', label: 'The rule' },
      { id: 'part-collapse', label: 'What is left' },
    ],
  },
  {
    slug: 'on-hardware',
    label: 'On hardware',
    title: 'One readout, and every other question turned onto it',
    lede: 'Why an H keeps appearing before a measurement, and why any axis of the sphere is a legal question.',
    parts: [
      { id: 'part-rotate', label: 'Rotating' },
      { id: 'part-axis', label: 'Any axis' },
    ],
  },
  {
    slug: 'repeating',
    label: 'Repeating',
    title: 'Measuring again, and measuring many times',
    lede: 'How far repeatability goes before it breaks, and why every result is really a histogram.',
    parts: [
      { id: 'part-repeat', label: 'Repeats' },
      { id: 'part-shots', label: 'Shots' },
    ],
  },
  {
    slug: 'learning-a-state',
    label: 'Learning a state',
    title: 'Finding out what a state was',
    lede: 'Three questions rebuild the whole state, and a short proof closes the shortcut of copying it.',
    parts: [
      { id: 'part-tomography', label: 'Tomography' },
      { id: 'part-cloning', label: 'No cloning' },
    ],
  },
  {
    slug: 'one-way',
    label: 'One way',
    title: 'The step that cannot be undone',
    lede: 'Irreversibility watched rather than asserted, then the full grid, the lab and the knowledge check.',
    parts: [
      { id: 'part-oneway', label: 'Irreversible' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the beginner chapter "Entanglement". */
const ENTANGLEMENT_PAGES = [
  {
    slug: 'two-qubits',
    label: 'Two qubits',
    title: 'Four amplitudes, and whether they come apart',
    lede: 'The state space the chapter needs, and a one line test for the thing it is about.',
    parts: [
      { id: 'part-two', label: 'Four amplitudes' },
      { id: 'part-product', label: 'The test' },
    ],
  },
  {
    slug: 'making-it',
    label: 'Making it',
    title: 'One gate, and the four states it leads to',
    lede: 'Where entanglement comes from, which is linearity rather than magic, and the four Bell states.',
    parts: [
      { id: 'part-cnot', label: 'CNOT' },
      { id: 'part-bell', label: 'Bell states' },
    ],
  },
  {
    slug: 'each-half',
    label: 'Each half',
    title: 'The halves, and what happens when you look at one',
    lede: 'Neither qubit has a state of its own, and measuring one of them settles both.',
    parts: [
      { id: 'part-half', label: 'No state' },
      { id: 'part-partial', label: 'Measuring half' },
    ],
  },
  {
    slug: 'not-a-telephone',
    label: 'Not a telephone',
    title: 'No message, and no prepared list either',
    lede: 'Why nothing is sent, and then the game that rules out the last classical explanation.',
    parts: [
      { id: 'part-signal', label: 'No signal' },
      { id: 'part-game', label: 'The Bell game' },
    ],
  },
  {
    slug: 'what-it-buys',
    label: 'What it buys',
    title: 'Entanglement as fuel',
    lede: 'Two bits carried on one qubit, then the full table, the lab and the knowledge check.',
    parts: [
      { id: 'part-resource', label: 'A resource' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the intermediate chapter "Multi-Qubit Systems". */
const MULTI_QUBIT_PAGES = [
  {
    slug: 'the-register',
    label: 'The register',
    title: 'A register, and the diagram that describes it',
    lede: 'Reading a state as an address, and a circuit as a grid with a width and a depth.',
    parts: [
      { id: 'part-register', label: 'Addresses' },
      { id: 'part-circuit', label: 'Diagrams' },
    ],
  },
  {
    slug: 'gates-on-many',
    label: 'Gates',
    title: 'What a gate costs, and what a control means',
    lede: 'Why gates stay cheap however large the register, and why CZ has no control at all.',
    parts: [
      { id: 'part-wire', label: 'Cost' },
      { id: 'part-control', label: 'Controls' },
    ],
  },
  {
    slug: 'real-machines',
    label: 'Real machines',
    title: 'Connectivity, and the classical wall',
    lede: 'What SWAP is really for, and where simulating the machine stops being possible.',
    parts: [
      { id: 'part-routing', label: 'Routing' },
      { id: 'part-wall', label: 'The wall' },
    ],
  },
  {
    slug: 'three-and-up',
    label: 'Three and up',
    title: 'Entanglement across a register',
    lede: 'One reading per qubit, what it cannot say, and the two three qubit states that prove it matters.',
    parts: [
      { id: 'part-profile', label: 'Profile' },
      { id: 'part-ghzw', label: 'GHZ and W' },
    ],
  },
  {
    slug: 'the-toolkit',
    label: 'The toolkit',
    title: 'Building any gate from a few',
    lede: 'One Toffoli into fifteen gates, then the full table, the lab and the knowledge check.',
    parts: [
      { id: 'part-toffoli', label: 'Universality' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

const CHAPTER_PAGES = {
  qubits_states: QUBITS_STATES_PAGES,
  single_gates: SINGLE_GATES_PAGES,
  superposition: SUPERPOSITION_PAGES,
  measurement: MEASUREMENT_PAGES,
  entanglement: ENTANGLEMENT_PAGES,
  multi_qubit_system: MULTI_QUBIT_PAGES,
}

/** The pages of a lesson's chapter, or null if it is not paginated. */
export function chapterPagesFor(lessonId) {
  return CHAPTER_PAGES[lessonId] ?? null
}

/**
 * Resolve a `:part` URL segment to a page index.
 *
 * An unknown or missing slug resolves to the first page rather than to a 404:
 * every link written before pagination existed points at `/lesson/:id` with no
 * segment at all, and those must keep opening the chapter at the top.
 */
export function chapterPageIndex(lessonId, slug) {
  const pages = chapterPagesFor(lessonId)
  if (!pages) return 0
  const index = pages.findIndex((page) => page.slug === slug)
  return index === -1 ? 0 : index
}

/** The path of one page of a chapter. */
export function chapterPagePath(lessonId, page) {
  return `/lesson/${lessonId}/${page.slug}`
}

/** The ids of the parts on a given page, as a Set for cheap lookup. */
export function partIdsOnPage(page) {
  return new Set((page?.parts ?? []).map((part) => part.id))
}
