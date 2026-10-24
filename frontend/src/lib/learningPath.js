/**
 * The reader-facing copy for /learn: what each level is about, what it
 * assumes, what it leaves you able to do, and one plain line per lesson.
 *
 * It replaces the captions that lived in conceptMap.js beside the atlas
 * geometry. Those were written to sit on a figure, in a figure's compressed
 * voice ("period finding wearing a number-theory hat"); these are written to be
 * read by someone deciding where to start, so they follow the content voice in
 * CLAUDE.md: short sentences, no em dash. learningPath.test.js holds this table
 * to the roster, so a lesson added to lib/lessons.js without a line here fails.
 */

export const LEVELS = {
  beginner: {
    part: 1,
    title: 'Qubits and gates',
    intro:
      'Start with one qubit. Learn what its state is, how gates change it, what superposition means, what happens when you measure, and how two qubits become entangled.',
    needs: 'Basic algebra. No physics needed.',
    after: 'You can read and build small circuits and predict what they will measure.',
  },
  intermediate: {
    part: 2,
    title: 'Algorithms and protocols',
    intro:
      'Move from one qubit to many. Send information with entanglement, run the famous quantum algorithms step by step, and see how noise and error correction change the picture.',
    needs: 'Level 1, or you are comfortable with Dirac notation and simple gates.',
    after: 'You understand how the main quantum algorithms work and why noise limits them.',
  },
  hardware: {
    part: 3,
    title: 'Hardware and devices',
    intro:
      'Meet the machine. See what physical object holds a qubit, design a transmon from its two energies, and follow seven technologies from the chip to the refrigerator around it.',
    needs: 'Level 1. Level 2 helps but is not required.',
    after: 'You can read a hardware announcement and say which trade the team made, design a transmon by hand, and name every part of the machine around it.',
  },
  advance: {
    part: 4,
    title: 'Scaling and error correction',
    intro:
      'Ask what it takes to run an algorithm for real. Factor numbers with Shor, simulate physical systems, solve optimisation problems, and protect qubits with surface codes.',
    needs: 'Level 2, especially the Fourier transform, phase estimation and error correction.',
    after: 'You can judge whether an algorithm could run on real hardware, and at what cost.',
  },
  research: {
    part: 5,
    title: 'Research frontiers',
    intro:
      'Explore the questions scientists are still working on. Each lesson explains an open problem and comes with a simulator so you can test the ideas yourself.',
    needs: 'Level 4, or a solid background in quantum algorithms and error correction.',
    after: 'You are ready to read current papers and rebuild their results in a project.',
  },
}

// Grouped by the level each lesson is filed under (see LEVELS above).
export const LESSON_BLURBS = {
  // Level 3 (hardware)
  qubit_modalities: 'What physically holds a qubit, why a transmon is two numbers, and the trade every platform makes.',
  superconducting_chip: 'The junction, the readout resonator, the heavy hex lattice, and where a transmon lifetime goes.',
  trapped_ions_and_atoms: 'The Paul trap, photon counting readout, gates through shared motion, and the Rydberg blockade.',
  diamond_and_spin_qubits: 'The NV centre in diamond: made, read with light, sensing a proton, networking. Then silicon spins.',
  cryogenics_and_control: 'Why 15 mK, the fridge as five heat budgets, a pulse as an angle, and the amplifier chain.',
  // Level 1
  qubits_states: 'What a qubit is, how its state is written, and the Bloch sphere that pictures it.',
  single_gates: 'The gates that rotate one qubit, and what each one does to its state.',
  superposition: 'What a superposition is, why it is not a hidden coin, and how phase and interference use it.',
  measurement: 'What happens when you read a qubit, and how to predict the result.',
  entanglement: 'Two qubits that share one state, so neither has a state of its own.',

  // Level 2
  multi_qubit_system: 'How several qubits combine into one state, and why that state grows so fast.',
  superdense_coding: 'Send two classical bits by moving only one qubit.',
  quantum_teleportation: 'Move an unknown qubit state to another place using entanglement.',
  deutsch_jozsa: 'Your first quantum speedup: answer a question with a single query.',
  qft: 'The quantum version of the Fourier transform, used inside many algorithms.',
  phase_estimation: 'Measure a hidden phase precisely. The engine behind Shor and chemistry.',
  grovers_algorithm: 'Search an unsorted list with quadratically fewer queries than any classical method.',
  vqe: 'Find a molecule\'s lowest energy with a short circuit and a classical optimiser.',
  noise_model: 'How real hardware makes mistakes: decoherence, gate errors and readout errors.',
  density_matrices: 'The matrix that describes any state, mixtures and halves of pairs included.',
  quantum_error_correction: 'Spread one qubit over several so errors can be found and fixed.',

  // Level 4 (advance)
  shors_algorithm: 'Factor large numbers fast, and why that threatens today\'s encryption.',
  hamiltonian_simulation: 'Simulate how a physical system changes over time on a quantum computer.',
  qaoa: 'Tackle optimisation problems by alternating two simple circuits and tuning them.',
  quantum_walks: 'The quantum version of a random walk, which spreads quadratically faster.',
  surface_code: 'The leading error correcting code, and the error rate it needs to work.',

  // Level 5 (research)
  variational_quantum_algorithms: 'Hybrid quantum and classical algorithms, and why they can be hard to train.',
  quantum_machine_learning: 'Quantum models for learning from data, and where they really help.',
  topological_quantum_computing: 'Qubits protected by their shape, built by braiding exotic particles.',
  quantum_chemistry: 'Using quantum computers to calculate molecular energies, and what it costs.',
  fault_tolerant_quantum_computing: 'Running long, reliable computations on qubits that make errors.',
  quantum_networking: 'Linking quantum computers with entanglement to build a quantum internet.',
}
