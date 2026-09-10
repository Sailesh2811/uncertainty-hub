// The Challenges grid: single-question runs, one of three kinds — exactly
// one circuit, one code, one hardware, each meant to be worked on at full
// polish rather than a wide shallow set. Unlike a test (lib/assessment/tests.js),
// a challenge is one problem, scored continuously rather than pass/fail on a
// set of questions.
//
// The circuit challenge is not redefined here — it's lib/quantum/challenges.js's
// 'bell' entry, picked out and re-tagged with `kind: 'circuit'`. That file's
// targets and scoreChallenge() are the canonical circuit-fidelity scoring in
// this app; duplicating them here would be a second implementation to keep in
// step with the sandbox's own Challenge panel. The rest of that file's
// challenges stay available to the Sandbox's ChallengePanel — trimming the
// Assessment roster doesn't touch that separate surface.
//
// Every entry carries a `kind`, which is also part of its route
// (/assessment/challenge/:kind/:id).

import { CHALLENGES as ALL_CIRCUIT_CHALLENGES } from '../quantum/challenges.js'
import { HARDWARE_CHALLENGES } from './hardwareChallenges.js'

const CIRCUIT_CHALLENGES = ALL_CIRCUIT_CHALLENGES.filter(c => c.id === 'bell')

export const CODE_CHALLENGES = [
  {
    id: 'entangled-correlation',
    name: 'Prove the correlation',
    level: 'Entanglement',
    brief:
      'Build a Bell pair and print the two basis states it actually has non-zero '
      + 'probability on, comma-separated and sorted — the states a Bell pair '
      + 'is a superposition of, not the four it could in principle produce.',
    starterCode:
      'from qiskit import QuantumCircuit\n'
      + 'from qiskit.quantum_info import Statevector\n\n'
      + 'qc = QuantumCircuit(2)\n'
      + 'qc.h(0)\n'
      + 'qc.cx(0, 1)\n\n'
      + 'state = Statevector.from_instruction(qc)\n'
      + 'probs = state.probabilities_dict()\n\n'
      + "# TODO: print the labels with non-zero probability, sorted, comma-separated\n"
      + "# e.g. '00, 11'\n",
    expectedOutput: '00, 11',
    explanation:
      'A Bell pair (|00⟩ + |11⟩)/√2 only ever measures 00 or 11 — the other two 2-qubit '
      + 'outcomes have exactly zero probability, which is what makes the pair correlated.',
  },
]

export const CHALLENGE_KINDS = {
  circuit: CIRCUIT_CHALLENGES.map(c => ({ ...c, kind: 'circuit' })),
  code: CODE_CHALLENGES.map(c => ({ ...c, kind: 'code' })),
  hardware: HARDWARE_CHALLENGES.map(c => ({ ...c, kind: 'hardware' })),
}

export function findChallenge(kind, id) {
  return (CHALLENGE_KINDS[kind] || []).find(c => c.id === id) || null
}
