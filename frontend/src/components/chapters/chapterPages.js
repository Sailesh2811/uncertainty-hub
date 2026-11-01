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
 *  - The last page is the practice page `chapterPagesFor` appends (no parts):
 *    it carries the exit panel, the lab and the knowledge check, which is
 *    where a lesson is completed, so it must be reachable by paging forward
 *    and must not be duplicated on any earlier page. The lists below are the
 *    reading pages only.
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
    lede: 'Two numbers describe a qubit. They are amplitudes, not probabilities, and because they can be negative they can cancel.',
    parts: [
      { id: 'part-vector', label: 'State vector' },
      { id: 'part-interference', label: 'Interference' },
    ],
  },
  {
    slug: 'probability-and-phase',
    label: 'Born rule',
    title: 'From amplitude to probability',
    lede: 'Squaring turns amplitudes into probabilities. It throws away the phase, which still changes what later gates do.',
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
    lede: 'Two angles place any single-qubit state on a sphere. The picture needs relative phase, so it comes after it.',
    parts: [
      { id: 'part-bloch', label: 'Bloch sphere' },
    ],
  },
  {
    slug: 'measurement',
    label: 'Measurement',
    title: 'Measurement, and what it costs',
    lede: 'What one measurement returns and what it leaves behind, then the chapter on one page.',
    parts: [
      { id: 'part-measure', label: 'Measurement' },
      { id: 'part-traps', label: 'On one page' },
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
    title: 'The swap that looks like a flip, and the gate you cannot see',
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
    lede: 'The picture that ties three unrelated matrices together, shown only now that the algebra is in hand.',
    parts: [
      { id: 'part-rotation', label: 'Axis and angle' },
      { id: 'part-dials', label: 'S and T' },
    ],
  },
  {
    slug: 'the-rule',
    label: 'The rule',
    title: 'Why every gate is reversible',
    lede: 'What breaks when a gate is not unitary, then the full gate table and the chapter on one page.',
    parts: [
      { id: 'part-unitary', label: 'Unitary' },
      { id: 'part-traps', label: 'On one page' },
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
    title: 'Interference, which is what superposition is for',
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
    lede: 'Superposition is relative to the question you ask. Then the chapter on one page.',
    parts: [
      { id: 'part-basis', label: 'Basis' },
      { id: 'part-traps', label: 'On one page' },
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
    lede: 'Irreversibility watched rather than asserted, then the full grid and the chapter on one page.',
    parts: [
      { id: 'part-oneway', label: 'Irreversible' },
      { id: 'part-traps', label: 'On one page' },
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
    lede: 'Where entanglement comes from, which is a gate acting on a sum term by term, and the four Bell states.',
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
    title: 'Entanglement as a resource',
    lede: 'Two bits carried on one qubit, then the full table and the chapter on one page.',
    parts: [
      { id: 'part-resource', label: 'A resource' },
      { id: 'part-traps', label: 'On one page' },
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
    lede: 'One Toffoli into fifteen gates, then the chapter on one page.',
    parts: [
      { id: 'part-toffoli', label: 'Universality' },
      { id: 'part-traps', label: 'Recap' },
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
    lede: 'Superdense coding against teleportation, then the chapter on one page.',
    parts: [
      { id: 'part-duality', label: 'Duality' },
      { id: 'part-traps', label: 'Recap' },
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
    lede: 'Mostly inside computers rather than between cities, then the chapter on one page.',
    parts: [
      { id: 'part-uses', label: 'Uses' },
      { id: 'part-traps', label: 'Recap' },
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
    lede: 'Exponential against exact classical algorithms, and much less against ones allowed to be wrong. Then the chapter on one page.',
    parts: [
      { id: 'part-gap', label: 'The gap' },
      { id: 'part-traps', label: 'On one page' },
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
    title: 'On real hardware, and the chapter on one page',
    lede: 'Dropping the rotations too small to apply. Then a recap of every claim and what it rests on.',
    parts: [
      { id: 'part-approx', label: 'Approximate' },
      { id: 'part-traps', label: 'Recap' },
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
    lede: 'Four stages of which only the last moves a probability, and the line from the QFT lesson that makes the readout inevitable.',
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
    lede: 'The exponential hidden inside the controlled boxes. Then a recap of every claim and what it rests on.',
    parts: [
      { id: 'part-cost', label: 'The bill' },
      { id: 'part-traps', label: 'Recap' },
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
    lede: 'Quadratic, provably optimal, and often not enough. Then the chapter on one page.',
    parts: [
      { id: 'part-speedup', label: 'The win' },
      { id: 'part-traps', label: 'On one page' },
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
    lede: 'Flat landscapes and landscapes in the wrong place. Then the chapter on one page.',
    parts: [
      { id: 'part-plateau', label: 'Failures' },
      { id: 'part-traps', label: 'Recap' },
    ],
  },
]

/** Pages of the intermediate chapter "Quantum Noise Models". */
const NOISE_MODEL_PAGES = [
  {
    slug: 'what-a-channel-is',
    label: 'The channel',
    title: 'A noise channel is a rule that moves the Bloch vector',
    lede: 'The four rules the chapter is built on, then the one idea behind all of them: not knowing which state was prepared is an average of Bloch vectors.',
    parts: [
      { id: 'part-channel', label: 'A channel' },
      { id: 'part-mixture', label: 'Mixtures' },
    ],
  },
  {
    slug: 'pauli-channels',
    label: 'Pauli channels',
    title: 'A bit flip and a phase flip damage different axes',
    lede: 'Each Pauli channel is an X or a Z applied some of the time. Averaging the two cases gives its rule, and the rule says which states it cannot touch.',
    parts: [
      { id: 'part-pauli', label: 'Bit flip' },
      { id: 'part-phaseflip', label: 'Phase flip' },
    ],
  },
  {
    slug: 'where-errors-hide',
    label: 'Where errors hide',
    title: 'The basis a measurement uses decides what it can see',
    lede: 'A phase flip on |+⟩ is invisible in Z and visible in X. Its mirror image is the bit flip on |0⟩, and a Hadamard before the readout is how hardware sees a phase flip.',
    parts: [
      { id: 'part-hidden', label: 'Blind bases' },
      { id: 'part-mirror', label: 'Seeing the error' },
    ],
  },
  {
    slug: 'shrink-or-slide',
    label: 'Shrink or slide',
    title: 'Depolarizing shrinks every state; damping slides toward |0⟩',
    lede: 'The two channels with no favourite measurement basis, and how a T1 time on a hardware sheet becomes a damping probability.',
    parts: [
      { id: 'part-shrink', label: 'Depolarizing' },
      { id: 'part-damping', label: 'Damping' },
    ],
  },
  {
    slug: 'what-it-does-not-cover',
    label: 'The vocabulary',
    title: 'What a noise model covers, and what it does not',
    lede: 'Correlated errors, leakage and drift, with the arithmetic that shows why correlated errors matter to a code. Then the chapter on one page.',
    parts: [
      { id: 'part-scope', label: 'The scope' },
      { id: 'part-claims', label: 'Recap' },
    ],
  },
]

/** Pages of the intermediate chapter "Quantum Error Correction". */
const QEC_PAGES = [
  {
    slug: 'what-breaks',
    label: 'What breaks',
    title: 'The damage, and why the obvious repair is illegal',
    lede: 'Every possible error on a qubit, written on four rows. Then the copying plan, and why the no-cloning theorem rules it out.',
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
    lede: 'The most surprising fact in the subject, and then the kind of error this code cannot see at all.',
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
    lede: 'The accounting, including the case where the code is worse than doing nothing. Then the chapter on one page.',
    parts: [
      { id: 'part-threshold', label: 'The threshold' },
      { id: 'part-traps', label: 'Recap' },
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
    title: 'The machine this needs, and the chapter on one page',
    lede: 'Resource estimates with their assumptions exposed. Then a recap of every claim and what it rests on.',
    parts: [
      { id: 'part-cost', label: 'The bill' },
      { id: 'part-traps', label: 'Recap' },
    ],
  },
]

/** Pages of the advanced chapter "Hamiltonian Simulation". */
const HAMILTONIAN_SIMULATION_PAGES = [
  {
    slug: 'the-problem',
    label: 'The problem',
    title: 'A state that changes, not a number that sits still',
    lede: 'Why tracking a system through time is a harder wall than a single ground state search, then the exact operator physics hands over before any approximation appears.',
    parts: [
      { id: 'part-problem', label: 'The problem' },
      { id: 'part-evolution', label: 'The target' },
    ],
  },
  {
    slug: 'building-blocks',
    label: 'Building blocks',
    title: 'Splitting H into pieces a circuit can exponentiate',
    lede: 'The same Pauli decomposition the VQE chapter uses, put to a different job, then the exact circuit for exponentiating one term.',
    parts: [
      { id: 'part-decompose', label: 'The split' },
      { id: 'part-single-term', label: 'One term' },
    ],
  },
  {
    slug: 'the-approximation',
    label: 'The approximation',
    title: 'Why the pieces cannot just be multiplied',
    lede: 'Two non-commuting terms giving the wrong answer when chained naively, then the formula that closes the gap by taking more, smaller steps.',
    parts: [
      { id: 'part-noncommute', label: 'Non-commuting' },
      { id: 'part-trotter', label: 'Trotterization' },
    ],
  },
  {
    slug: 'precision-and-cost',
    label: 'Precision',
    title: 'What accuracy costs, measured rather than assumed',
    lede: 'The error scaling computed directly against the exact answer, then a second, better formula priced honestly against the gates it actually costs.',
    parts: [
      { id: 'part-error', label: 'The scaling' },
      { id: 'part-higherorder', label: 'Higher order' },
    ],
  },
  {
    slug: 'in-practice',
    label: 'In practice',
    title: 'Where this runs today, and where it does not yet',
    lede: 'How this differs from VQE despite sharing a Hamiltonian, and the circuit depth that limits it. Then the chapter on one page.',
    parts: [
      { id: 'part-applications', label: 'In practice' },
      { id: 'part-traps', label: 'Recap' },
    ],
  },
]

/** Pages of the advanced chapter "QAOA". */
const QAOA_PAGES = [
  {
    slug: 'the-problem',
    label: 'The problem',
    title: 'A graph, and the two-coloring that scores best',
    lede: 'What Max-Cut actually asks, why checking every answer is the only sure way, and the operator that turns a coloring into a phase.',
    parts: [
      { id: 'part-problem', label: 'The problem' },
      { id: 'part-cost', label: 'The cost layer' },
    ],
  },
  {
    slug: 'the-two-layers',
    label: 'Two layers',
    title: 'A phase that does nothing, and the layer that cashes it in',
    lede: 'The cost layer alone changes nothing a measurement can see. Watching that, then adding the mixer, is the whole mechanism in two steps.',
    parts: [
      { id: 'part-phase', label: 'Phase alone' },
      { id: 'part-mixer', label: 'The mixer' },
    ],
  },
  {
    slug: 'the-search',
    label: 'The search',
    title: 'The surface a classical optimiser climbs, and what depth buys',
    lede: 'Two angles make a landscape that can be drawn directly, then the reason a bigger graph needs more layers to see all of itself.',
    parts: [
      { id: 'part-landscape', label: 'The landscape' },
      { id: 'part-depth', label: 'Depth' },
    ],
  },
  {
    slug: 'in-the-wild',
    label: 'In the wild',
    title: 'What a run actually returns, and why tuning it is not free',
    lede: 'Samples, not a number, and a best-of-many strategy that beats a middling average. Then the classical search that has to find good angles in the first place.',
    parts: [
      { id: 'part-sampling', label: 'Sampling' },
      { id: 'part-tuning', label: 'Tuning' },
    ],
  },
  {
    slug: 'the-catalogue',
    label: 'Recap',
    title: 'The chapter on one page',
    lede: 'Every claim the chapter made about QAOA, next to the figure or construction it rests on.',
    parts: [
      { id: 'part-traps', label: 'Recap' },
    ],
  },
]

/** Pages of the advanced chapter "Quantum Walks". */
const QUANTUM_WALKS_PAGES = [
  {
    slug: 'the-walk',
    label: 'The walk',
    title: 'A fair coin, then a coin that cannot be thrown away',
    lede: 'The classical random walk as a yardstick, then the reason a quantum version needs a coin register alongside position rather than skipping straight to a superposition of positions.',
    parts: [
      { id: 'part-problem', label: 'The baseline' },
      { id: 'part-coin', label: 'The construction' },
    ],
  },
  {
    slug: 'by-hand',
    label: 'By hand',
    title: 'Three steps, tracked exactly, then the shape they grow into',
    lede: 'Where interference first changes the answer, worked by hand, and the asymmetric distribution the same mechanism builds when run for many more steps.',
    parts: [
      { id: 'part-onestep', label: 'By hand' },
      { id: 'part-interference', label: 'The shape' },
    ],
  },
  {
    slug: 'the-gap',
    label: 'The gap',
    title: 'Linear against square root, then a walk with no coin at all',
    lede: 'The quadratic spread advantage, read directly off computed standard deviations, then a second construction that drops the coin entirely and runs in continuous time.',
    parts: [
      { id: 'part-spread', label: 'The gap' },
      { id: 'part-continuous', label: 'Continuous time' },
    ],
  },
  {
    slug: 'search',
    label: 'Search',
    title: 'Pointing a walk at one marked node, and measuring how fast',
    lede: 'A continuous-time construction built to find a single vertex, then the same construction measured across graph sizes against the classical case, then the chapter on one page.',
    parts: [
      { id: 'part-search', label: 'The construction' },
      { id: 'part-applications', label: 'Measured' },
      { id: 'part-traps', label: 'On one page' },
    ],
  },
]

/** Pages of the advanced chapter "Surface Codes". */
const SURFACE_CODE_PAGES = [
  {
    slug: 'the-lattice',
    label: 'The lattice',
    title: 'A code with no check that reaches across the whole register',
    lede: 'Why Shor\'s complete code cannot be wired at scale, and the plaquette that replaces its one long-range check with many short ones.',
    parts: [
      { id: 'part-precedent', label: 'The obstacle' },
      { id: 'part-plaquette', label: 'The plaquette' },
    ],
  },
  {
    slug: 'both-types',
    label: 'Both types',
    title: 'Two families of checks, and the error that lands between them',
    lede: 'Why X-type and Z-type checks on this lattice never interfere, then what a planted error actually does to the eight of them.',
    parts: [
      { id: 'part-bothtypes', label: 'Two families' },
      { id: 'part-syndrome', label: 'The syndrome' },
    ],
  },
  {
    slug: 'distance',
    label: 'Distance',
    title: 'The shortest string across the lattice, and what a longer one buys',
    lede: 'Logical operators as chains rather than single-qubit gates, and the exact arithmetic behind growing the patch.',
    parts: [
      { id: 'part-logical', label: 'Logical operators' },
      { id: 'part-distance', label: 'Distance' },
    ],
  },
  {
    slug: 'the-threshold',
    label: 'The threshold',
    title: 'When a bigger patch helps, and when it actively hurts',
    lede: 'The one number that decides whether growing the code is a good idea, then the chapter on one page.',
    parts: [
      { id: 'part-threshold', label: 'Threshold' },
      { id: 'part-traps', label: 'Recap' },
    ],
  },
]

/** Pages of the research chapter "Variational Quantum Algorithms". */
const VARIATIONAL_QUANTUM_ALGORITHMS_PAGES = [
  {
    slug: 'one-loop',
    label: 'One loop',
    title: 'One loop, wearing three different costs',
    lede: 'VQE, QAOA and a variational classifier placed into the same table: prepare, measure, optimize, repeat.',
    parts: [
      { id: 'part-loop', label: 'The shape' },
    ],
  },
  {
    slug: 'the-ansatz',
    label: 'The ansatz',
    title: 'What an ansatz can reach, measured rather than assumed',
    lede: 'Two ansatz families on a bare two-qubit register, why one entangling gate alone changes nothing, and the random-state reference both are measured against.',
    parts: [
      { id: 'part-ansatz', label: 'The ansatz' },
    ],
  },
  {
    slug: 'plateaus',
    label: 'Plateaus',
    title: 'A local advantage with a shelf life',
    lede: 'The barren-plateau advantage of a local observable, measured against depth instead of width.',
    parts: [
      { id: 'part-plateau', label: 'Plateaus' },
    ],
  },
  {
    slug: 'the-optimizer',
    label: 'The optimizer',
    title: 'A classical half that is not free',
    lede: 'Two families of classical optimizer spending the same circuit budget differently, with and without shot noise.',
    parts: [
      { id: 'part-optimizer', label: 'The optimizer' },
    ],
  },
  {
    slug: 'the-verdict',
    label: 'Recap',
    title: 'The chapter on one page',
    lede: 'Every claim the chapter made about the family, and what each one rests on.',
    parts: [
      { id: 'part-verdict', label: 'Recap' },
    ],
  },
]

/** Pages of the research chapter "Quantum Machine Learning". */
const QUANTUM_MACHINE_LEARNING_PAGES = [
  {
    slug: 'encoding-and-kernels',
    label: 'Encoding',
    title: 'What encoding buys',
    lede: 'The one new piece in front of the variational loop, and how many times an input is re-uploaded sets the richest function of it a circuit can represent.',
    parts: [
      { id: 'part-encode', label: 'Re-uploading' },
    ],
  },
  {
    slug: 'kernels',
    label: 'Kernels',
    title: 'What a kernel actually is',
    lede: 'An inner product between encoded states, built as an actual Gram matrix, quantum and classical, on ordinary data.',
    parts: [
      { id: 'part-kernel', label: 'Kernels' },
    ],
  },
  {
    slug: 'trainability-and-generalization',
    label: 'Trainability',
    title: 'What the same expressivity costs',
    lede: 'The gradient-variance cost of a richer encoding, measured at a fixed width on the same axis as the spectrum.',
    parts: [
      { id: 'part-plateau', label: 'Trainability' },
    ],
  },
  {
    slug: 'alignment',
    label: 'Alignment',
    title: 'What a kernel is worth before it is trained',
    lede: 'A cheap check of whether a kernel is even pointed at the right structure, and what that check cannot promise.',
    parts: [
      { id: 'part-align', label: 'Alignment' },
    ],
  },
  {
    slug: 'the-verdict',
    label: 'Recap',
    title: 'The chapter on one page',
    lede: 'Every claim the chapter made about quantum machine learning, and what each one rests on.',
    parts: [
      { id: 'part-verdict', label: 'Recap' },
    ],
  },
]

/** Pages of the research chapter "Topological Quantum Computing". */
const TOPOLOGICAL_QUANTUM_COMPUTING_PAGES = [
  {
    slug: 'protection-and-storage',
    label: 'The proposal',
    title: 'Protection bought from the material',
    lede: 'What a protected qubit needs, then an exactly diagonalized wire where the protection is a measured slope.',
    parts: [
      { id: 'part-chain', label: 'The wire' },
      { id: 'part-splitting', label: 'The splitting' },
    ],
  },
  {
    slug: 'fusion-space',
    label: 'Fusion space',
    title: 'A qubit with no place to point at',
    lede: 'Anyons and their fusion rules, then the fusion space the qubit actually lives in.',
    parts: [
      { id: 'part-anyons', label: 'Anyons' },
      { id: 'part-fusion', label: 'Fusion space' },
    ],
  },
  {
    slug: 'braiding',
    label: 'Braiding',
    title: 'A gate with nothing to calibrate, and exactly 24 of them',
    lede: 'Why a braid has no parameter to get wrong, then the count of every gate Ising braiding can reach.',
    parts: [
      { id: 'part-braid', label: 'Braids as gates' },
      { id: 'part-count', label: 'Counting gates' },
    ],
  },
  {
    slug: 'reach-and-floor',
    label: 'Reach and floor',
    title: 'How far braiding misses, and the error length does not touch',
    lede: 'Ising against Fibonacci on the same targets, then the thermal floor under the exponential protection.',
    parts: [
      { id: 'part-reach', label: 'What braiding reaches' },
      { id: 'part-protect', label: 'The floor' },
    ],
  },
  {
    slug: 'the-verdict',
    label: 'The verdict',
    title: 'What the protection is worth on a real device',
    lede: 'The best size for a protected wire, the state of the experiments, then the chapter on one page.',
    parts: [
      { id: 'part-device', label: 'Real devices' },
      { id: 'part-verdict', label: 'Recap' },
    ],
  },
]

/** Pages of the research chapter "Quantum Chemistry". */
const QUANTUM_CHEMISTRY_PAGES = [
  {
    slug: 'the-calculation',
    label: 'The problem',
    title: 'A real calculation, and the one percent of it that matters',
    lede: 'A complete electronic structure calculation on H2, run in the page, and the part of the energy every method is trying to recover.',
    parts: [
      { id: 'part-problem', label: 'The problem' },
    ],
  },
  {
    slug: 'fermions-on-qubits',
    label: 'Fermions on qubits',
    title: 'Electrons are antisymmetric and qubits are not',
    lede: 'What it costs to make a qubit register behave like a set of electrons, two ways.',
    parts: [
      { id: 'part-mapping', label: 'Fermions on qubits' },
    ],
  },
  {
    slug: 'what-it-costs',
    label: 'What it costs',
    title: 'Three cost columns, and the one that actually blocks progress',
    lede: 'Qubits, terms and determinants for five molecules, side by side.',
    parts: [
      { id: 'part-scaling', label: 'Scaling' },
    ],
  },
  {
    slug: 'the-shot-budget',
    label: 'The shot budget',
    title: 'The shot count is the obstacle',
    lede: 'The measurement budget for the smallest molecule there is, at the accuracy chemistry needs.',
    parts: [
      { id: 'part-measure', label: 'The shot budget' },
    ],
  },
  {
    slug: 'the-verdict',
    label: 'Recap',
    title: 'The chapter on one page',
    lede: 'Every claim the chapter made about quantum chemistry, and what each one rests on.',
    parts: [
      { id: 'part-verdict', label: 'Recap' },
    ],
  },
]

/** Pages of the research chapter "Fault Tolerant Quantum Computing". */
const FAULT_TOLERANT_PAGES = [
  {
    slug: 'what-fault-tolerance-is',
    label: 'The distinction',
    title: 'What fault tolerance actually means',
    lede: 'A code that corrects any single error, broken by a single fault in its own correction circuit, and the rule that repairs it.',
    parts: [
      { id: 'part-spread', label: 'One fault, many errors' },
      { id: 'part-gadget', label: 'The rule' },
    ],
  },
  {
    slug: 'the-threshold',
    label: 'The threshold',
    title: 'Why the repair is worth making',
    lede: 'The threshold theorem as a recursion, and the single number that made the surface code the default.',
    parts: [
      { id: 'part-threshold', label: 'The threshold theorem' },
      { id: 'part-surface', label: 'Which threshold' },
    ],
  },
  {
    slug: 'the-missing-gate',
    label: 'The missing gate',
    title: 'Transversal gates are free, and no code has enough of them',
    lede: 'Why a gate applied bitwise cannot spread a fault, and the theorem that says some gate is always left out.',
    parts: [
      { id: 'part-transversal', label: 'Transversal gates' },
      { id: 'part-gates', label: 'Eastin-Knill' },
    ],
  },
  {
    slug: 'magic-states',
    label: 'Magic states',
    title: 'Where the missing gate is bought',
    lede: 'A state that performs T when consumed, and the protocol that cleans it.',
    parts: [
      { id: 'part-magic', label: 'Magic states' },
      { id: 'part-distill', label: 'Distillation' },
    ],
  },
  {
    slug: 'the-bill',
    label: 'The bill',
    title: 'What a fault tolerant computation costs, in both of its budgets',
    lede: 'Five real computations priced from published logical counts, then the chapter on one page.',
    parts: [
      { id: 'part-bill', label: 'Resource estimates' },
      { id: 'part-verdict', label: 'Recap' },
    ],
  },
]

/** Pages of the research chapter "Quantum Networking". */
const QUANTUM_NETWORKING_PAGES = [
  {
    slug: 'the-loss-problem',
    label: 'The loss',
    title: 'Why distance is the whole problem',
    lede: 'One photon every three hundred years over a thousand kilometres, and the theorem that forbids the obvious repair.',
    parts: [
      { id: 'part-loss', label: 'Fibre loss' },
      { id: 'part-amplifier', label: 'No amplifier' },
    ],
  },
  {
    slug: 'repeaters',
    label: 'Repeaters',
    title: 'Cutting the link, and the memory it needs',
    lede: 'Segments and swaps turn the exponential into a polynomial, and a quantum memory has to wait for the slowest segment.',
    parts: [
      { id: 'part-repeater', label: 'Segments' },
      { id: 'part-memory', label: 'Memory' },
    ],
  },
  {
    slug: 'quality',
    label: 'Quality',
    title: 'What the pairs are worth',
    lede: 'Swapping costs fidelity, and purification charges pairs to restore it, but only above one half.',
    parts: [
      { id: 'part-fidelity', label: 'Fidelity' },
      { id: 'part-purify', label: 'Purification' },
    ],
  },
  {
    slug: 'keys',
    label: 'Keys',
    title: 'The one application that already works, and its ceiling',
    lede: 'Key distribution, where its rate collapses, and the bound that belongs to the channel rather than the equipment.',
    parts: [
      { id: 'part-qkd', label: 'Key distribution' },
      { id: 'part-bound', label: 'The bound' },
    ],
  },
  {
    slug: 'what-exists',
    label: 'What exists',
    title: 'Six stages of a quantum internet, and which are built',
    lede: 'The stage table that makes the announcements interpretable, then the chapter on one page.',
    parts: [
      { id: 'part-stages', label: 'The stages' },
      { id: 'part-verdict', label: 'Recap' },
    ],
  },
]

const QUBIT_MODALITIES_PAGES = [
  { slug: 'two-levels', label: 'Two levels', title: 'A qubit is two levels you can reach without touching a third',
    lede: 'The one test every candidate technology has to pass, the simplest oscillator failing it, and the fix.',
    parts: [
      { id: 'part-two-levels', label: 'The requirement' },
      { id: 'part-anharmonicity', label: 'Anharmonicity' },
    ] },
  { slug: 'transmon', label: 'Transmon', title: 'The transmon is a bargain written in two energies',
    lede: 'Two numbers, one ratio, and a qubit you can design by hand.',
    parts: [
      { id: 'part-transmon', label: 'Two energies' },
      { id: 'part-ratio', label: 'The ratio' },
    ] },
  { slug: 'ions-and-atoms', label: 'Ions & atoms', title: 'Ions and atoms: the same qubit, held two ways',
    lede: 'Identical by nature, slow by nature, and held either by electricity or by light.',
    parts: [
      { id: 'part-atoms', label: 'Ions' },
      { id: 'part-neutral-atoms', label: 'Neutral atoms' },
    ] },
  { slug: 'photons-and-spins', label: 'Photons, spins, diamond', title: 'Photons, spins, diamond, and a qubit that does not exist yet',
    lede: 'Four platforms defined by what they lack or what they promise.',
    parts: [
      { id: 'part-light-and-silicon', label: 'Light and silicon' },
      { id: 'part-diamond-topological', label: 'Diamond, topological' },
    ] },
  { slug: 'scorecard', label: 'Scorecard', title: 'Reading a scorecard with no first place',
    lede: 'Five criteria, seven platforms, a shape rather than a ranking, and the chapter on one page.',
    parts: [
      { id: 'part-scorecard', label: 'The scorecard' },
      { id: 'part-recap', label: 'On one page' },
    ] },
]

const SUPERCONDUCTING_CHIP_PAGES = [
  { slug: 'the-junction', label: 'The junction', title: 'The qubit is made by evaporating aluminium twice',
    lede: "Ordinary lithography everywhere except one part, and a multimeter that reads that part's energy.",
    parts: [{ id: 'part-junction', label: 'The junction' }, { id: 'part-junction-size', label: 'Sizing it' }] },
  { slug: 'readout', label: 'Readout', title: 'A resonator two gigahertz away tells you the state',
    lede: "A detuned strip of metal changes pitch with the qubit's state, and leaks the qubit through the same coupling.",
    parts: [{ id: 'part-readout', label: 'Readout' }, { id: 'part-purcell', label: 'Purcell' }] },
  { slug: 'heavy-hex', label: 'Heavy hex', title: 'Heavy hex: fewer neighbours, more working chips',
    lede: 'Frequency collisions, and a lattice that looks like a weakness and is a yield calculation.',
    parts: [{ id: 'part-lattice', label: 'Collisions' }, { id: 'part-heavy-hex', label: 'Heavy hex' }] },
  { slug: 'lifetime', label: 'Lifetime', title: 'Where the lifetime goes',
    lede: 'T1 as a budget of loss channels, and the one hard rule on T2.',
    parts: [{ id: 'part-lifetime', label: 'T1' }, { id: 'part-t2', label: 'T2' }] },
  { slug: 'real-chip', label: 'A real chip', title: 'What a superconducting chip is good at',
    lede: 'The platform shape, the record devices, and the chapter on one page.',
    parts: [{ id: 'part-real-chip', label: 'Uses' }, { id: 'part-recap', label: 'On one page' }] },
]

const TRAPPED_IONS_PAGES = [
  { slug: 'the-trap', label: 'The trap', title: 'You cannot hold a charge still, so you shake the field',
    lede: 'A theorem forbids the static bowl; the Paul trap gets around it by flipping a saddle.',
    parts: [
      { id: 'part-trap', label: 'The saddle' },
      { id: 'part-stability', label: 'The q number' },
    ] },
  { slug: 'readout', label: 'Readout', title: 'The qubit is two levels of one atom, and you read it by making it glow',
    lede: 'Clock states for the qubit, photon counting for the readout.',
    parts: [
      { id: 'part-qubit', label: 'Clock states' },
      { id: 'part-readout', label: 'Readout' },
    ] },
  { slug: 'gates', label: 'Gates', title: 'Two ions that never touch, coupled by the chain they share',
    lede: 'Shared motion, the best two qubit gate in the field, and the mode crowding that caps the chain.',
    parts: [
      { id: 'part-chain', label: 'The chain' },
      { id: 'part-gates', label: 'Gates' },
    ] },
  { slug: 'neutral-atoms', label: 'Neutral atoms', title: 'Neutral atoms: the same qubit, held by a laser and coupled by making it enormous',
    lede: 'Optical tweezers, a thousand at a time, and the Rydberg blockade as a switch.',
    parts: [
      { id: 'part-tweezers', label: 'Tweezers' },
      { id: 'part-atoms', label: 'Blockade' },
    ] },
  { slug: 'uses', label: 'Uses', title: 'What atomic machines are good at, and the shot budget',
    lede: 'The platform shape, one shot added up, and the chapter on one page.',
    parts: [
      { id: 'part-uses', label: 'Uses' },
      { id: 'part-recap', label: 'On one page' },
    ] },
]

const DIAMOND_PAGES = [
  { slug: 'the-defect', label: 'The defect', title: 'The defect: a nitrogen next to a missing carbon',
    lede: 'A flaw in the stiffest crystal there is, its three spin levels, and why it is placed by chance.',
    parts: [{ id: 'part-defect', label: 'The defect' }, { id: 'part-making', label: 'Making one' }] },
  { slug: 'odmr', label: 'ODMR', title: 'Reading the spin with a green light, and reading a field with the same curve',
    lede: 'Green in, red out, and two dips that are the readout and the magnetometer at once.',
    parts: [{ id: 'part-odmr', label: 'Green in, red out' }, { id: 'part-field', label: 'Reading a field' }] },
  { slug: 'coherence', label: 'Coherence', title: 'Where diamond coherence comes from and where it goes',
    lede: 'Three times, three causes, and only one of them cares about temperature.',
    parts: [{ id: 'part-coherence', label: 'The spin bath' }, { id: 'part-t1', label: 'T1 and temperature' }] },
  { slug: 'sensing-and-networks', label: 'Sensing & networks', title: 'Sensing at the nanoscale and networking across a city',
    lede: 'Two jobs where a handful of perfect qubits beats a thousand adequate ones.',
    parts: [{ id: 'part-uses', label: 'Sensing' }, { id: 'part-networks', label: 'Networking' }] },
  { slug: 'silicon-spins', label: 'Silicon spins', title: 'Spins in silicon, and the chapter on one page',
    lede: 'The same physics with the opposite wager, then every claim beside what it rests on.',
    parts: [{ id: 'part-silicon', label: 'Silicon' }, { id: 'part-recap', label: 'On one page' }] },
]

const CRYO_PAGES = [
  { slug: 'why-cold', label: 'Why cold', title: 'Why 15 millikelvin and not 4',
    lede: 'Superconductivity would be happy at one kelvin. The qubit is not, and the reason is one number.',
    parts: [{ id: 'part-cold', label: 'Why cold' }, { id: 'part-frequency', label: 'Frequency' }] },
  { slug: 'the-fridge', label: 'The fridge', title: 'The dilution refrigerator, and the heat every wire brings',
    lede: 'Five plates with five budgets, and the wall the wiring hits.',
    parts: [{ id: 'part-fridge', label: 'The fridge' }, { id: 'part-wiring', label: 'Wiring wall' }] },
  { slug: 'pulse-to-gate', label: 'Pulse to gate', title: 'How a gate reaches the chip, and what it is when it gets there',
    lede: 'A matrix is a pulse: amplitude times duration, through sixty decibels of attenuation.',
    parts: [{ id: 'part-pulse', label: 'The pulse' }, { id: 'part-attenuation', label: 'Attenuation' }] },
  { slug: 'readout-chain', label: 'Readout chain', title: 'Bringing a few photons back up through fifty kelvin of noise',
    lede: 'The first amplifier decides the readout, and integration time pays for a noisy one.',
    parts: [{ id: 'part-readout-chain', label: 'Amplifiers' }, { id: 'part-readout-time', label: 'Integration' }] },
  { slug: 'the-machine', label: 'The machine', title: 'What a quantum computer is, and where it stops',
    lede: 'Read the photograph, then the chapter on one page.',
    parts: [{ id: 'part-machine', label: 'The machine' }, { id: 'part-recap', label: 'On one page' }] },
]

// Quantum Information Theory, Course 8. Appended after the original seven
// courses; the reorder pass after the course expansion may move it.
const BELL_INEQUALITIES_PAGES = [
  {
    slug: 'the-inequality',
    label: 'The inequality',
    title: 'Every prepared list gives |S| ≤ 2',
    lede: 'Correlators, a local model with a hidden direction, and the CHSH inequality proved from the sixteen lists of answers.',
    parts: [
      { id: 'part-correlator', label: 'Correlators' },
      { id: 'part-inequality', label: 'The inequality' },
    ],
  },
  {
    slug: 'quantum-ceiling',
    label: 'Quantum ceiling',
    title: 'The right angles reach 2√2, and nothing quantum goes further',
    lede: 'The four angles that reach 2√2, Tsirelson’s bound from the square of the CHSH operator, and the hypothetical PR box.',
    parts: [
      { id: 'part-angles', label: 'The angles' },
      { id: 'part-tsirelson', label: 'Tsirelson’s bound' },
    ],
  },
  {
    slug: 'noise-and-ghz',
    label: 'Noise and GHZ',
    title: 'How much noise a violation survives, and a test with no statistics',
    lede: 'Visibility and the 0.707 threshold, entangled states that do not violate, and the three-qubit GHZ argument.',
    parts: [
      { id: 'part-noise', label: 'Noise' },
      { id: 'part-ghz', label: 'GHZ' },
    ],
  },
  {
    slug: 'loopholes',
    label: 'Loopholes',
    title: 'What an experiment must rule out',
    lede: 'The locality and detection loopholes, the 2015 tests, and the chapter on one page.',
    parts: [
      { id: 'part-loopholes', label: 'Loopholes' },
      { id: 'part-claims', label: 'The chapter on one page' },
    ],
  },
]

// Quantum Cryptography and Communication (Course 9).
const QUANTUM_KEY_DISTRIBUTION_PAGES = [
  {
    slug: 'the-key-problem',
    label: 'The key problem',
    title: 'A shared random key is the whole problem, and four states can carry it',
    lede: 'The one-time pad and why its key must be shared in secret, then the four BB84 states and what a measurement in the wrong basis returns.',
    parts: [
      { id: 'part-pad', label: 'One-time pad' },
      { id: 'part-states', label: 'Four states' },
    ],
  },
  {
    slug: 'sifting-and-eve',
    label: 'Sifting and Eve',
    title: 'Half the bits survive, and an eavesdropper leaves a quarter of them wrong',
    lede: 'Sifting by comparing bases in public, then the intercept and resend attack and the 25% error rate it leaves on the sifted key.',
    parts: [
      { id: 'part-sift', label: 'Sifting' },
      { id: 'part-intercept', label: 'Intercept and resend' },
    ],
  },
  {
    slug: 'catching-eve',
    label: 'Catching Eve',
    title: 'A sample of the key reveals the attack, and no attack learns without disturbing',
    lede: 'How many sifted bits to reveal to catch an eavesdropper, and why every strategy that gains information raises the error rate.',
    parts: [
      { id: 'part-sample', label: 'Sampling' },
      { id: 'part-tradeoff', label: 'Information against disturbance' },
    ],
  },
  {
    slug: 'noise-and-limits',
    label: 'Noise and limits',
    title: 'Noise looks like Eve, and the error rate sets how much key survives',
    lede: 'Every error is blamed on an eavesdropper, the threshold where no key is left, and the chapter on one page.',
    parts: [
      { id: 'part-threshold', label: 'Noise looks like Eve' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const ENTANGLEMENT_BASED_QKD_PAGES = [
  {
    slug: 'keys-from-pairs',
    label: 'Keys from pairs',
    title: 'A Bell pair gives both ends the same random bit',
    lede: 'The BBM92 protocol, and why measuring half of a pair is the same as Alice preparing a BB84 state.',
    parts: [
      { id: 'part-bbm92', label: 'Pairs instead of single photons' },
      { id: 'part-equivalence', label: 'Same statistics as BB84' },
    ],
  },
  {
    slug: 'untrusted-source',
    label: 'Untrusted source',
    title: 'The source can belong to the eavesdropper, and the pair still tells',
    lede: 'Why the source can sit in the middle of the link under Eve’s control, and monogamy: a maximally entangled pair has nothing left to share.',
    parts: [
      { id: 'part-source', label: 'An untrusted source' },
      { id: 'part-monogamy', label: 'Monogamy' },
    ],
  },
  {
    slug: 'device-independence',
    label: 'Device independence',
    title: 'Security from the CHSH value alone',
    lede: 'E91 uses the CHSH test as the security check, and a key rate that needs only S and the error rate, not a model of the devices.',
    parts: [
      { id: 'part-e91', label: 'E91' },
      { id: 'part-di-rate', label: 'Key from S' },
    ],
  },
  {
    slug: 'in-the-lab',
    label: 'In the lab',
    title: 'What device independence costs, and the chapter on one page',
    lede: 'Detector efficiency, rates and the 2022 experiments, then a recap.',
    parts: [
      { id: 'part-di-loopholes', label: 'What it costs' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const QKD_IN_PRACTICE_PAGES = [
  {
    slug: 'reconciliation',
    label: 'Reconciliation',
    title: 'Finding the errors costs bits Eve can read',
    lede: 'Cascade’s parity checks and binary search, and the leakage f·h(Q) that error correction hands an eavesdropper.',
    parts: [
      { id: 'part-cascade', label: 'Parity checks' },
      { id: 'part-leakage', label: 'Leakage' },
    ],
  },
  {
    slug: 'privacy-amplification',
    label: 'Privacy amplification',
    title: 'Hashing shortens the key until Eve knows nothing',
    lede: 'Random hashing and the leftover hash lemma, then what a finite number of pulses costs.',
    parts: [
      { id: 'part-hashing', label: 'Hashing' },
      { id: 'part-finite', label: 'Finite keys' },
    ],
  },
  {
    slug: 'real-photons',
    label: 'Real photons',
    title: 'Weak laser pulses leak, and decoy pulses catch it',
    lede: 'Poisson photon numbers, the photon-number-splitting attack, and decoy states that bound what single photons carry.',
    parts: [
      { id: 'part-pns', label: 'Photon splitting' },
      { id: 'part-decoy', label: 'Decoy states' },
    ],
  },
  {
    slug: 'the-whole-link',
    label: 'The whole link',
    title: 'Key rate against distance, and the chapter on one page',
    lede: 'The full pipeline as one rate formula, plotted against distance with and without decoys, then a recap.',
    parts: [
      { id: 'part-rate', label: 'Key rate' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const QUANTUM_REPEATERS_PAGES = [
  {
    slug: 'swapping',
    label: 'Swapping',
    title: 'A Bell measurement in the middle joins two pairs into one',
    lede: 'Entanglement swapping from the Bell basis identity, the four corrections, and what it does to noisy pairs.',
    parts: [
      { id: 'part-swap-algebra', label: 'Swapping, gate by gate' },
      { id: 'part-swap-noise', label: 'Noisy pairs' },
    ],
  },
  {
    slug: 'purification',
    label: 'Purification',
    title: 'Two noisy pairs in, one better pair out, sometimes',
    lede: 'The BBPSSW map derived from the CNOT table, its success probability, and DEJMPS on Bell-diagonal pairs.',
    parts: [
      { id: 'part-bbpssw', label: 'BBPSSW' },
      { id: 'part-dejmps', label: 'DEJMPS' },
    ],
  },
  {
    slug: 'nesting',
    label: 'Nesting',
    title: 'Heralded links, waiting time, and a repeater built in levels',
    lede: 'How long a heralded link takes, why a memory has to wait, and nested swapping and purification.',
    parts: [
      { id: 'part-heralding', label: 'Heralded links' },
      { id: 'part-nested', label: 'Nested repeaters' },
    ],
  },
  {
    slug: 'generations',
    label: 'Generations',
    title: 'Three generations of repeater, and the chapter on one page',
    lede: 'From two-way purification to encoded and one-way repeaters, then a recap.',
    parts: [
      { id: 'part-generations', label: 'Generations' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const POST_QUANTUM_CRYPTOGRAPHY_PAGES = [
  {
    slug: 'what-shor-breaks',
    label: 'What Shor breaks',
    title: 'Public-key cryptography rests on two problems, and Shor solves both',
    lede: 'Key exchange and signatures in one page, then what Shor’s algorithm does to RSA and elliptic curves.',
    parts: [
      { id: 'part-public-key', label: 'Public keys' },
      { id: 'part-shor-break', label: 'What Shor breaks' },
    ],
  },
  {
    slug: 'when-to-move',
    label: 'When to move',
    title: 'Data recorded today can be read later, so the deadline is earlier than it looks',
    lede: 'Harvest now and decrypt later, Mosca’s inequality, and why Grover at best halves a symmetric key.',
    parts: [
      { id: 'part-mosca', label: 'Harvest now' },
      { id: 'part-symmetric', label: 'Symmetric keys' },
    ],
  },
  {
    slug: 'lattices',
    label: 'Lattices',
    title: 'Learning with errors, and the schemes built on it',
    lede: 'A toy LWE encryption with the noise that makes it hard, then ML-KEM, ML-DSA and SLH-DSA.',
    parts: [
      { id: 'part-lwe', label: 'Learning with errors' },
      { id: 'part-mlkem', label: 'The new standards' },
    ],
  },
  {
    slug: 'migration',
    label: 'Migration',
    title: 'Hybrid deployment, QKD compared, and the chapter on one page',
    lede: 'Running classical and post-quantum key exchange together, where QKD fits, then a recap.',
    parts: [
      { id: 'part-hybrid', label: 'Hybrid migration' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

// Compiling and Running on Real Hardware (Course 10).
const GATE_DECOMPOSITION_PAGES = [
  {
    slug: 'one-qubit-gates',
    label: 'One-qubit gates',
    title: 'Any one-qubit gate is three rotations, and a machine offers only a few',
    lede: 'Euler angles: any single-qubit unitary as Rz Ry Rz, then the native gate sets of real machines and why a Z rotation can cost nothing.',
    parts: [
      { id: 'part-euler', label: 'Euler angles' },
      { id: 'part-native', label: 'Native gates' },
    ],
  },
  {
    slug: 'two-qubit-gates',
    label: 'Two-qubit gates',
    title: 'Three CNOTs make any two-qubit gate',
    lede: 'CZ, SWAP and controlled gates from CNOTs, then the decomposition that shows three CNOTs always suffice and sometimes are needed.',
    parts: [
      { id: 'part-cnot-count', label: 'Counting CNOTs' },
      { id: 'part-kak', label: 'Three CNOTs suffice' },
    ],
  },
  {
    slug: 'many-qubits',
    label: 'Many qubits',
    title: 'The Toffoli costs six CNOTs, and most unitaries cost exponentially many',
    lede: 'The Toffoli and its T count, then a counting argument that almost every unitary needs an exponential number of gates.',
    parts: [
      { id: 'part-toffoli', label: 'The Toffoli' },
      { id: 'part-counting', label: 'Counting gates' },
    ],
  },
  {
    slug: 'finite-gate-sets',
    label: 'Finite gate sets',
    title: 'A finite gate set approximates every gate, and the chapter on one page',
    lede: 'Clifford plus T, approximating a rotation from a finite set, and the Solovay-Kitaev theorem, then a recap.',
    parts: [
      { id: 'part-solovay', label: 'Clifford plus T' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const TRANSPILATION_AND_ROUTING_PAGES = [
  {
    slug: 'the-coupling-map',
    label: 'The coupling map',
    title: 'A chip is a graph, and a gate between distant qubits costs SWAPs',
    lede: 'The coupling map as a graph of allowed two-qubit gates, and the SWAP built from three CNOTs that moves a qubit along it.',
    parts: [
      { id: 'part-coupling', label: 'Coupling maps' },
      { id: 'part-swap-cost', label: 'The cost of a SWAP' },
    ],
  },
  {
    slug: 'layout-and-routing',
    label: 'Layout and routing',
    title: 'Where each qubit starts, and how the SWAPs are chosen',
    lede: 'Choosing an initial layout, then routing as a search problem: a greedy router and the SABRE heuristic.',
    parts: [
      { id: 'part-layout', label: 'Layout' },
      { id: 'part-routing', label: 'Routing' },
    ],
  },
  {
    slug: 'heavy-hex',
    label: 'Heavy hex',
    title: 'Fewer neighbours mean more SWAPs, and more SWAPs mean more error',
    lede: 'Routing on the heavy hex lattice against a square grid, and how depth and two-qubit count turn into the probability a run succeeds.',
    parts: [
      { id: 'part-heavy-hex', label: 'Routing on heavy hex' },
      { id: 'part-depth', label: 'Depth and error' },
    ],
  },
  {
    slug: 'the-whole-pass',
    label: 'The whole pass',
    title: 'A transpiler is a list of passes, and the chapter on one page',
    lede: 'Unrolling, layout, routing, cancellation and resynthesis in order, then a recap.',
    parts: [
      { id: 'part-passes', label: 'Passes' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const RUNNING_ON_HARDWARE_PAGES = [
  {
    slug: 'shots',
    label: 'Shots',
    title: 'A run returns a histogram, and its error shrinks as one over the square root of the shots',
    lede: 'Shots and the binomial error of a measured probability, then expectation values from counts with their error bars.',
    parts: [
      { id: 'part-shots', label: 'Shot noise' },
      { id: 'part-estimators', label: 'Error bars' },
    ],
  },
  {
    slug: 'readout',
    label: 'Readout',
    title: 'Readout errors are a matrix, and inverting it undoes most of them',
    lede: 'The confusion matrix measured from prepared states, inverting it, and why the result can contain negative probabilities.',
    parts: [
      { id: 'part-readout-errors', label: 'The confusion matrix' },
      { id: 'part-mitigation', label: 'Mitigation' },
    ],
  },
  {
    slug: 'the-device',
    label: 'The device',
    title: 'A calibration names the best qubits and predicts the result',
    lede: 'Reading a device calibration, choosing qubits from it, and predicting a run’s histogram from gate and readout errors.',
    parts: [
      { id: 'part-calibration', label: 'Calibration' },
      { id: 'part-prediction', label: 'Prediction' },
    ],
  },
  {
    slug: 'a-real-run',
    label: 'A real run',
    title: 'What a job goes through, and the chapter on one page',
    lede: 'Queue, transpilation, execution and the comparison of predicted against measured counts, then a recap.',
    parts: [
      { id: 'part-real-run', label: 'A real run' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const PULSE_LEVEL_CONTROL_PAGES = [
  {
    slug: 'a-drive',
    label: 'A drive',
    title: 'A resonant drive rotates the qubit, and detuning tilts the rotation',
    lede: 'The drive in the rotating frame, Rabi oscillation, and the Rabi formula for a detuned drive.',
    parts: [
      { id: 'part-rotating-frame', label: 'The rotating frame' },
      { id: 'part-detuning', label: 'Detuning' },
    ],
  },
  {
    slug: 'shaping',
    label: 'Shaping',
    title: 'The pulse area sets the angle, and calibration finds it',
    lede: 'Gaussian envelopes and pulse area, then the Rabi amplitude sweep and the Ramsey fringe that calibrate a gate.',
    parts: [
      { id: 'part-envelopes', label: 'Envelopes' },
      { id: 'part-calibration', label: 'Calibration' },
    ],
  },
  {
    slug: 'leakage',
    label: 'Leakage',
    title: 'A fast pulse reaches the third level, and DRAG corrects the pulse',
    lede: 'The transmon’s second excited state, leakage against gate time, and the DRAG correction derived.',
    parts: [
      { id: 'part-third-level', label: 'The third level' },
      { id: 'part-drag', label: 'DRAG' },
    ],
  },
  {
    slug: 'two-qubits',
    label: 'Two qubits',
    title: 'Two-qubit gates from pulses, and the chapter on one page',
    lede: 'Cross-resonance and the virtual Z gate, then a recap.',
    parts: [
      { id: 'part-cross-resonance', label: 'Cross-resonance' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const BENCHMARKING_PAGES = [
  {
    slug: 'why-benchmark',
    label: 'Why benchmark',
    title: 'One gate’s error hides under preparation and readout errors',
    lede: 'Why a direct fidelity measurement fails, and how averaging over random gates turns any error into depolarising noise.',
    parts: [
      { id: 'part-spam', label: 'Preparation and readout' },
      { id: 'part-twirl', label: 'Twirling' },
    ],
  },
  {
    slug: 'rb',
    label: 'Randomised benchmarking',
    title: 'A decay in sequence length gives the error per gate',
    lede: 'Randomised benchmarking and its fit A pᵐ + B, then interleaved RB for one named gate.',
    parts: [
      { id: 'part-rb', label: 'The RB decay' },
      { id: 'part-interleaved', label: 'Interleaved RB' },
    ],
  },
  {
    slug: 'xeb',
    label: 'Cross-entropy',
    title: 'Random circuits and their output probabilities score a whole chip',
    lede: 'Cross-entropy benchmarking, and how gate errors combine into a circuit fidelity and a layer fidelity.',
    parts: [
      { id: 'part-xeb', label: 'Cross-entropy' },
      { id: 'part-layer-fidelity', label: 'Layer fidelity' },
    ],
  },
  {
    slug: 'quantum-volume',
    label: 'Quantum volume',
    title: 'One number for a whole machine, and the chapter on one page',
    lede: 'Quantum volume: square circuits, heavy outputs and the two-thirds test, then a recap.',
    parts: [
      { id: 'part-qv', label: 'Quantum volume' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

// Quantum Sensing and Metrology (Course 11).
const RAMSEY_INTERFEROMETRY_PAGES = [
  {
    slug: 'phase-to-probability',
    label: 'Phase to probability',
    title: 'A field turns into a phase, and two pulses turn the phase into a probability',
    lede: 'Precession at a rate set by the field, then the π/2, wait, π/2 sequence and the probability it returns.',
    parts: [
      { id: 'part-phase', label: 'A field is a phase' },
      { id: 'part-interferometer', label: 'The interferometer' },
    ],
  },
  {
    slug: 'fringes',
    label: 'Fringes',
    title: 'The fringe’s steepest point sets how small a field one shot can see',
    lede: 'Fringes against wait time and detuning, the slope that converts probability error into phase error, and precision from N repetitions.',
    parts: [
      { id: 'part-fringes', label: 'Fringes' },
      { id: 'part-sensitivity', label: 'Precision' },
    ],
  },
  {
    slug: 'dephasing',
    label: 'Dephasing',
    title: 'Dephasing shrinks the fringes, and an echo brings them back',
    lede: 'T2* as an average over a spread of frequencies, then the spin echo that refocuses static spread and turns the sensor to oscillating fields.',
    parts: [
      { id: 'part-t2star', label: 'T2*' },
      { id: 'part-echo', label: 'Spin echo' },
    ],
  },
  {
    slug: 'best-time',
    label: 'Best time',
    title: 'Waiting longer gains phase and loses contrast, and the chapter on one page',
    lede: 'The wait time that minimises the field uncertainty for a given T2*, then a recap.',
    parts: [
      { id: 'part-optimal-time', label: 'The best wait' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const QUANTUM_LIMITS_PAGES = [
  {
    slug: 'estimation',
    label: 'Estimation',
    title: 'An estimate has an error, and Fisher information says how small it can be',
    lede: 'Estimating a parameter from outcomes: bias and variance, then the Fisher information of a measurement.',
    parts: [
      { id: 'part-estimators', label: 'Estimators' },
      { id: 'part-fisher', label: 'Fisher information' },
    ],
  },
  {
    slug: 'cramer-rao',
    label: 'Cramér-Rao',
    title: 'No unbiased estimator beats one over the Fisher information',
    lede: 'The Cramér-Rao bound and the maximum likelihood estimator that reaches it, then the quantum Fisher information, the best over all measurements.',
    parts: [
      { id: 'part-crb', label: 'The Cramér-Rao bound' },
      { id: 'part-qfi', label: 'Quantum Fisher information' },
    ],
  },
  {
    slug: 'two-limits',
    label: 'Two limits',
    title: 'Independent probes gain as the square root, entangled ones as the number',
    lede: 'The standard quantum limit for N independent probes and the Heisenberg limit for N entangled ones.',
    parts: [
      { id: 'part-sql', label: 'The standard quantum limit' },
      { id: 'part-heisenberg', label: 'The Heisenberg limit' },
    ],
  },
  {
    slug: 'with-noise',
    label: 'With noise',
    title: 'Noise takes most of the advantage back, and the chapter on one page',
    lede: 'Dephasing turns the Heisenberg scaling into a constant factor over the standard limit, then a recap.',
    parts: [
      { id: 'part-noise-limits', label: 'Noise' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const ENTANGLED_PROBES_PAGES = [
  {
    slug: 'ghz',
    label: 'GHZ probes',
    title: 'A GHZ state gathers N times the phase, and parity reads it',
    lede: 'How a GHZ state accumulates N times the phase of one qubit, and the parity measurement that reads it, with its ambiguity.',
    parts: [
      { id: 'part-ghz-phase', label: 'N times the phase' },
      { id: 'part-ghz-readout', label: 'Reading the parity' },
    ],
  },
  {
    slug: 'fragility',
    label: 'Fragility',
    title: 'Dephasing hits a GHZ state N times as hard',
    lede: 'Why independent dephasing cancels the GHZ gain, and how a ladder of GHZ sizes resolves the phase ambiguity.',
    parts: [
      { id: 'part-ghz-dephasing', label: 'GHZ under noise' },
      { id: 'part-adaptive', label: 'Resolving the ambiguity' },
    ],
  },
  {
    slug: 'squeezing',
    label: 'Squeezing',
    title: 'Squeezing moves uncertainty out of the direction that matters',
    lede: 'The collective spin of N qubits and its uncertainty, then one-axis twisting and the Wineland parameter.',
    parts: [
      { id: 'part-collective-spin', label: 'The collective spin' },
      { id: 'part-squeezing', label: 'Spin squeezing' },
    ],
  },
  {
    slug: 'in-experiments',
    label: 'In experiments',
    title: 'Squeezed clocks, squeezed light, and the chapter on one page',
    lede: 'Where entangled probes are used today, then a recap.',
    parts: [
      { id: 'part-experiments', label: 'In experiments' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const SENSORS_IN_THE_FIELD_PAGES = [
  {
    slug: 'magnetometers',
    label: 'Magnetometers',
    title: 'A diamond spin measures fields by Ramsey and echo',
    lede: 'NV magnetometry with the sequences of this course, then ensembles against SQUIDs and atomic vapour magnetometers.',
    parts: [
      { id: 'part-nv-ramsey', label: 'NV by Ramsey' },
      { id: 'part-ensembles', label: 'Ensembles and rivals' },
    ],
  },
  {
    slug: 'clocks',
    label: 'Clocks',
    title: 'An atomic clock is a Ramsey sequence that steers an oscillator',
    lede: 'How a clock locks an oscillator to an atomic transition, and the Allan deviation that rates it.',
    parts: [
      { id: 'part-clocks', label: 'Atomic clocks' },
      { id: 'part-allan', label: 'Allan deviation' },
    ],
  },
  {
    slug: 'gravimeters',
    label: 'Gravimeters',
    title: 'Falling atoms measure gravity through a phase that grows as T²',
    lede: 'The light-pulse atom interferometer and its phase, then the sensitivity of real instruments.',
    parts: [
      { id: 'part-atom-interferometer', label: 'Atom interferometers' },
      { id: 'part-gravimeter-numbers', label: 'Sensitivity' },
    ],
  },
  {
    slug: 'what-wins',
    label: 'What wins',
    title: 'Where quantum sensors beat classical ones today, and the chapter on one page',
    lede: 'Which quantum sensors are already the best instrument for the job and which are not, then a recap.',
    parts: [
      { id: 'part-quantum-advantage', label: 'Where they win' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

// Mathematical Toolkit (Course 0).
const COMPLEX_NUMBERS_PAGES = [
  {
    slug: 'numbers-on-a-plane',
    label: 'On a plane',
    title: 'A complex number is a point on a plane, and i turns it a quarter turn',
    lede: 'The imaginary unit, the complex plane, and adding and multiplying complex numbers.',
    parts: [
      { id: 'part-plane', label: 'The complex plane' },
      { id: 'part-arithmetic', label: 'Arithmetic' },
    ],
  },
  {
    slug: 'polar-form',
    label: 'Polar form',
    title: 'Every complex number is a length and an angle',
    lede: 'Magnitude and angle, and Euler’s formula, which puts every angle on the unit circle and makes multiplication a turn and a stretch.',
    parts: [
      { id: 'part-polar', label: 'Length and angle' },
      { id: 'part-euler', label: 'Euler’s formula' },
    ],
  },
  {
    slug: 'conjugates',
    label: 'Conjugates',
    title: 'The conjugate turns the other way, and z times its conjugate is |z|²',
    lede: 'The complex conjugate, the squared magnitude, and the difference between a global and a relative phase.',
    parts: [
      { id: 'part-conjugate', label: 'The conjugate' },
      { id: 'part-phase', label: 'Phase' },
    ],
  },
  {
    slug: 'amplitudes',
    label: 'Amplitudes',
    title: 'Complex amplitudes add like arrows, and the chapter on one page',
    lede: 'Why adding complex numbers can cancel, which is what interference is, then a recap.',
    parts: [
      { id: 'part-amplitudes', label: 'Adding amplitudes' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const VECTORS_AND_KETS_PAGES = [
  {
    slug: 'vectors',
    label: 'Vectors',
    title: 'A state is a list of complex numbers, written as a ket',
    lede: 'Vectors as lists and arrows, then the ket notation |ψ⟩ for a column of amplitudes.',
    parts: [
      { id: 'part-vectors', label: 'Vectors' },
      { id: 'part-kets', label: 'Kets' },
    ],
  },
  {
    slug: 'inner-products',
    label: 'Inner products',
    title: 'The inner product measures overlap, and it needs a conjugate',
    lede: 'The bra, the inner product ⟨φ|ψ⟩, and the length of a vector and normalisation.',
    parts: [
      { id: 'part-inner', label: 'The inner product' },
      { id: 'part-norm', label: 'Length' },
    ],
  },
  {
    slug: 'bases',
    label: 'Bases',
    title: 'The same state has different coordinates in different bases',
    lede: 'Orthonormal bases and coordinates, then the Z and X bases and moving between them.',
    parts: [
      { id: 'part-basis', label: 'Bases' },
      { id: 'part-change-basis', label: 'Changing basis' },
    ],
  },
  {
    slug: 'projection',
    label: 'Projection',
    title: 'A squared overlap is a probability, and the chapter on one page',
    lede: 'Projecting onto a basis vector and the Born rule as a squared inner product, then a recap.',
    parts: [
      { id: 'part-projection', label: 'Projection' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const MATRICES_AND_OPERATORS_PAGES = [
  {
    slug: 'matrices',
    label: 'Matrices',
    title: 'A matrix turns one vector into another, and order matters',
    lede: 'A matrix acting on a vector row by row, then multiplying matrices and why AB is not BA.',
    parts: [
      { id: 'part-matrix-vector', label: 'Matrix on a vector' },
      { id: 'part-matrix-product', label: 'Matrix products' },
    ],
  },
  {
    slug: 'special-matrices',
    label: 'Special matrices',
    title: 'Hermitian matrices are observables, unitary matrices are gates',
    lede: 'The conjugate transpose, Hermitian matrices, and unitary matrices that keep every length.',
    parts: [
      { id: 'part-adjoint', label: 'The adjoint' },
      { id: 'part-unitary', label: 'Unitaries' },
    ],
  },
  {
    slug: 'eigen',
    label: 'Eigenvalues',
    title: 'Some vectors only get scaled, and their scales are what a measurement reads',
    lede: 'Eigenvectors and eigenvalues, then the spectral decomposition and the expectation value of an observable.',
    parts: [
      { id: 'part-eigen', label: 'Eigenvectors' },
      { id: 'part-spectral', label: 'Observables' },
    ],
  },
  {
    slug: 'commutators',
    label: 'Commutators',
    title: 'Whether two matrices commute decides what can be known together',
    lede: 'The commutator, the Pauli products, then a recap.',
    parts: [
      { id: 'part-commutator', label: 'Commutators' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const TENSOR_PRODUCTS_PAGES = [
  {
    slug: 'combining',
    label: 'Combining',
    title: 'Two vectors make one longer vector, and dimensions multiply',
    lede: 'The tensor product of two vectors entry by entry, and why n qubits need 2ⁿ amplitudes.',
    parts: [
      { id: 'part-kron-vectors', label: 'States' },
      { id: 'part-dimension', label: 'Dimensions' },
    ],
  },
  {
    slug: 'operators',
    label: 'Operators',
    title: 'A gate on one qubit of many is a tensor product with identities',
    lede: 'The tensor product of matrices, and the rule that lets gates on separate qubits be applied one at a time.',
    parts: [
      { id: 'part-kron-matrices', label: 'Gates' },
      { id: 'part-mixed-product', label: 'The product rule' },
    ],
  },
  {
    slug: 'entangled',
    label: 'Entangled',
    title: 'Most states of two qubits do not factor',
    lede: 'Product states, and a single-number test that says whether a two-qubit state factors.',
    parts: [
      { id: 'part-product-states', label: 'Product states' },
      { id: 'part-schmidt-test', label: 'The factor test' },
    ],
  },
  {
    slug: 'ordering',
    label: 'Ordering',
    title: 'Which qubit is written first, and the chapter on one page',
    lede: 'Qubit ordering conventions and why a simulator and a textbook can disagree, then a recap.',
    parts: [
      { id: 'part-ordering', label: 'Ordering' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const PROBABILITY_FOR_QUANTUM_PAGES = [
  {
    slug: 'distributions',
    label: 'Distributions',
    title: 'A distribution lists outcomes and their chances, and has a mean',
    lede: 'Probability distributions and normalisation, then the mean and variance.',
    parts: [
      { id: 'part-distributions', label: 'Distributions' },
      { id: 'part-expectation', label: 'Mean and variance' },
    ],
  },
  {
    slug: 'sampling',
    label: 'Sampling',
    title: 'Frequencies approach probabilities, with an error of one over root N',
    lede: 'Sampling and the law of large numbers, then the binomial error bar on a measured frequency.',
    parts: [
      { id: 'part-sampling', label: 'Sampling' },
      { id: 'part-binomial', label: 'Error bars' },
    ],
  },
  {
    slug: 'joint',
    label: 'Joint',
    title: 'Two outcomes at once, and what one tells you about the other',
    lede: 'Joint and marginal distributions, then conditional probability and Bayes’ rule.',
    parts: [
      { id: 'part-joint', label: 'Joint and marginal' },
      { id: 'part-conditional', label: 'Conditional' },
    ],
  },
  {
    slug: 'from-amplitudes',
    label: 'From amplitudes',
    title: 'Amplitudes square into probabilities, and the chapter on one page',
    lede: 'What the Born rule adds to ordinary probability, then a recap.',
    parts: [
      { id: 'part-born', label: 'From amplitudes' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

// Quantum Complexity (Course 12) and Alternative Models (Course 13).
const QUERY_COMPLEXITY_PAGES = [
  {
    slug: 'the-query-model',
    label: 'The query model',
    title: 'Count the questions, not the steps',
    lede: 'The black-box model, where cost is the number of oracle calls, and the classical bounds for the problems in this chapter.',
    parts: [
      { id: 'part-oracle-model', label: 'The query model' },
      { id: 'part-classical-bounds', label: 'Classical bounds' },
    ],
  },
  {
    slug: 'bernstein-vazirani',
    label: 'Bernstein-Vazirani',
    title: 'One quantum query reads a hidden string that costs n classical ones',
    lede: 'Bernstein-Vazirani worked through, and the phase oracle that every query algorithm here relies on.',
    parts: [
      { id: 'part-bv', label: 'Bernstein-Vazirani' },
      { id: 'part-phase-oracle', label: 'Phase oracles' },
    ],
  },
  {
    slug: 'simon',
    label: 'Simon',
    title: 'A hidden period found in about n queries, against about √(2ⁿ) classically',
    lede: 'Simon’s problem and its quantum algorithm, then the birthday argument that sets the classical cost.',
    parts: [
      { id: 'part-simon', label: 'Simon’s algorithm' },
      { id: 'part-simon-classical', label: 'The classical cost' },
    ],
  },
  {
    slug: 'what-it-shows',
    label: 'What it shows',
    title: 'A separation in queries is not a separation in time, and the chapter on one page',
    lede: 'What exponential query separations prove and what they leave open, then a recap.',
    parts: [
      { id: 'part-separations', label: 'Separations' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const OPTIMALITY_OF_GROVER_PAGES = [
  {
    slug: 'the-claim',
    label: 'The claim',
    title: 'Search needs about √N queries, and one query can only move a state so far',
    lede: 'The statement of the lower bound, and the first step of the hybrid argument: how much one query can change a state.',
    parts: [
      { id: 'part-search-bound', label: 'The statement' },
      { id: 'part-hybrid', label: 'One query' },
    ],
  },
  {
    slug: 'hybrid-proof',
    label: 'The proof',
    title: 'Summed over every marked item, the changes are too small to tell them apart',
    lede: 'Adding the per-query changes over all possible marked items, and turning a distance into a success probability.',
    parts: [
      { id: 'part-hybrid-sum', label: 'Summing' },
      { id: 'part-success', label: 'Success probability' },
    ],
  },
  {
    slug: 'polynomials',
    label: 'Polynomials',
    title: 'After T queries every amplitude is a polynomial of degree T',
    lede: 'The polynomial method of Beals, Buhrman, Cleve, Mosca and de Wolf, and the bounds it gives for parity and OR.',
    parts: [
      { id: 'part-polynomial', label: 'The polynomial method' },
      { id: 'part-parity', label: 'Parity and OR' },
    ],
  },
  {
    slug: 'consequences',
    label: 'Consequences',
    title: 'No quantum brute force for NP, and the chapter on one page',
    lede: 'What the lower bounds imply for search problems, collision finding and element distinctness, then a recap.',
    parts: [
      { id: 'part-consequences', label: 'Consequences' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const COMPLEXITY_CLASSES_PAGES = [
  {
    slug: 'classes',
    label: 'Classes',
    title: 'A complexity class is a set of problems with a resource bound',
    lede: 'P, NP and reductions, then BPP and BQP and why bounded error is the right model.',
    parts: [
      { id: 'part-p-np', label: 'P and NP' },
      { id: 'part-bpp-bqp', label: 'BPP and BQP' },
    ],
  },
  {
    slug: 'where-bqp-sits',
    label: 'Where BQP sits',
    title: 'A classical computer can simulate any quantum one in polynomial space',
    lede: 'The chain BPP ⊆ BQP ⊆ PP ⊆ PSPACE, then factoring in BQP and what is believed about NP.',
    parts: [
      { id: 'part-containment', label: 'Containments' },
      { id: 'part-factoring', label: 'Factoring and NP' },
    ],
  },
  {
    slug: 'sampling',
    label: 'Sampling',
    title: 'Sampling exactly would collapse the polynomial hierarchy',
    lede: 'Sampling tasks, postselection, and the arguments behind random circuit sampling and boson sampling.',
    parts: [
      { id: 'part-sampling-hardness', label: 'Sampling hardness' },
      { id: 'part-anticoncentration', label: 'Approximate sampling' },
    ],
  },
  {
    slug: 'evidence',
    label: 'Evidence',
    title: 'What is proved, what is believed, and the chapter on one page',
    lede: 'Oracle separations and conjectures kept apart from theorems, then a recap.',
    parts: [
      { id: 'part-evidence', label: 'Evidence' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const HHL_ALGORITHM_PAGES = [
  {
    slug: 'the-problem',
    label: 'The problem',
    title: 'The quantum version returns a state, not the vector x',
    lede: 'Linear systems Ax = b, the quantum problem statement, and amplitude encoding of b and of the answer.',
    parts: [
      { id: 'part-linear-systems', label: 'Linear systems' },
      { id: 'part-encoding', label: 'Encoding' },
    ],
  },
  {
    slug: 'the-algorithm',
    label: 'The algorithm',
    title: 'Phase estimation finds the eigenvalues, and a rotation divides by them',
    lede: 'Phase estimation on exp(iAt), the controlled rotation by C/λ, and uncomputing the eigenvalue register.',
    parts: [
      { id: 'part-qpe-step', label: 'Phase estimation' },
      { id: 'part-inversion', label: 'Inversion' },
    ],
  },
  {
    slug: 'the-cost',
    label: 'The cost',
    title: 'The condition number sets the cost and the success probability',
    lede: 'How κ and the precision enter the run time, and what later algorithms improved.',
    parts: [
      { id: 'part-condition-number', label: 'Condition number' },
      { id: 'part-improvements', label: 'Improvements' },
    ],
  },
  {
    slug: 'fine-print',
    label: 'Fine print',
    title: 'Four conditions decide whether the speedup is real, and the chapter on one page',
    lede: 'Loading b, sparsity, the condition number and reading the output, then a recap.',
    parts: [
      { id: 'part-fine-print', label: 'The fine print' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const DEQUANTIZATION_PAGES = [
  {
    slug: 'the-recommendation-claim',
    label: 'The recommendation claim',
    title: 'An exponential speedup, then a classical algorithm that matched it',
    lede: 'The quantum recommendation algorithm, and Tang’s classical algorithm that removed its exponential advantage.',
    parts: [
      { id: 'part-recommendation', label: 'The quantum claim' },
      { id: 'part-tang', label: 'The classical answer' },
    ],
  },
  {
    slug: 'sampling-access',
    label: 'Sampling access',
    title: 'Fair comparison gives the classical side the same kind of input',
    lede: 'Length-squared sampling as the classical counterpart of state preparation, and why low rank is what makes it work.',
    parts: [
      { id: 'part-sq-access', label: 'Sampling access' },
      { id: 'part-low-rank', label: 'Low rank' },
    ],
  },
  {
    slug: 'what-survives',
    label: 'What survives',
    title: 'Some speedups survive, and baselines decide which',
    lede: 'Speedups that dequantization does not reach, and how to set an honest classical baseline.',
    parts: [
      { id: 'part-what-survives', label: 'What survives' },
      { id: 'part-baselines', label: 'Baselines' },
    ],
  },
  {
    slug: 'open',
    label: 'Open',
    title: 'Where the line is drawn today, and the chapter on one page',
    lede: 'The current state of the question, then a recap.',
    parts: [
      { id: 'part-open-field', label: 'The open field' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const MEASUREMENT_BASED_COMPUTING_PAGES = [
  {
    slug: 'cluster-states',
    label: 'Cluster states',
    title: 'A graph of CZ gates makes the whole resource',
    lede: 'Graph states built from |+⟩ and CZ gates, and the stabilizers that describe them.',
    parts: [
      { id: 'part-graph-states', label: 'Graph states' },
      { id: 'part-stabilizers', label: 'Stabilizers' },
    ],
  },
  {
    slug: 'one-bit-teleportation',
    label: 'One-bit teleportation',
    title: 'Measuring one qubit moves a rotated state to its neighbour',
    lede: 'The one-bit teleportation step, and the Pauli byproduct that makes later angles depend on earlier results.',
    parts: [
      { id: 'part-one-bit', label: 'One step' },
      { id: 'part-byproducts', label: 'Byproducts' },
    ],
  },
  {
    slug: 'computing',
    label: 'Computing',
    title: 'A line of qubits applies a sequence of rotations',
    lede: 'Any one-qubit gate from a wire of measurements, then two-qubit gates from a two-dimensional cluster.',
    parts: [
      { id: 'part-wire', label: 'A wire' },
      { id: 'part-two-qubit', label: 'Two qubits' },
    ],
  },
  {
    slug: 'why-it-matters',
    label: 'Why it matters',
    title: 'Machines that cannot wait use it, and the chapter on one page',
    lede: 'Why photonic and fusion-based machines compute by measurement, then a recap.',
    parts: [
      { id: 'part-why-mbqc', label: 'Why MBQC' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const ADIABATIC_COMPUTING_PAGES = [
  {
    slug: 'the-idea',
    label: 'The idea',
    title: 'A slow enough change keeps a system in its ground state',
    lede: 'The adiabatic theorem, and the path from an easy Hamiltonian to one whose ground state is the answer.',
    parts: [
      { id: 'part-adiabatic-theorem', label: 'The adiabatic theorem' },
      { id: 'part-interpolation', label: 'The path' },
    ],
  },
  {
    slug: 'the-gap',
    label: 'The gap',
    title: 'The smallest gap along the path sets the run time',
    lede: 'Why the run time scales with one over the minimum gap squared, and adiabatic search with a local schedule.',
    parts: [
      { id: 'part-gap', label: 'The gap' },
      { id: 'part-search', label: 'Adiabatic search' },
    ],
  },
  {
    slug: 'annealing',
    label: 'Annealing',
    title: 'Annealers run the idea at a temperature, on Ising problems',
    lede: 'Quantum annealing hardware and its limits, then encoding a problem as a QUBO.',
    parts: [
      { id: 'part-annealing', label: 'Annealing' },
      { id: 'part-qubo', label: 'QUBO' },
    ],
  },
  {
    slug: 'equivalence',
    label: 'Equivalence',
    title: 'Adiabatic and circuit computing are equivalent, and the chapter on one page',
    lede: 'The polynomial equivalence with circuits and QAOA as a discretised schedule, then a recap.',
    parts: [
      { id: 'part-equivalence', label: 'Equivalence' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const PHOTONIC_COMPUTING_PAGES = [
  {
    slug: 'linear-optics',
    label: 'Linear optics',
    title: 'A beam splitter is a unitary on modes, and two photons bunch',
    lede: 'Photons in modes, beam splitters and phase shifters, and Hong-Ou-Mandel interference.',
    parts: [
      { id: 'part-modes', label: 'Modes' },
      { id: 'part-hom', label: 'Two-photon interference' },
    ],
  },
  {
    slug: 'gates',
    label: 'Gates',
    title: 'One-qubit gates are easy, two-qubit gates need measurement',
    lede: 'Dual-rail qubits and their one-qubit gates, then the probabilistic two-qubit gates of the KLM scheme.',
    parts: [
      { id: 'part-dual-rail', label: 'Dual rail' },
      { id: 'part-klm', label: 'KLM' },
    ],
  },
  {
    slug: 'boson-sampling',
    label: 'Boson sampling',
    title: 'Output probabilities are permanents, which are hard to compute',
    lede: 'Permanents of submatrices, and boson sampling with its experiments.',
    parts: [
      { id: 'part-permanents', label: 'Permanents' },
      { id: 'part-boson-sampling', label: 'Boson sampling' },
    ],
  },
  {
    slug: 'fusion',
    label: 'Fusion',
    title: 'Small entangled states fused into a large one, and the chapter on one page',
    lede: 'Fusion-based computing and the photon loss it must tolerate, then a recap.',
    parts: [
      { id: 'part-fusion', label: 'Fusion' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const BOSONIC_CODES_PAGES = [
  {
    slug: 'oscillators',
    label: 'Oscillators',
    title: 'One oscillator has room for a protected qubit',
    lede: 'Fock and coherent states of an oscillator, and photon loss as the main error.',
    parts: [
      { id: 'part-oscillator', label: 'The oscillator' },
      { id: 'part-loss', label: 'Loss' },
    ],
  },
  {
    slug: 'cat-codes',
    label: 'Cat codes',
    title: 'Two coherent states far apart make bit flips exponentially rare',
    lede: 'Cat codes as superpositions of coherent states, and the biased noise they produce.',
    parts: [
      { id: 'part-cat', label: 'Cat codes' },
      { id: 'part-bias', label: 'Biased noise' },
    ],
  },
  {
    slug: 'gkp',
    label: 'GKP codes',
    title: 'A grid in phase space turns small shifts into correctable errors',
    lede: 'The GKP code of Gottesman, Kitaev and Preskill, and how a shift is measured and undone.',
    parts: [
      { id: 'part-gkp', label: 'The grid' },
      { id: 'part-gkp-errors', label: 'Correcting shifts' },
    ],
  },
  {
    slug: 'outlook',
    label: 'Outlook',
    title: 'Experiments and concatenation, and the chapter on one page',
    lede: 'Bosonic code experiments and how they feed an outer code, then a recap.',
    parts: [
      { id: 'part-outlook', label: 'Outlook' },
      { id: 'part-recap', label: 'Recap' },
    ],
  },
]

const QUANTUM_ENTROPY_PAGES = [
  {
    slug: 'counting-uncertainty',
    label: 'Entropy',
    title: 'Entropy counts the questions you must ask',
    lede: 'Shannon entropy in bits, then the von Neumann entropy of a density matrix as the entropy of its eigenvalues.',
    parts: [
      { id: 'part-shannon', label: 'Shannon entropy' },
      { id: 'part-vn', label: 'von Neumann entropy' },
    ],
  },
  {
    slug: 'recipes-and-pairs',
    label: 'Recipes and pairs',
    title: 'A mixture holds less than its recipe',
    lede: 'Why overlapping states lose entropy, and the Schmidt form that gives both halves of a pure pair one spectrum.',
    parts: [
      { id: 'part-recipe', label: 'Recipe against state' },
      { id: 'part-schmidt', label: 'Schmidt form' },
    ],
  },
  {
    slug: 'entanglement-in-bits',
    label: 'Entanglement',
    title: 'The whole can be less uncertain than its part',
    lede: 'Entanglement entropy, a conditional entropy that goes negative, and the Holevo quantity that caps what a measurement learns.',
    parts: [
      { id: 'part-conditional', label: 'Conditional entropy' },
      { id: 'part-holevo', label: 'Holevo quantity' },
    ],
  },
  {
    slug: 'one-bit-per-qubit',
    label: 'The bound',
    title: 'Why one qubit never carries more than one bit',
    lede: 'The Holevo bound from data processing, and the chapter on one page.',
    parts: [
      { id: 'part-proof', label: 'The bound, proved' },
      { id: 'part-claims', label: 'The chapter on one page' },
    ],
  },
]

const DISTANCE_MEASURES_PAGES = [
  {
    slug: 'the-guessing-game',
    label: 'Trace distance',
    title: 'How well can one measurement tell two states apart?',
    lede: 'The guessing game, the best possible guess ½(1 + D), and the trace distance as the largest gap any outcome can show.',
    parts: [
      { id: 'part-game', label: 'The guessing game' },
      { id: 'part-trace', label: 'Trace distance' },
    ],
  },
  {
    slug: 'fidelity',
    label: 'Fidelity',
    title: 'The chance that one state passes a test for the other',
    lede: 'Fidelity for pure, one-pure and mixed pairs, and the corridor 1 − √F ≤ D ≤ √(1 − F).',
    parts: [
      { id: 'part-fidelity', label: 'Fidelity' },
      { id: 'part-bounds', label: 'The bounds' },
    ],
  },
  {
    slug: 'noise-and-copies',
    label: 'Noise and copies',
    title: 'Noise blurs, copies sharpen',
    lede: 'Why no channel brings two states further apart, and how n copies of two pure states separate as √(1 − Fⁿ).',
    parts: [
      { id: 'part-contract', label: 'Contractivity' },
      { id: 'part-copies', label: 'More copies' },
    ],
  },
  {
    slug: 'gate-fidelity',
    label: 'Gate fidelity',
    title: 'How good is a gate?',
    lede: 'Average gate fidelity over every input, exact from six states, and the chapter on one page.',
    parts: [
      { id: 'part-gate', label: 'Gate fidelity' },
      { id: 'part-claims', label: 'The chapter on one page' },
    ],
  },
]

const QUANTUM_CHANNELS_PAGES = [
  {
    slug: 'a-map-on-rho',
    label: 'Kraus form',
    title: 'A channel maps one density matrix to another',
    lede: 'The Kraus form ρ → Σ K ρ K† with Σ K†K = I, and the ellipsoid every qubit channel makes of the Bloch ball.',
    parts: [
      { id: 'part-kraus', label: 'Kraus form' },
      { id: 'part-ellipsoid', label: 'Ellipsoid' },
    ],
  },
  {
    slug: 'environment',
    label: 'Environment',
    title: 'Noise is a unitary on a larger system',
    lede: 'A unitary on the qubit and its environment, then a partial trace, and why different Kraus sets can be one channel.',
    parts: [
      { id: 'part-environment', label: 'Environment' },
      { id: 'part-freedom', label: 'Many stories' },
    ],
  },
  {
    slug: 'what-a-channel-must-do',
    label: 'Rules',
    title: 'What makes a map a channel',
    lede: 'Complete positivity tested on half of Φ+, and what happens when channels run in sequence.',
    parts: [
      { id: 'part-cp', label: 'Complete positivity' },
      { id: 'part-compose', label: 'Composition' },
    ],
  },
  {
    slug: 'no-cloning',
    label: 'No cloning',
    title: 'No channel copies an unknown state',
    lede: 'No-cloning from linearity, the score of the best a CNOT can copy, and the chapter on one page.',
    parts: [
      { id: 'part-cloning', label: 'No cloning' },
      { id: 'part-claims', label: 'The chapter on one page' },
    ],
  },
]

const DENSITY_MATRICES_PAGES = [
  {
    slug: 'why-a-matrix',
    label: 'Why a matrix',
    title: 'A ket cannot say what you do not know',
    lede: 'The outer product |ψ⟩⟨ψ| for a pure state, then a mixture as a weighted sum of outer products, with populations on the diagonal and coherences off it.',
    parts: [
      { id: 'part-ignorance', label: 'Outer product' },
      { id: 'part-reading', label: 'Mixtures' },
    ],
  },
  {
    slug: 'same-predictions',
    label: 'Predictions',
    title: 'Every prediction is read off ρ',
    lede: 'The Born rule as ⟨φ|ρ|φ⟩, and why two different recipes with the same matrix cannot be told apart by any measurement.',
    parts: [
      { id: 'part-born', label: 'Born rule' },
      { id: 'part-recipes', label: 'One state, many recipes' },
    ],
  },
  {
    slug: 'bloch-ball',
    label: 'Bloch ball',
    title: 'One qubit is a point in the Bloch ball',
    lede: 'ρ = (I + xX + yY + zZ)/2, purity (1 + |r|²)/2, and the eigenvalue test that decides whether a matrix is a state at all.',
    parts: [
      { id: 'part-ball', label: 'Bloch ball' },
      { id: 'part-eigen', label: 'Eigenvalues' },
    ],
  },
  {
    slug: 'half-a-pair',
    label: 'Half a pair',
    title: 'The state of one qubit of a pair is a partial trace',
    lede: 'The partial trace, why a pure entangled pair has mixed halves, and the chapter on one page.',
    parts: [
      { id: 'part-partial', label: 'Partial trace' },
      { id: 'part-claims', label: 'The chapter on one page' },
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
  noise_model: NOISE_MODEL_PAGES,
  quantum_error_correction: QEC_PAGES,
  shors_algorithm: SHOR_PAGES,
  hamiltonian_simulation: HAMILTONIAN_SIMULATION_PAGES,
  qaoa: QAOA_PAGES,
  quantum_walks: QUANTUM_WALKS_PAGES,
  surface_code: SURFACE_CODE_PAGES,
  variational_quantum_algorithms: VARIATIONAL_QUANTUM_ALGORITHMS_PAGES,
  quantum_machine_learning: QUANTUM_MACHINE_LEARNING_PAGES,
  topological_quantum_computing: TOPOLOGICAL_QUANTUM_COMPUTING_PAGES,
  quantum_chemistry: QUANTUM_CHEMISTRY_PAGES,
  fault_tolerant_quantum_computing: FAULT_TOLERANT_PAGES,
  quantum_networking: QUANTUM_NETWORKING_PAGES,
  qubit_modalities: QUBIT_MODALITIES_PAGES,
  superconducting_chip: SUPERCONDUCTING_CHIP_PAGES,
  trapped_ions_and_atoms: TRAPPED_IONS_PAGES,
  diamond_and_spin_qubits: DIAMOND_PAGES,
  cryogenics_and_control: CRYO_PAGES,
  density_matrices: DENSITY_MATRICES_PAGES,
  quantum_channels: QUANTUM_CHANNELS_PAGES,
  distance_measures: DISTANCE_MEASURES_PAGES,
  quantum_entropy: QUANTUM_ENTROPY_PAGES,
  bell_inequalities: BELL_INEQUALITIES_PAGES,
  quantum_key_distribution: QUANTUM_KEY_DISTRIBUTION_PAGES,
  entanglement_based_qkd: ENTANGLEMENT_BASED_QKD_PAGES,
  qkd_in_practice: QKD_IN_PRACTICE_PAGES,
  quantum_repeaters: QUANTUM_REPEATERS_PAGES,
  post_quantum_cryptography: POST_QUANTUM_CRYPTOGRAPHY_PAGES,
  gate_decomposition: GATE_DECOMPOSITION_PAGES,
  transpilation_and_routing: TRANSPILATION_AND_ROUTING_PAGES,
  running_on_hardware: RUNNING_ON_HARDWARE_PAGES,
  pulse_level_control: PULSE_LEVEL_CONTROL_PAGES,
  benchmarking: BENCHMARKING_PAGES,
  ramsey_interferometry: RAMSEY_INTERFEROMETRY_PAGES,
  quantum_limits: QUANTUM_LIMITS_PAGES,
  entangled_probes: ENTANGLED_PROBES_PAGES,
  sensors_in_the_field: SENSORS_IN_THE_FIELD_PAGES,
  complex_numbers: COMPLEX_NUMBERS_PAGES,
  vectors_and_kets: VECTORS_AND_KETS_PAGES,
  matrices_and_operators: MATRICES_AND_OPERATORS_PAGES,
  tensor_products: TENSOR_PRODUCTS_PAGES,
  probability_for_quantum: PROBABILITY_FOR_QUANTUM_PAGES,
  query_complexity: QUERY_COMPLEXITY_PAGES,
  optimality_of_grover: OPTIMALITY_OF_GROVER_PAGES,
  complexity_classes: COMPLEXITY_CLASSES_PAGES,
  hhl_algorithm: HHL_ALGORITHM_PAGES,
  dequantization: DEQUANTIZATION_PAGES,
  measurement_based_computing: MEASUREMENT_BASED_COMPUTING_PAGES,
  adiabatic_computing: ADIABATIC_COMPUTING_PAGES,
  photonic_computing: PHOTONIC_COMPUTING_PAGES,
  bosonic_codes: BOSONIC_CODES_PAGES,
}

/* The research track completes on reading and asks open questions instead of
   a knowledge check, so its practice page is named for what is on it.
   lib/lessons.js is the roster, but it imports JSX and this module has to stay
   loadable from bare Node (the sitemap script), so the ids are listed here and
   chapterPages.test.js holds the two lists equal. */
export const RESEARCH_CHAPTER_IDS = new Set([
  'variational_quantum_algorithms',
  'quantum_machine_learning',
  'topological_quantum_computing',
  'quantum_chemistry',
  'fault_tolerant_quantum_computing',
  'quantum_networking',
  'post_quantum_cryptography',
  'dequantization',
  'bosonic_codes',
])

export const PRACTICE_SLUG = 'practice'

function practicePage(lessonId) {
  const research = RESEARCH_CHAPTER_IDS.has(lessonId)
  return {
    slug: PRACTICE_SLUG,
    label: 'Practice',
    title: research ? 'Practice: the lab and the open questions' : 'Practice: the lab and the knowledge check',
    lede: research
      ? 'Run the lab on what the chapter argued, then read the questions the field has not settled. Reaching the end of this page completes the lesson.'
      : 'Predict, then run the lab. Then answer the knowledge check, which is how this lesson is completed.',
    practice: true,
    parts: [],
  }
}

/* Built once: callers compare pages by identity (`current === pages[0]`). */
const WITH_PRACTICE = Object.fromEntries(
  Object.entries(CHAPTER_PAGES).map(([id, pages]) => [id, [...pages, practicePage(id)]]),
)

/**
 * The pages of a lesson's chapter, or null if it is not paginated.
 *
 * Every chapter ends on a practice page that holds no parts: the exit panel,
 * the lab and the knowledge check (or the open questions) render there. They
 * used to sit under the last reading page, which made it the longest sitting
 * of the lesson and the one where a reader who stopped halfway had finished
 * nothing. As its own page, the lesson bar shows it is coming from page one.
 */
export function chapterPagesFor(lessonId) {
  return WITH_PRACTICE[lessonId] ?? null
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
