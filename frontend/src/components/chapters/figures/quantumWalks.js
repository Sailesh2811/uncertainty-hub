/**
 * The advanced chapter "Quantum Walks": arithmetic shared by every figure.
 *
 * Every number here comes from lib/quantum/quantumWalk.js, the same module a
 * future lesson lab would import, so nothing in this chapter is a second,
 * quietly different implementation of the same physics.
 *
 * Three running examples carry the chapter, each introduced exactly where it
 * is needed and nowhere before:
 *
 *  - A one-dimensional line, walked by a single coin qubit (parts 1 to 5).
 *    Small step counts (5 to 8) are walked by hand; larger ones (up to 120)
 *    are only ever read off a figure, the same restraint the earlier
 *    chapters' growth figures use.
 *  - A short path graph, 9 nodes, for the continuous-time walk of part 6,
 *    chosen because it is small enough to draw every node's probability at
 *    once and large enough to show the walk actually spreading rather than
 *    bouncing between two nodes.
 *  - The complete graph, at several sizes, for the search construction of
 *    part 7: the one graph on which the continuous-time search Hamiltonian
 *    has a clean, symmetric answer, which is what lets its hitting time be
 *    compared honestly against the classical one.
 */

import {
  hadamardWalkTrace, hadamardWalkDistribution, hadamardWalkStd,
  classicalWalkDistribution, classicalWalkStd, distributionMoments,
  ctqwEvolver, ctqwProbabilities, pathGraph, uniformVector,
  searchHittingTime, searchHamiltonian, cabs2,
} from '../../../lib/quantum/quantumWalk.js'

export {
  hadamardWalkTrace, hadamardWalkDistribution, hadamardWalkStd,
  classicalWalkDistribution, classicalWalkStd, distributionMoments,
  ctqwEvolver, ctqwProbabilities, searchHittingTime, cabs2,
}

/* ── The line, walked by hand for the worked example ─────────────── */

/** The full trace for a 2-step worked example: step 0, 1 and 2, on the smallest walk worth drawing. */
export const ONE_STEP_TRACE = hadamardWalkTrace(2)

/* ── Spread, over a range of step counts ─────────────────────────── */

/** Standard deviation, quantum and classical, at every step count from 1 to `stepsMax`. */
export function spreadCurve(stepsMax = 60) {
  return Array.from({ length: stepsMax }, (_, i) => {
    const steps = i + 1
    return {
      steps,
      quantum: hadamardWalkStd(steps),
      classical: classicalWalkStd(steps),
    }
  })
}

export const SPREAD_CURVE = spreadCurve(60)

/* ── The continuous-time walk on a short path ─────────────────────── */

export const PATH_SIZE = 9
export const PATH_GRAPH = pathGraph(PATH_SIZE)
const pathStart = Array.from({ length: PATH_SIZE }, (_, i) => (i === Math.floor(PATH_SIZE / 2) ? 1 : 0))
export const pathEvolver = ctqwEvolver(PATH_GRAPH, pathStart)

/* ── The search construction, on complete graphs of several sizes ────── */

export const SEARCH_SIZES = [4, 8, 12, 18, 25, 32, 40]

/** Quantum and classical hitting time at every size in SEARCH_SIZES, computed once at module load. */
export const HITTING_TIME_CURVE = SEARCH_SIZES.map((n) => ({ n, ...searchHittingTime(n) }))

/** One search run, at a chosen graph size, for the interactive figure: P(marked, t) over a full sweep. */
export function searchTrace(n, points = 220) {
  const H = searchHittingTimeHamiltonian(n)
  const evolver = ctqwEvolver(H, uniformVector(n))
  const horizon = 2.2 * Math.PI * Math.sqrt(n)
  return Array.from({ length: points }, (_, i) => {
    const t = (i / (points - 1)) * horizon
    return { t, prob: cabs2(evolver(t)[0]) }
  })
}

// searchHittingTime already builds and diagonalises the Hamiltonian
// internally; this local helper rebuilds only the matrix, not the search
// loop, since the trace figure wants the whole curve, not just its peak.
function searchHittingTimeHamiltonian(n) {
  return searchHamiltonian(n, 0)
}

/* ── Claims, for the closing catalogue ─────────────────────────────── */

export const CLAIMS = [
  {
    id: 'random-source',
    claim: 'A quantum walk is just a random walk running on a quantum computer.',
    holds: false,
    why: 'A classical walk picks one direction at each step and forgets the others. A quantum walk keeps every path in superposition, and the final distribution is built from interference between them, which is exactly why it can look nothing like a classical bell curve.',
  },
  {
    id: 'coin-decorative',
    claim: 'The coin qubit is a bookkeeping detail, not something a reader has to track.',
    holds: false,
    why: 'The coin is what keeps the shift reversible: a shift that moved based on a classical coin flip would throw information away and could not be undone, so could not be unitary. The coin qubit is entangled with position after the very first step, and every later interference pattern traces back to that entanglement.',
  },
  {
    id: 'quadratic-spread',
    claim: 'A quantum walk spreads over positions quadratically faster than a classical one.',
    holds: true,
    why: 'Standard deviation grows linearly in the step count for the coined walk and as the square root of the step count for the classical one, measured directly in part 5. Linear against square root is exactly the quadratic gap Grover\'s algorithm gets from a different mechanism.',
  },
  {
    id: 'no-coin-needed',
    claim: 'A continuous-time quantum walk still needs a coin operator.',
    holds: false,
    why: 'Part 6\'s walk has no coin at all. Its evolution is generated directly by the graph\'s adjacency matrix through U(t) = e^{-iHt}, the same operator the Hamiltonian simulation chapter builds a circuit for, evaluated here on the position register alone.',
  },
  {
    id: 'search-speedup',
    claim: 'Quantum walk search finds a marked item in a graph exponentially faster than checking vertices one at a time.',
    holds: false,
    why: 'On the complete graph the measured hitting time grows with the square root of the vertex count, against a classical hitting time that grows linearly. That is a quadratic speedup, the same order as Grover\'s algorithm, not an exponential one.',
  },
  {
    id: 'always-faster',
    claim: 'A quantum walk explores any graph faster than a classical walk would.',
    holds: false,
    why: 'The speedups in this chapter are measured on specific, symmetric graphs built to show them cleanly: a line and a complete graph. Which graphs a quantum walk speeds up, and by how much, is a property of the graph\'s structure, not a guarantee that comes free with the word "quantum".',
  },
]
