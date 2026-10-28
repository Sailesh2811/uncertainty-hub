/**
 * The practice tests, named but not loaded.
 *
 * tests.js is 78 kB of questions, options, answers and explanations, which is
 * the right size for a file the test runner needs and the wrong size for a
 * page that only wants to print nine titles. Q-Path is the main screen and
 * lists every test on the course, so importing the corpus there would make
 * the first page a reader opens carry 20 kB gzipped of answers to questions
 * they are not taking.
 *
 * So this is the index: id, title, level, summary and how many questions.
 * Anything that needs a question imports tests.js and gets the whole thing,
 * as before. qpath.test.js holds the two equal, field by field, so a test
 * renamed or a question added cannot leave this file saying otherwise.
 *
 * Same split, same reason, as lessonMeta.js (reading times without the
 * chapters) and seo.js (search copy without the JSX rosters).
 */
export const TEST_INDEX = [
  {
    id: 'superposition-basics',
    title: 'Superposition & Measurement',
    level: 'Beginner',
    summary: 'What a qubit in superposition actually is, and what measuring it does to it.',
    questionCount: 7,
  },
  {
    id: 'entanglement-basics',
    title: 'Entanglement',
    level: 'Intermediate',
    summary: 'Correlated qubits, Bell pairs, and what it means for two qubits to share one state.',
    questionCount: 9,
  },
  {
    id: 'gates-circuits-basics',
    title: 'Gates & Circuits',
    level: 'Beginner',
    summary: 'Reading and building small circuits: what individual gates do, and how they compose.',
    questionCount: 9,
  },
  {
    id: 'oracles-search-basics',
    title: 'Oracles & Search',
    level: 'Intermediate',
    summary: 'Deutsch-Jozsa and Grover: what an oracle does, and how interference turns a phase into an answer.',
    questionCount: 8,
  },
  {
    id: 'fourier-phase-basics',
    title: 'Fourier Transform & Phase Estimation',
    level: 'Intermediate',
    summary: 'Phases, phase kickback and the QFT: how a quantum computer reads out a phase it cannot measure directly.',
    questionCount: 8,
  },
  {
    id: 'protocols-basics',
    title: 'Teleportation & Superdense Coding',
    level: 'Intermediate',
    summary: 'Two protocols that trade entanglement and classical bits, and why neither one beats the speed of light.',
    questionCount: 8,
  },
  {
    id: 'error-correction-basics',
    title: 'Noise & Error Correction',
    level: 'Intermediate',
    summary: 'What noise does to a qubit, and how a code finds an error without ever looking at the data.',
    questionCount: 8,
  },
  {
    id: 'hardware-basics',
    title: 'Qubit Hardware',
    level: 'Hardware',
    summary: 'What physical qubits are made of, why they live so cold, and how to compare one platform with another.',
    questionCount: 7,
  },
  {
    id: 'variational-basics',
    title: 'Variational Algorithms',
    level: 'Advanced',
    summary: 'VQE and QAOA: a short circuit on the quantum side, an optimiser on the classical side, and what each one is for.',
    questionCount: 8,
  },
]
