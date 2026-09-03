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

/** Pages of the intermediate chapter "Superdense Coding". */
const SUPERDENSE_PAGES = [
  {
    slug: 'the-setup',
    label: 'The setup',
    title: 'What is shared, and what Alice does with it',
    lede: 'Three separate moments, kept apart, and the one local gate that moves the whole pair.',
    parts: [
      { id: 'part-timeline', label: 'Timing' },
      { id: 'part-encode', label: 'Encoding' },
    ],
  },
  {
    slug: 'decoding',
    label: 'Decoding',
    title: 'How Bob actually reads it',
    lede: 'The entangling circuit run backwards, then the whole protocol end to end.',
    parts: [
      { id: 'part-decode', label: 'The decoder' },
      { id: 'part-full', label: 'End to end' },
    ],
  },
  {
    slug: 'what-it-needs',
    label: 'What it needs',
    title: 'Remove the entanglement, and steal the qubit',
    lede: 'Two control experiments: one that leaves a single bit, and one that leaves nothing to an eavesdropper.',
    parts: [
      { id: 'part-control', label: 'No pair' },
      { id: 'part-travelling', label: 'Eavesdropping' },
    ],
  },
  {
    slug: 'the-limit',
    label: 'The limit',
    title: 'The ceiling, and a real pair',
    lede: 'Why two bits is optimal rather than a first step, and what an imperfect pair delivers.',
    parts: [
      { id: 'part-capacity', label: 'Capacity' },
      { id: 'part-quality', label: 'Pair quality' },
    ],
  },
  {
    slug: 'the-other-way',
    label: 'The other way',
    title: 'The same trade, reversed',
    lede: 'Superdense coding against teleportation, then the full table, the lab and the knowledge check.',
    parts: [
      { id: 'part-duality', label: 'Duality' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the intermediate chapter "Quantum Teleportation". */
const TELEPORTATION_PAGES = [
  {
    slug: 'the-problem',
    label: 'The problem',
    title: 'Two closed doors, and the circuit that gets through',
    lede: 'Why measuring and copying are both ruled out, then the protocol and the line nothing quantum crosses.',
    parts: [
      { id: 'part-problem', label: 'Closed doors' },
      { id: 'part-circuit', label: 'The circuit' },
    ],
  },
  {
    slug: 'four-branches',
    label: 'Four branches',
    title: 'A random outcome, and the repair for each',
    lede: 'Alice cannot choose what she measures, so Bob gets one of four wrong states and has to be told which.',
    parts: [
      { id: 'part-branches', label: 'The branches' },
      { id: 'part-correction', label: 'The correction' },
    ],
  },
  {
    slug: 'what-bob-has',
    label: 'What Bob has',
    title: 'Nothing yet, and nothing left behind',
    lede: 'Why no information arrives before the classical bits, and why the original had to be destroyed.',
    parts: [
      { id: 'part-before', label: 'Before the bits' },
      { id: 'part-gone', label: 'The original' },
    ],
  },
  {
    slug: 'beyond-one-state',
    label: 'Beyond one state',
    title: 'Swapping entanglement, and proving it happened',
    lede: 'Teleporting half of a pair links two strangers, and two thirds is the number that separates a claim from a result.',
    parts: [
      { id: 'part-swap', label: 'Swapping' },
      { id: 'part-benchmark', label: 'The benchmark' },
    ],
  },
  {
    slug: 'in-practice',
    label: 'In practice',
    title: 'Where it actually turns up',
    lede: 'Mostly inside computers rather than between cities, then the full table, the lab and the knowledge check.',
    parts: [
      { id: 'part-uses', label: 'Uses' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the intermediate chapter "Deutsch-Jozsa". */
const DEUTSCH_JOZSA_PAGES = [
  {
    slug: 'the-problem',
    label: 'The problem',
    title: 'A function in a box, and what it costs classically',
    lede: 'The setup, the promise that comes with it, and why half the truth table settles nothing.',
    parts: [
      { id: 'part-problem', label: 'The problem' },
      { id: 'part-classical', label: 'Classical cost' },
    ],
  },
  {
    slug: 'the-oracle',
    label: 'The oracle',
    title: 'Getting a function into a circuit',
    lede: 'Why the oracle is an XOR, and the trick that makes it write a sign instead of a bit.',
    parts: [
      { id: 'part-oracle', label: 'The oracle' },
      { id: 'part-kickback', label: 'Kickback' },
    ],
  },
  {
    slug: 'one-query',
    label: 'One query',
    title: 'Every input at once, and the step that makes it pay',
    lede: 'Superposition puts the whole table in the register. Interference is what turns it into an answer.',
    parts: [
      { id: 'part-superposition', label: 'Every input' },
      { id: 'part-interference', label: 'Interference' },
    ],
  },
  {
    slug: 'the-answer',
    label: 'The answer',
    title: 'Reading the register, and the promise it depends on',
    lede: 'What the measured string says beyond the verdict, and what happens when the promise is broken.',
    parts: [
      { id: 'part-verdict', label: 'The verdict' },
      { id: 'part-promise', label: 'The promise' },
    ],
  },
  {
    slug: 'the-speedup',
    label: 'The speedup',
    title: 'How big the win actually is',
    lede: 'Exponential against exact classical algorithms, and much less against ones allowed to be wrong. Then the summary, the lab and the knowledge check.',
    parts: [
      { id: 'part-gap', label: 'The gap' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the intermediate chapter "Quantum Fourier Transform". */
const QFT_PAGES = [
  {
    slug: 'what-comes-out',
    label: 'The output',
    title: 'What the transform does, and why it is called Fourier',
    lede: 'Equal heights and all the answer in the phases, then the matrix that makes the name literal.',
    parts: [
      { id: 'part-output', label: 'The output' },
      { id: 'part-fourier', label: 'The name' },
    ],
  },
  {
    slug: 'one-wire-at-a-time',
    label: 'The wires',
    title: 'The identity that makes a small circuit possible',
    lede: 'The output is a product state with no entanglement, and each wire holds the input to a different precision.',
    parts: [
      { id: 'part-product', label: 'Product form' },
      { id: 'part-fraction', label: 'Binary fractions' },
    ],
  },
  {
    slug: 'building-it',
    label: 'The circuit',
    title: 'Building it, and counting it',
    lede: 'One Hadamard per wire, one rotation per pair, then the swaps and the number everyone quotes.',
    parts: [
      { id: 'part-circuit', label: 'The circuit' },
      { id: 'part-cost', label: 'The cost' },
    ],
  },
  {
    slug: 'what-it-is-for',
    label: 'What it is for',
    title: 'Not a faster FFT, and what it is instead',
    lede: 'The two shut doors either side of the cheap step, then the one use that walks between them.',
    parts: [
      { id: 'part-notfft', label: 'Not an FFT' },
      { id: 'part-periods', label: 'Periods' },
    ],
  },
  {
    slug: 'in-practice',
    label: 'In practice',
    title: 'On real hardware, and the claims to be careful with',
    lede: 'Dropping the rotations too small to apply, then the summary, the lab and the knowledge check.',
    parts: [
      { id: 'part-approx', label: 'Approximate' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the intermediate chapter "Quantum Phase Estimation". */
const PHASE_ESTIMATION_PAGES = [
  {
    slug: 'the-number',
    label: 'The number',
    title: 'The number you are trying to read',
    lede: 'What phi is, on gates you already know, and why pointing a detector straight at it shows nothing.',
    parts: [
      { id: 'part-eigenphase', label: 'The unknown' },
      { id: 'part-invisible', label: 'The obstacle' },
    ],
  },
  {
    slug: 'borrowing-the-phase',
    label: 'Kickback',
    title: 'Borrowing the phase, one wire at a time',
    lede: 'The whole algorithm at one counting qubit, then the reason the powers are powers of two.',
    parts: [
      { id: 'part-kickback', label: 'Kickback' },
      { id: 'part-powers', label: 'The ladder' },
    ],
  },
  {
    slug: 'the-circuit',
    label: 'The circuit',
    title: 'The circuit, and the step that reads it',
    lede: 'Four stages of which only the last moves a probability, and the line from chapter 10 that makes the readout inevitable.',
    parts: [
      { id: 'part-circuit', label: 'The circuit' },
      { id: 'part-decode', label: 'The readout' },
    ],
  },
  {
    slug: 'precision',
    label: 'Precision',
    title: 'How good the answer is',
    lede: 'The grid of values a register can hold, what happens between its lines, and the guarantee that keeps it usable.',
    parts: [
      { id: 'part-grid', label: 'The grid' },
      { id: 'part-leak', label: 'Confidence' },
    ],
  },
  {
    slug: 'the-cost',
    label: 'The cost',
    title: 'What it costs, and what it needs',
    lede: 'The exponential hidden inside the controlled boxes, then the summary, the lab and the knowledge check.',
    parts: [
      { id: 'part-cost', label: 'The bill' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the intermediate chapter "Grover's Search Algorithm". */
const GROVER_PAGES = [
  {
    slug: 'the-problem',
    label: 'The problem',
    title: 'A checker, and a mark nobody can see',
    lede: 'What unstructured search actually is, then the first quantum step, which appears to achieve nothing at all.',
    parts: [
      { id: 'part-problem', label: 'The problem' },
      { id: 'part-oracle', label: 'The mark' },
    ],
  },
  {
    slug: 'two-mirrors',
    label: 'Two mirrors',
    title: 'Turning a sign into a height',
    lede: 'One line of arithmetic, worked by hand, and then the drawing that explains everything the arithmetic cannot.',
    parts: [
      { id: 'part-mirror', label: 'The mean' },
      { id: 'part-rotation', label: 'Rotation' },
    ],
  },
  {
    slug: 'how-many',
    label: 'How many',
    title: 'Counting the iterations, and stopping',
    lede: 'Where root N comes from, and what happens to a run that keeps going after it should have stopped.',
    parts: [
      { id: 'part-count', label: 'The count' },
      { id: 'part-overshoot', label: 'Stopping' },
    ],
  },
  {
    slug: 'the-circuit',
    label: 'The circuit',
    title: 'The gates, and more than one answer',
    lede: 'What the machine really runs, then the case every real use is in: an unknown number of answers.',
    parts: [
      { id: 'part-circuit', label: 'The gates' },
      { id: 'part-solutions', label: 'More than one' },
    ],
  },
  {
    slug: 'what-it-is-worth',
    label: 'What it is worth',
    title: 'How big the win really is',
    lede: 'Quadratic, provably optimal, and often not enough. Then the summary, the lab and the knowledge check.',
    parts: [
      { id: 'part-speedup', label: 'The win' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the intermediate chapter "The Variational Quantum Eigensolver". */
const VQE_PAGES = [
  {
    slug: 'the-number',
    label: 'The number',
    title: 'A ground state energy, and the one thing that is guaranteed',
    lede: 'What the algorithm is actually computing, why the exact method runs out, and the one line proof that any guess is an upper bound.',
    parts: [
      { id: 'part-problem', label: 'The problem' },
      { id: 'part-variational', label: 'The guarantee' },
    ],
  },
  {
    slug: 'the-guess',
    label: 'The guess',
    title: 'A circuit with knobs on it, and the surface it makes',
    lede: 'The ansatz decides which answers are reachable at all. Then the landscape, and the walk down it that the optimiser actually performs.',
    parts: [
      { id: 'part-ansatz', label: 'The ansatz' },
      { id: 'part-landscape', label: 'The landscape' },
    ],
  },
  {
    slug: 'reading-the-energy',
    label: 'The reading',
    title: 'What the device can measure, and how well',
    lede: 'A Hamiltonian is not measurable in one go, and every number in this chapter so far was really a sample mean.',
    parts: [
      { id: 'part-terms', label: 'Pauli terms' },
      { id: 'part-shots', label: 'Shots' },
    ],
  },
  {
    slug: 'the-loop',
    label: 'The loop',
    title: 'Which half is quantum, and how it finds the way down',
    lede: 'The hybrid loop with a line drawn through it, then the exact derivative that two more circuits can buy.',
    parts: [
      { id: 'part-loop', label: 'The loop' },
      { id: 'part-gradient', label: 'Gradients' },
    ],
  },
  {
    slug: 'what-goes-wrong',
    label: 'What goes wrong',
    title: 'Two failures that look like success',
    lede: 'Flat landscapes and landscapes in the wrong place. Then the summary, the lab and the knowledge check.',
    parts: [
      { id: 'part-plateau', label: 'Failures' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the intermediate chapter "Quantum Error Correction". */
const QEC_PAGES = [
  {
    slug: 'what-breaks',
    label: 'What breaks',
    title: 'The damage, and why the obvious repair is illegal',
    lede: 'Every possible error on a qubit, written on four rows. Then the copying plan, and the two lines that rule it out.',
    parts: [
      { id: 'part-damage', label: 'The damage' },
      { id: 'part-nocloning', label: 'No copying' },
    ],
  },
  {
    slug: 'the-three-qubit-code',
    label: 'Three qubits',
    title: 'Spreading a qubit out, and asking it questions',
    lede: 'What the encoder really does, measured one qubit at a time. Then the parity checks that find an error without ever reading the state.',
    parts: [
      { id: 'part-encode', label: 'Encoding' },
      { id: 'part-syndrome', label: 'The syndrome' },
    ],
  },
  {
    slug: 'why-it-works',
    label: 'Why it works',
    title: 'The measurement that makes errors discrete',
    lede: 'The most surprising fact in the subject, and then the half of a qubit this code does not protect at all.',
    parts: [
      { id: 'part-discretise', label: 'Discreteness' },
      { id: 'part-phase', label: 'The blind spot' },
    ],
  },
  {
    slug: 'a-complete-code',
    label: 'A real code',
    title: 'Nine qubits, and the language codes are written in',
    lede: 'Two half codes nested into one whole one. Then the notation that replaces the circuit, and five codes read through it.',
    parts: [
      { id: 'part-shor', label: 'Nine qubits' },
      { id: 'part-stabiliser', label: 'Stabilisers' },
    ],
  },
  {
    slug: 'what-it-costs',
    label: 'What it costs',
    title: 'When encoding helps, and when it does not',
    lede: 'The accounting, including the case where the code is worse than doing nothing. Then the summary, the lab and the knowledge check.',
    parts: [
      { id: 'part-threshold', label: 'The threshold' },
      { id: 'part-traps', label: 'Traps' },
    ],
  },
]

/** Pages of the advanced chapter "Shor's Algorithm". */
const SHOR_PAGES = [
  {
    slug: 'the-problem',
    label: 'The problem',
    title: 'What factoring is worth, and how much of it is classical',
    lede: 'The asymmetry the whole public key world rests on, then the reduction that leaves exactly one hard question behind.',
    parts: [
      { id: 'part-problem', label: 'The problem' },
      { id: 'part-reduction', label: 'The reduction' },
    ],
  },
  {
    slug: 'period-finding',
    label: 'The period',
    title: 'One periodic function, and a register holding all of it',
    lede: 'The single expensive question, and the state the quantum computer is in after it has answered nothing yet.',
    parts: [
      { id: 'part-period', label: 'The hard part' },
      { id: 'part-superposition', label: 'The register' },
    ],
  },
  {
    slug: 'the-transform',
    label: 'The transform',
    title: 'Turning a spacing into a position',
    lede: 'The step that is the entire speedup, and then the circuit it sits in, where it is the cheapest part.',
    parts: [
      { id: 'part-transform', label: 'The payoff' },
      { id: 'part-circuit', label: 'The circuit' },
    ],
  },
  {
    slug: 'reading-the-answer',
    label: 'The answer',
    title: 'From one integer to the factors',
    lede: 'Continued fractions, the exact check that follows them, and an honest count of how often a run works.',
    parts: [
      { id: 'part-reading', label: 'The read out' },
      { id: 'part-luck', label: 'Repeat until success' },
    ],
  },
  {
    slug: 'what-it-costs',
    label: 'What it costs',
    title: 'The machine this needs, and the claims to distrust',
    lede: 'Resource estimates with their assumptions exposed. Then the summary, the lab and the knowledge check.',
    parts: [
      { id: 'part-cost', label: 'The bill' },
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
  superdense_coding: SUPERDENSE_PAGES,
  quantum_teleportation: TELEPORTATION_PAGES,
  deutsch_jozsa: DEUTSCH_JOZSA_PAGES,
  qft: QFT_PAGES,
  phase_estimation: PHASE_ESTIMATION_PAGES,
  grovers_algorithm: GROVER_PAGES,
  vqe: VQE_PAGES,
  quantum_error_correction: QEC_PAGES,
  shors_algorithm: SHOR_PAGES,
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
