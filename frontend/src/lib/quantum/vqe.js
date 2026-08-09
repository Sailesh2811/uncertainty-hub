// VQE on a one-qubit Hamiltonian H = a·Z + b·X.
//
// Ansatz |ψ(θ)⟩ = Ry(θ)|0⟩, so E(θ) = a·cos θ + b·sin θ and the ground state
// energy is −√(a² + b²).
//
// The energy is assembled the way a real VQE assembles it: you cannot measure H
// in one shot, so each Pauli term gets its own basis. ⟨Z⟩ comes from measuring
// the ansatz directly; ⟨X⟩ needs a Hadamard first to rotate X into the
// computational basis. Both expectation values come out of the simulator rather
// than from the closed form, so the circuits on screen are the ones producing
// the number.

import { runLocalSimulation } from './lessonCircuit.js'

export const A = 1.0
export const B = 0.6
export const GROUND = -Math.hypot(A, B)

/** |ψ(θ)⟩ = Ry(θ)|0⟩ — one gate, one parameter, which is what makes it variational. */
export function ansatzOps(theta) {
  return [{ gate: 'RY', target: 0, angle: theta, label: 'Ry(θ)' }]
}

/** The ansatz plus the basis change that term needs. 'Z' needs none. */
export function termOps(theta, term) {
  const ops = ansatzOps(theta)
  if (term === 'X') ops.push({ gate: 'H', target: 0, label: 'H' })
  return ops
}

/** ⟨P⟩ = P(0) − P(1) once the term has been rotated into the computational basis. */
export function expectation(theta, term) {
  const probabilities = runLocalSimulation(termOps(theta, term), { shots: 1 })?.result?.probabilities || {}
  return (probabilities['0'] || 0) - (probabilities['1'] || 0)
}

/** E(θ) = a⟨Z⟩ + b⟨X⟩, each term measured in its own basis. */
export function energy(theta) {
  return A * expectation(theta, 'Z') + B * expectation(theta, 'X')
}

/** dE/dθ, used by the descent animation. */
export function gradient(theta) {
  return -A * Math.sin(theta) + B * Math.cos(theta)
}
