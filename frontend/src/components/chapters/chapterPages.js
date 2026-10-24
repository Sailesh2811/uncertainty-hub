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
    lede: 'The picture, earned rather than memorised. It only makes sense once phase exists.',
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
    title: 'A quantum internet is six things, and two of them are built',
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
