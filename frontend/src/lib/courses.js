/**
 * Courses: the curriculum grouped by subject rather than by difficulty.
 *
 * The five levels in lessons.js are a difficulty ladder, and they stay one.
 * They are a poor table of contents though, because subjects run *vertically*
 * through them: the Fourier thread starts at qft in level 2 and finishes at
 * shors_algorithm in level 4, the error correction thread runs noise_model,
 * quantum_error_correction, surface_code and fault_tolerant_quantum_computing
 * across all three upper levels, and level 2 alone held ten lessons covering
 * four unrelated subjects. A reader who wanted to learn error correction had
 * no single place to go.
 *
 * This table is that place. It groups the *existing* lesson ids into seven
 * courses of three to six lessons, each a subject followed to its end and
 * capped by a guided project. Nothing below it moves:
 *
 *  - `level` stays the key for everything the server owns. Content lives in
 *    backend/content/<level>/, progress keys, the free-tier counts in
 *    access.py and the research-only completion rule in /api/progress/explored
 *    all read it. A course is a view over lesson ids and nothing else, so
 *    adding one is a frontend change with no migration behind it.
 *  - A course therefore spans levels, and its lessons keep their own level
 *    badge. `courseSpan()` reports the range so a course can say "Level 2 to
 *    4" rather than pretending to one difficulty.
 *  - Completion rules still differ inside a course: the research lessons in
 *    Course 5 and Course 6 complete on reading, the rest on passing the
 *    check. The course does not flatten that.
 *
 * `short` is the course's name in the Learn page's contents line, and
 * `figure` captions the drawing for the course in components/CourseArt.jsx.
 *
 * courses.test.js holds this table to the roster: every lesson is in exactly
 * one course, and no course names a lesson that does not exist. Adding a
 * lesson means adding it to a course here, as well as to lib/lessons.js and
 * lib/learningPath.js.
 */

import { TRACKS, LESSON_TITLES, findLessonContext } from './lessons.js'

export const COURSES = [
  {
    key: 'foundations',
    short: 'Foundations',
    number: 1,
    title: 'Quantum Foundations',
    subtitle: 'One qubit, everything you can do to it, then two',
    intro:
      'Start with a single qubit. Learn how its state is written, how gates move it, what superposition really means, what measuring costs you, and how two qubits come to share one state.',
    needs: 'Basic algebra. No physics needed.',
    after: 'You can read a small circuit and predict what it will measure.',
    figure: 'A state on the Bloch sphere, and the odds of reading 0 or 1.',
    lessons: [
      'qubits_states',
      'single_gates',
      'superposition',
      'measurement',
      'entanglement',
    ],
    capstone: 'quantum-random-number-generator',
    capstoneTitle:
      'Build a quantum random number generator and test it for bias.',
  },
  {
    key: 'protocols',
    short: 'Protocols',
    number: 2,
    title: 'Multi-Qubit Systems and Protocols',
    subtitle: 'What entanglement is actually for',
    intro:
      'Move from one qubit to many, then spend that entanglement. Send two bits by moving one qubit, move an unknown state across a room, and see how the same ideas scale up into a quantum network.',
    needs: 'Course 1, especially entanglement and the Bell states.',
    after: 'You can follow a protocol that uses entanglement as a resource, and say what it costs.',
    figure: 'A shared Bell pair plus two classical bits moves one qubit.',
    lessons: [
      'multi_qubit_system',
      'superdense_coding',
      'quantum_teleportation',
      'quantum_networking',
    ],
    capstone: 'quantum-teleportation-protocol',
    capstoneTitle:
      'Build the teleportation circuit and verify the state arrived.',
  },
  {
    key: 'search',
    short: 'Search',
    number: 3,
    title: 'Oracles and Search',
    subtitle: 'The first real speedups',
    intro:
      'Meet the algorithms that ask a question in superposition and read back one answer. Start with the single query that settles a promise, then the search that beats every classical method, then the walk that spreads faster than a random one.',
    needs: 'Course 1, and the multi-qubit register from Course 2.',
    after: 'You can explain where a quantum speedup comes from, and where it does not.',
    figure: 'One marked amplitude rises while the rest fall below the mean.',
    lessons: [
      'deutsch_jozsa',
      'grovers_algorithm',
      'quantum_walks',
    ],
    capstone: 'grovers-search-unstructured-database',
    capstoneTitle:
      "Implement Grover's oracle and diffuser on a small database.",
  },
  {
    key: 'fourier',
    short: 'Fourier and Shor',
    number: 4,
    title: 'Fourier, Phase and Shor',
    subtitle: 'One thread, followed to the end',
    intro:
      'One idea runs through this course. Build the quantum Fourier transform, use it to measure a hidden phase, then see the two combine into Shor\'s algorithm, which factors numbers fast enough to break RSA once a large fault tolerant machine exists.',
    needs: 'Course 3, and comfort with phase from Course 1.',
    after: 'You understand the engine inside Shor, phase estimation and quantum chemistry.',
    figure: 'The Fourier basis, and the phase it lets you read off a dial.',
    lessons: [
      'qft',
      'phase_estimation',
      'shors_algorithm',
    ],
    capstone: 'shor-factoring-rsa',
    capstoneTitle:
      'Factor 15 and 21 with Shor, and see what it means for RSA.',
  },
  {
    key: 'applied',
    short: 'Variational',
    number: 5,
    title: 'Variational and Applied Quantum Computing',
    subtitle: 'What you can run on the hardware that exists',
    intro:
      'Shor needs a machine nobody has built. This course covers what runs today: short circuits with tunable parameters, driven by a classical optimiser, aimed at chemistry, optimisation and machine learning. It also covers why they are hard to train.',
    needs: 'Course 4, and the phase estimation lesson in particular.',
    after: 'You can judge a claim about a near-term quantum application on its merits.',
    figure: 'A tunable circuit and a classical optimiser, looping to the lowest energy.',
    lessons: [
      'vqe',
      'qaoa',
      'hamiltonian_simulation',
      'variational_quantum_algorithms',
      'quantum_chemistry',
      'quantum_machine_learning',
    ],
    capstone: 'vqe-ground-state-chemistry',
    capstoneTitle:
      'Find the ground state energy of H2 and LiH with VQE.',
  },
  {
    key: 'faulttolerance',
    short: 'Error correction',
    number: 6,
    title: 'Noise, Error Correction and Fault Tolerance',
    subtitle: 'Making a machine that finishes the job',
    intro:
      'Real qubits make mistakes. Learn how to describe those mistakes precisely, how to spread one qubit over many so errors can be caught, what the leading code needs to work, and what it takes to run a long computation on hardware that is still failing underneath it.',
    needs: 'Course 2 for multi-qubit states, and Course 5 for a sense of circuit depth.',
    after: 'You can read an error rate and say whether an algorithm could actually finish.',
    figure: 'A distance 3 surface code patch, with one stabilizer flagging an error.',
    lessons: [
      'noise_model',
      'quantum_error_correction',
      'surface_code',
      'fault_tolerant_quantum_computing',
      'topological_quantum_computing',
    ],
    capstone: 'surface-code-logical-qubit',
    capstoneTitle:
      'Build a logical qubit and measure its logical error rate.',
  },
  {
    key: 'hardware',
    short: 'Hardware',
    number: 7,
    title: 'How Quantum Hardware Works',
    subtitle: 'The machine under the circuit',
    intro:
      'Every circuit in the other courses assumed a qubit that behaves. This one opens the box. Compare the platforms people actually build, take a superconducting chip apart, see how ions and neutral atoms hold a state for seconds, meet the spin qubits that work at room temperature, and follow the wiring from a control rack down to millikelvin.',
    needs: 'Course 1 for what a qubit and a gate are. No electronics or solid state physics needed.',
    after: 'You can read a device calibration page and say what its numbers mean for your circuit.',
    figure: 'A dilution refrigerator, plate by plate, down to the chip at 10 mK.',
    lessons: [
      'qubit_modalities',
      'superconducting_chip',
      'trapped_ions_and_atoms',
      'diamond_and_spin_qubits',
      'cryogenics_and_control',
    ],
    capstone: 'error-mitigation-zne-pec',
    capstoneTitle:
      'Mitigate the noise of a real device and recover the answer underneath it.',
  },
  {
    key: 'information',
    short: 'Information',
    number: 8,
    title: 'Quantum Information Theory',
    subtitle: 'States you are unsure of, and what they can carry',
    intro:
      'The other courses describe a qubit you prepared on purpose. This one describes the rest: a qubit from a machine that sometimes misfires, half of an entangled pair, a state after noise. Learn the density matrix, write every noise process as a map on it, measure how far apart two states are, count the information a qubit can hold, and test correlations no classical plan can match.',
    needs: 'Course 1 and the noise lesson of Course 6. Matrix multiplication helps; the course explains the rest.',
    after: 'You can describe any state of a few qubits by its density matrix and say how well an experiment could tell two of them apart.',
    figure: 'A point inside the Bloch ball: a mixed state, its density matrix beside it.',
    lessons: [
      'density_matrices',
    ],
    capstone: 'quantum-state-tomography',
    capstoneTitle:
      'Rebuild a state from its measurements, and predict what a noisy device reports.',
  },
]

/** Lesson id to the course that holds it. Every lesson is in exactly one. */
export const COURSE_OF = Object.fromEntries(
  COURSES.flatMap((course) => course.lessons.map((id) => [id, course]))
)

/** The course holding a lesson, or null for an id not in the roster. */
export function courseFor(lessonId) {
  return COURSE_OF[lessonId] ?? null
}

/**
 * A course's lessons as objects, in course order, each tagged with the track
 * it came from so the caller can draw the level badge and build the href.
 */
export function courseLessons(course) {
  return course.lessons.map((id) => {
    const context = findLessonContext(id)
    return {
      id,
      label: LESSON_TITLES[id],
      track: context?.track ?? null,
      level: context?.track.key ?? null,
    }
  })
}

/**
 * The levels a course draws on, in curriculum order.
 *
 * A course is a subject, not a difficulty, so most of them span two or three
 * levels. The UI states the span rather than picking one, because calling
 * Course 5 "intermediate" when it ends in a research lesson would be a claim
 * the reader catches out three lessons in.
 */
export function courseSpan(course) {
  const order = TRACKS.map((t) => t.key)
  const keys = new Set(courseLessons(course).map((l) => l.level).filter(Boolean))
  return order.filter((key) => keys.has(key))
}

/** Progress within one course, counting only what the reader can open. */
export function courseProgress(course, completed, { isReachable }) {
  const lessons = courseLessons(course)
  const reachable = lessons.filter((l) => isReachable(l.id))
  return {
    total: lessons.length,
    reachable: reachable.length,
    done: reachable.filter((l) => completed.has(l.id)).length,
    next: reachable.find((l) => !completed.has(l.id)) ?? null,
  }
}
