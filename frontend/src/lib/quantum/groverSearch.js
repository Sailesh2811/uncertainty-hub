// Numerics for the Grover's Search project lab (components/projects/GroverLab.jsx).
//
// The step-by-step amplitudes come from ./grover.js (groverTimeline), which the
// Grover chapter already uses and tests. This file adds what the project needs
// on top: measuring the register, and a query-count race against a classical
// one-by-one search, so the speedup the project is named after is something
// the student measures instead of something the brief asserts.
//
// Conventions, chosen to match the project's Qiskit code track exactly:
//   * index i is written as bits q2 q1 q0 (Qiskit's order), so 5 = |101⟩;
//   * the best iteration count is floor((π/4)·√N), as optimalIterations();
//   * a "query" is one call to the oracle. Grover pays k queries for its
//     iterations plus one more to check the item it measured, and starts over
//     if that check fails. The classical search checks items in a random order
//     and never checks the last one: if N − 1 checks all said no, it knows.

import { optimalIterations } from './grover.js'

export const DATABASE = ['apple', 'banana', 'cherry', 'date', 'elderberry', 'fig', 'grape', 'honeydew']
export const N_QUBITS = 3

export const toBits = (i, n = N_QUBITS) => i.toString(2).padStart(n, '0')

/** P(measure the marked item) after k iterations on n qubits: sin²((2k+1)θ), sin θ = 1/√N. */
export function hitProbability(n, k) {
  const theta = Math.asin(1 / Math.sqrt(2 ** n))
  return Math.sin((2 * k + 1) * theta) ** 2
}

/** Mean queries for a classical search of N items in random order. */
export function expectedClassicalQueries(N) {
  // Target at position p (1..N, uniform) costs p checks, except p = N costs N − 1.
  return ((N - 1) * N / 2 + (N - 1)) / N
}

/** Mean queries for Grover with the best k, including the check, repeated until it succeeds. */
export function expectedGroverQueries(n) {
  const k = optimalIterations(n)
  return (k + 1) / hitProbability(n, k)
}

/** One classical search with the target at a uniformly random place in the order. */
export function classicalSearch(N, rng = Math.random) {
  const position = Math.floor(rng() * N) + 1
  return Math.min(position, N - 1)
}

/** One Grover search: attempts until a measured item passes the check. */
export function groverSearch(n, rng = Math.random) {
  const k = optimalIterations(n)
  const p = hitProbability(n, k)
  let queries = 0
  let attempts = 0
  do {
    attempts += 1
    queries += k + 1
  } while (rng() >= p && attempts < 100)
  return { queries, attempts }
}

/** Run `trials` searches both ways on n qubits and average the query counts. */
export function race(n, trials, rng = Math.random) {
  const N = 2 ** n
  let classical = 0
  let grover = 0
  let retries = 0
  for (let t = 0; t < trials; t++) {
    classical += classicalSearch(N, rng)
    const g = groverSearch(n, rng)
    grover += g.queries
    retries += g.attempts - 1
  }
  return {
    n,
    N,
    trials,
    k: optimalIterations(n),
    p: hitProbability(n, optimalIterations(n)),
    classical: classical / trials,
    grover: grover / trials,
    retries,
  }
}

/** Measure a register `shots` times given its probabilities. */
export function sampleCounts(probs, shots, rng = Math.random) {
  const counts = new Array(probs.length).fill(0)
  for (let s = 0; s < shots; s++) {
    let r = rng()
    let i = 0
    while (i < probs.length - 1 && r >= probs[i]) {
      r -= probs[i]
      i++
    }
    counts[i]++
  }
  return counts
}

/** The X gates the oracle needs: one on each qubit whose bit in the target is 0. */
export function oracleFlips(target, n = N_QUBITS) {
  return Array.from({ length: n }, (_, q) => q).filter((q) => ((target >> q) & 1) === 0)
}
