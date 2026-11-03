// The Q-Path roster (2026-10-31 redesign, extended 2026-11-01). Q-Path is no
// longer a map over the AICTE courses: it is its own visual course for
// complete beginners, one idea per screen, built to give intuition before any
// formalism. Its chapters are not lessons, share no ids with lib/lessons.js
// and complete nothing on the server.
//
// Two shapes of chapter:
//   - QPATH_CHAPTERS is the spine, six units read in order, numbered 1 onward.
//   - QPATH_TRACKS are the specialisations a reader picks after the spine,
//     each a short run of chapters numbered 1 onward inside the track and
//     ending at the /learn course that goes deeper (`leadsTo`).
//
// A chapter marked `soon` is drawn on /path as what comes next and never
// opens. Writing one means adding its steps file under components/qpath/
// and its entry in CHAPTER_LOADERS in pages/QPathChapter.jsx. Ids are one
// flat namespace across the spine and every track, because /path/:chapter
// does not say which list it came from.

export const QPATH_UNITS = [
  {
    id: 'one-qubit',
    number: 1,
    title: 'One qubit, one picture',
    blurb: 'A qubit as an arrow, what measuring does to it, and the first gates.',
  },
  {
    id: 'whole-arrow',
    number: 2,
    title: 'The whole arrow',
    blurb: 'The angle measurement cannot see, and the sphere the arrow really lives on.',
  },
  {
    id: 'many-qubits',
    number: 3,
    title: 'Many qubits',
    blurb: 'Patterns that double, qubits that steer each other, and a state sent across the room.',
  },
  {
    id: 'algorithms',
    number: 4,
    title: 'Algorithms as interference',
    blurb: 'How cancelling the wrong paths answers a question, finds a needle or reads a rhythm.',
  },
  {
    id: 'real-machine',
    number: 5,
    title: 'Noise and the real machine',
    blurb: 'Why the arrow shrinks, how counts smear, and how three copies can vote it back.',
  },
  {
    id: 'yourself',
    number: 6,
    title: 'Doing it yourself',
    blurb: 'Your first circuit, your first program, and where each idea goes deeper.',
  },
]

export const QPATH_CHAPTERS = [
  // Unit 1
  {
    id: 'what-is-a-qubit',
    number: 1,
    unit: 'one-qubit',
    title: 'What is a qubit?',
    blurb: 'From a switch to an arrow. See why reading a qubit gives a random answer, and why that answer is not the whole story.',
    minutes: 12,
    status: 'open',
  },
  {
    id: 'gates-turn-the-arrow',
    number: 2,
    unit: 'one-qubit',
    title: 'Gates turn the arrow',
    blurb: 'Flip, mirror and rotate a qubit, and chain gates to land the arrow wherever you want it.',
    minutes: 14,
    status: 'open',
  },
  {
    id: 'interference',
    number: 3,
    unit: 'one-qubit',
    title: 'Interference',
    blurb: 'Two paths to the same answer can add up or cancel out. This is where a quantum computer gets its edge.',
    minutes: 14,
    status: 'open',
  },
  {
    id: 'two-qubits',
    number: 4,
    unit: 'one-qubit',
    title: 'Two qubits',
    blurb: 'Four patterns at once, and what changes when you put qubits side by side.',
    minutes: 14,
    status: 'open',
  },
  {
    id: 'entanglement',
    number: 5,
    unit: 'one-qubit',
    title: 'Entanglement',
    blurb: 'Two qubits whose answers always agree, though each one alone is a coin toss.',
    minutes: 14,
    status: 'open',
  },
  // Unit 2
  {
    id: 'the-hidden-angle',
    number: 6,
    unit: 'whole-arrow',
    title: 'The hidden angle',
    blurb: 'Two arrows with the same shadows can still differ. Meet the second dial, the one measuring cannot see, and the gate that reveals it.',
    minutes: 12,
    status: 'open',
  },
  {
    id: 'the-arrow-becomes-a-sphere',
    number: 7,
    unit: 'whole-arrow',
    title: 'The arrow becomes a sphere',
    blurb: 'The half circle grows into a globe. Drag a point around it and watch the odds follow only how far north it sits.',
    minutes: 12,
    status: 'open',
  },
  {
    id: 'rotations-not-flips',
    number: 8,
    unit: 'whole-arrow',
    title: 'Rotations, not flips',
    blurb: 'X, Z and H as turns of the globe. Reach a target point in the fewest turns.',
    minutes: 12,
    status: 'open',
  },
  {
    id: 'measuring-sideways',
    number: 9,
    unit: 'whole-arrow',
    title: 'Measuring in a different direction',
    blurb: 'Tilt the measuring axis and the same state gives different odds. Predict the counts before you press Run.',
    minutes: 15,
    status: 'open',
  },
  // Unit 3
  {
    id: 'four-shadows-then-eight',
    number: 10,
    unit: 'many-qubits',
    title: 'Four shadows, then eight',
    blurb: 'Every pattern of three qubits gets a bar. Spread the height around with H gates and see the picture a quantum computer works on.',
    minutes: 12,
    status: 'open',
  },
  {
    id: 'one-qubit-steers-another',
    number: 11,
    unit: 'many-qubits',
    title: 'One qubit steers another',
    blurb: 'The CNOT gate flips a qubit only when its neighbour says so. Build the Bell state from H and CNOT by hand.',
    minutes: 15,
    status: 'open',
  },
  {
    id: 'why-it-cannot-be-copied',
    number: 12,
    unit: 'many-qubits',
    title: 'Why it cannot be copied',
    blurb: 'Try to clone an unknown arrow with any gates you like, fail on purpose, and see exactly where the copy breaks.',
    minutes: 12,
    status: 'open',
  },
  {
    id: 'teleportation',
    number: 13,
    unit: 'many-qubits',
    title: 'Teleportation',
    blurb: 'Move a state across the screen with one entangled pair and two ordinary bits. You send the bits.',
    minutes: 15,
    status: 'open',
  },
  // Unit 4
  {
    id: 'answered-in-one-try',
    number: 14,
    unit: 'algorithms',
    title: 'A question answered in one try',
    blurb: 'Is the hidden rule balanced or constant? A classical reader asks twice. Pick the rule and watch the wrong paths cancel in one go.',
    minutes: 15,
    status: 'open',
  },
  {
    id: 'searching-by-amplification',
    number: 15,
    unit: 'algorithms',
    title: 'Searching by amplification',
    blurb: 'Flip the sign of the answer, reflect everything about the average, repeat. Pump the right bar up until it peaks, then overshoot.',
    minutes: 15,
    status: 'open',
  },
  {
    id: 'finding-a-rhythm',
    number: 16,
    unit: 'algorithms',
    title: 'Finding a rhythm',
    blurb: 'A striped pattern turns into sharp peaks after a Fourier step. Read the period off their spacing. This is the heart of breaking RSA.',
    minutes: 15,
    status: 'open',
  },
  {
    id: 'what-it-is-bad-at',
    number: 17,
    unit: 'algorithms',
    title: 'What a quantum computer is bad at',
    blurb: 'One answer per run, no peeking at the amplitudes, no free speed-up. The limits, plainly, so the rest of the course stays honest.',
    minutes: 10,
    status: 'open',
  },
  // Unit 5
  {
    id: 'the-arrow-shrinks',
    number: 18,
    unit: 'real-machine',
    title: 'The arrow shrinks',
    blurb: 'Left alone, a qubit forgets. Watch the point sink into the globe and race a gate sequence against the clock.',
    minutes: 12,
    status: 'open',
  },
  {
    id: 'read-errors',
    number: 19,
    unit: 'real-machine',
    title: 'Read errors',
    blurb: 'Some counts land in the wrong bin. See the histogram smear and work out the error rate from the spill.',
    minutes: 12,
    status: 'open',
  },
  {
    id: 'three-copies-vote',
    number: 20,
    unit: 'real-machine',
    title: 'Three copies vote',
    blurb: 'Flip one of three qubits and let the majority put it back. The first error-correcting code, by hand.',
    minutes: 15,
    status: 'open',
  },
  {
    id: 'where-qubits-live',
    number: 21,
    unit: 'real-machine',
    title: 'Where qubits live',
    blurb: 'Superconducting chips, trapped ions and arrays of atoms, as pictures, with a door into each 3D lab.',
    minutes: 12,
    status: 'open',
  },
  // Unit 6
  {
    id: 'your-first-circuit',
    number: 22,
    unit: 'yourself',
    title: 'Your first circuit',
    blurb: 'Open the Sandbox with a target state and build it from the gates you know.',
    minutes: 15,
    status: 'open',
  },
  {
    id: 'your-first-program',
    number: 23,
    unit: 'yourself',
    title: 'Your first program',
    blurb: 'Ten lines in the Compiler that make a Bell pair and count the shots.',
    minutes: 15,
    status: 'open',
  },
  {
    id: 'where-next',
    number: 24,
    unit: 'yourself',
    title: 'Where next',
    blurb: 'Every idea on this path has a course that goes deeper. Pick the one you want, or choose a specialisation below.',
    minutes: 8,
    status: 'open',
  },
]

// The specialisations. After the spine a reader picks one (or several); each
// is a short run of chapters in the same style that ends at a /learn course.
// `leadsTo` is a key in lib/courses.js, held by the roster test.
export const QPATH_TRACKS = [
  {
    id: 'machine-learning',
    title: 'Quantum machine learning',
    blurb: 'Put data on a qubit, let a circuit learn, and find out what is honestly faster.',
    leadsTo: 'qml',
    chapters: [
      {
        id: 'data-as-arrows',
        number: 1,
        title: 'Data as arrows',
        blurb: 'Turn a number into an angle. One qubit holds one feature, and the encoding you pick decides what the circuit can see.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'a-circuit-that-learns',
        number: 2,
        title: 'A circuit that learns',
        blurb: 'Turn a dial until the output matches the label. You are the optimiser; then watch gradient descent do it.',
        minutes: 15,
        status: 'open',
      },
      {
        id: 'how-alike-are-two-states',
        number: 3,
        title: 'How alike are two states',
        blurb: 'The overlap of two arrows is a similarity score. That score is a kernel, and a kernel is a classifier.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'the-flat-landscape',
        number: 4,
        title: 'The flat landscape',
        blurb: 'Make the circuit bigger and the dial stops doing anything. Barren plateaus, and why depth is not free.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'what-is-honestly-faster',
        number: 5,
        title: 'What is honestly faster',
        blurb: 'Race the quantum learner against a plain one on the same data. Where it wins, where it ties, and what nobody knows yet.',
        minutes: 12,
        status: 'open',
      },
    ],
  },
  {
    id: 'sensing',
    title: 'Quantum sensing',
    blurb: 'A qubit is a clock, and a clock that ticks with a field is a sensor.',
    leadsTo: 'sensing',
    chapters: [
      {
        id: 'a-clock-made-of-a-qubit',
        number: 1,
        title: 'A clock made of a qubit',
        blurb: 'The hidden angle grows with time, faster in a stronger field. Wait, then measure, and the field is in the count.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'the-fringe-that-reads-a-field',
        number: 2,
        title: 'The fringe that reads a field',
        blurb: 'Split, wait, recombine. The Ramsey fringe, and where on it a sensor is most sensitive.',
        minutes: 15,
        status: 'open',
      },
      {
        id: 'noise-sets-the-limit',
        number: 3,
        title: 'Noise sets the limit',
        blurb: 'Every shot is a coin toss, so averaging a thousand shots narrows the answer by about thirty. The shot-noise limit.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'entangled-sensors',
        number: 4,
        title: 'Entangled sensors beat the average',
        blurb: 'Link the qubits and the angle grows N times faster. The Heisenberg limit, and the noise that eats it.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'sensors-in-the-wild',
        number: 5,
        title: 'Sensors in the wild',
        blurb: 'Diamond magnetometers, atomic clocks and gravimeters. What each one measures and the qubit inside it.',
        minutes: 12,
        status: 'open',
      },
    ],
  },
  {
    id: 'molecules',
    title: 'Molecules and drugs',
    blurb: 'Why a molecule is hard for a classical computer and natural for a quantum one.',
    leadsTo: 'applied',
    chapters: [
      {
        id: 'why-molecules-are-hard',
        number: 1,
        title: 'Why molecules are hard',
        blurb: 'Every electron can be in every orbital at once, and the list of patterns doubles with each one. The same doubling you met in chapter 1.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'orbitals-become-qubits',
        number: 2,
        title: 'Orbitals become qubits',
        blurb: 'One qubit per orbital, on for occupied. Draw hydrogen with two qubits and see its ground state as a pair of bars.',
        minutes: 15,
        status: 'open',
      },
      {
        id: 'the-lowest-energy-wins',
        number: 3,
        title: 'The lowest energy wins',
        blurb: 'Turn a dial, measure the energy, keep the lower one. The variational idea, and the bond length it finds.',
        minutes: 15,
        status: 'open',
      },
      {
        id: 'from-energy-to-a-drug',
        number: 4,
        title: 'From energy to a drug',
        blurb: 'Binding is an energy difference. Compare two shapes of the same molecule and see which one sticks.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'how-big-a-machine',
        number: 5,
        title: 'How big a machine',
        blurb: 'Count the qubits and gates a real catalyst needs, against what exists today. Honest numbers, and what fault tolerance changes.',
        minutes: 12,
        status: 'open',
      },
    ],
  },
  {
    id: 'cryptography',
    title: 'Quantum cryptography',
    blurb: 'Keys nobody can copy, locks a quantum computer breaks, and locks built for after.',
    leadsTo: 'crypto',
    chapters: [
      {
        id: 'a-key-nobody-can-copy',
        number: 1,
        title: 'A key nobody can copy',
        blurb: 'Send arrows in two bases, keep the ones where you both chose the same way. BB84, played by hand.',
        minutes: 15,
        status: 'open',
      },
      {
        id: 'eve-leaves-fingerprints',
        number: 2,
        title: 'Eve leaves fingerprints',
        blurb: 'Be the eavesdropper. Measure a qubit in flight and watch the errors you cannot help leaving behind.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'entangled-keys',
        number: 3,
        title: 'Entangled keys',
        blurb: 'Share a Bell pair instead of sending a qubit. Agreement is the key, and a Bell test is the alarm.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'what-shor-breaks',
        number: 4,
        title: 'What Shor breaks',
        blurb: 'The rhythm from chapter 16 factors a number. See which of the locks on the web fall to it and which do not.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'locks-built-for-after',
        number: 5,
        title: 'Locks built for after',
        blurb: 'A lattice problem no known quantum algorithm cracks. Post-quantum cryptography, with a small lattice to try.',
        minutes: 12,
        status: 'open',
      },
    ],
  },
  {
    id: 'optimisation',
    title: 'Optimisation and finance',
    blurb: 'Hard choices as landscapes, and two ways a quantum machine rolls downhill.',
    leadsTo: 'optimisation',
    chapters: [
      {
        id: 'a-problem-as-a-landscape',
        number: 1,
        title: 'A problem as a landscape',
        blurb: 'A schedule, a route or a portfolio is a landscape with a lowest point. See why a classical walk gets stuck in a dip.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'a-choice-in-qubits',
        number: 2,
        title: 'A choice in qubits',
        blurb: 'One qubit per yes-or-no decision. Write a small problem as an energy and read its answer off the lowest bar.',
        minutes: 15,
        status: 'open',
      },
      {
        id: 'rolling-downhill-slowly',
        number: 3,
        title: 'Rolling downhill slowly',
        blurb: 'Start easy, turn the problem on gradually. Annealing, and what goes wrong when you turn it on too fast.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'alternating-turns',
        number: 4,
        title: 'Alternating turns',
        blurb: 'Two dials, turned in alternation, on a gate machine. QAOA on a tiny graph, with the dials in your hands.',
        minutes: 15,
        status: 'open',
      },
      {
        id: 'where-it-helps-today',
        number: 5,
        title: 'Where it helps today',
        blurb: 'Race the quantum answer against a good classical solver on the same problem. What is a win, what is a tie, what is hype.',
        minutes: 12,
        status: 'open',
      },
    ],
  },
  {
    id: 'error-correction',
    title: 'Error correction',
    blurb: 'From three copies voting to a surface of qubits that keeps one logical qubit alive.',
    leadsTo: 'faulttolerance',
    chapters: [
      {
        id: 'two-kinds-of-mistake',
        number: 1,
        title: 'Two kinds of mistake',
        blurb: 'A flip and a sign error look different on the globe. Spot each one from the counts.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'asking-without-looking',
        number: 2,
        title: 'Asking without looking',
        blurb: 'Measure whether two qubits agree without measuring either. The parity check, the trick that makes correction possible.',
        minutes: 15,
        status: 'open',
      },
      {
        id: 'a-surface-of-qubits',
        number: 3,
        title: 'A surface of qubits',
        blurb: 'Lay checks on a grid and errors show up as pairs of lights. Match the lights and the error is undone.',
        minutes: 15,
        status: 'open',
      },
      {
        id: 'the-threshold',
        number: 4,
        title: 'The threshold',
        blurb: 'Make the grid bigger and errors get rarer, but only if each qubit is good enough. Find the crossover yourself.',
        minutes: 12,
        status: 'open',
      },
      {
        id: 'the-cost-of-a-clean-qubit',
        number: 5,
        title: 'The cost of a clean qubit',
        blurb: 'A thousand physical qubits for one logical one. Count what a useful machine needs and how far the field has got.',
        minutes: 12,
        status: 'open',
      },
    ],
  },
]

const ALL_CHAPTERS = [
  ...QPATH_CHAPTERS.map((c) => ({ chapter: c, track: null })),
  ...QPATH_TRACKS.flatMap((t) => t.chapters.map((c) => ({ chapter: c, track: t }))),
]

export function chapterById(id) {
  return ALL_CHAPTERS.find((e) => e.chapter.id === id)?.chapter ?? null
}

/** The track a chapter belongs to, or null for a spine chapter. */
export function trackOf(chapter) {
  return ALL_CHAPTERS.find((e) => e.chapter.id === chapter?.id)?.track ?? null
}

/** The unit a spine chapter belongs to, or null. */
export function unitOf(chapter) {
  return QPATH_UNITS.find((u) => u.id === chapter?.unit) ?? null
}

/** The chapters of one unit, in order. */
export function chaptersInUnit(unitId) {
  return QPATH_CHAPTERS.filter((c) => c.unit === unitId)
}

/**
 * What follows a chapter: the next spine chapter, or the next chapter of the
 * same track. The last chapter of a track has no next (its course does the
 * rest), and the last spine chapter leads to the tracks, which /path draws.
 */
export function nextChapter(chapter) {
  const track = trackOf(chapter)
  const list = track ? track.chapters : QPATH_CHAPTERS
  return list.find((c) => c.number === chapter.number + 1) ?? null
}

/** "Chapter 7", or "Quantum sensing, chapter 2" for a track chapter. */
export function chapterLabel(chapter) {
  const track = trackOf(chapter)
  return track ? `${track.title}, chapter ${chapter.number}` : `Chapter ${chapter.number}`
}
