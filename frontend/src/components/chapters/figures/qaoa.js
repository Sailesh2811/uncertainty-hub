/**
 * Chapter's arithmetic: the quantum approximate optimization algorithm.
 *
 * QAOA needs a different worked example from every other algorithm chapter,
 * because its object is a graph rather than a number or a single qubit. Two
 * graphs carry the whole chapter, on purpose:
 *
 *  - EDGE, a single edge on two qubits. It is the smallest instance that has
 *    a mixer to talk about at all, and it is what the two layers are
 *    introduced on, one at a time, in parts 2 to 4.
 *  - TRIANGLE, three qubits in a triangle. It is the smallest graph no cut
 *    can satisfy completely: every bitstring leaves at least one of its three
 *    edges uncut. That is exactly the property the rest of the chapter is
 *    about, so the landscape, the depth curve and the sampling figure all run
 *    on it rather than on a graph an easy answer would flatter.
 *
 * Every circuit in this module goes through registerMath.js, which is the
 * project's own statevector engine, the same one the sandbox and every other
 * chapter run on. RZ(theta) here is diag(e^{-i theta/2}, e^{i theta/2}) and
 * RX(theta) is exp(-i theta/2 X), the project's standard convention, so
 * passing 2*gamma and 2*beta gives exactly exp(-i gamma Z_iZ_j) and
 * exp(-i beta X) with no stray factor to track.
 *
 * A cut value is always an integer count of edges, and an "energy" in this
 * chapter is always something to be made LARGER, unlike the VQE chapter's
 * energy, which is made smaller. That sign is deliberate: Max-Cut is
 * maximised, and writing a second minimisation convention on top of it would
 * only cost a reader a translation step for no benefit.
 */

import { circuitOf, run, labelOf, allStates } from './registerMath.js'

export { labelOf }

/* ── The graphs ──────────────────────────────────────────── */

export const EDGE = { n: 2, edges: [[0, 1]] }
export const TRIANGLE = { n: 3, edges: [[0, 1], [1, 2], [0, 2]] }

/** The n-node ring (cycle) graph, used only by the plateau figure, where a family of growing instances is the point. */
export function ringGraph(n) {
  return { n, edges: Array.from({ length: n }, (_, i) => [i, (i + 1) % n]) }
}

/* ── Cost, as arithmetic on bitstrings ──────────────────────── */

export function bitsOf(index, n) {
  return Array.from({ length: n }, (_, q) => (index >> q) & 1)
}

/** How many edges a bitstring cuts: the two endpoints disagree. */
export function cutValue(index, graph) {
  const bits = bitsOf(index, graph.n)
  return graph.edges.reduce((total, [i, j]) => total + (bits[i] !== bits[j] ? 1 : 0), 0)
}

/** Every bitstring of the graph's register, with its cut value, in index order. */
export function costTable(graph) {
  const size = 2 ** graph.n
  return Array.from({ length: size }, (_, i) => ({ index: i, label: labelOf(i, graph.n), cut: cutValue(i, graph) }))
}

export const maxCut = (graph) => Math.max(...costTable(graph).map((r) => r.cut))

export const optimalBitstrings = (graph) => {
  const best = maxCut(graph)
  return costTable(graph).filter((r) => r.cut === best).map((r) => r.label)
}

/**
 * The search space against the answer, on rings from 3 to `nMax` nodes: 2^n
 * candidate bitstrings against a best cut that grows only linearly (n on an
 * even ring, n - 1 on an odd one, since an odd cycle always leaves one edge
 * uncut). Brute force checks the whole first column to be sure of the second.
 */
export function growthTable(nMax = 22) {
  return Array.from({ length: nMax - 2 }, (_, i) => {
    const n = i + 3
    return { n, space: 2 ** n, best: n % 2 === 0 ? n : n - 1 }
  })
}

/* ── The circuit, one layer at a time ───────────────────────── */

export const initSteps = (graph) => Array.from({ length: graph.n }, (_, q) => ['H', q, []])

/** exp(-i gamma C): one ZZ rotation per edge, via the standard CX / RZ / CX decomposition. */
export function costLayerSteps(graph, gamma) {
  const steps = []
  for (const [i, j] of graph.edges) {
    steps.push(['CX', j, [i]])
    steps.push(['RZ', j, [], 2 * gamma])
    steps.push(['CX', j, [i]])
  }
  return steps
}

/** exp(-i beta B): an X-rotation on every qubit, the standard transverse-field mixer. */
export const mixerLayerSteps = (graph, beta) => Array.from({ length: graph.n }, (_, q) => ['RX', q, [], 2 * beta])

/** p layers of cost then mixer, on top of the equal superposition. gammas and betas must have the same length. */
export function qaoaSteps(graph, gammas, betas) {
  const steps = [...initSteps(graph)]
  for (let layer = 0; layer < gammas.length; layer += 1) {
    steps.push(...costLayerSteps(graph, gammas[layer]))
    steps.push(...mixerLayerSteps(graph, betas[layer]))
  }
  return steps
}

export const qaoaRun = (graph, gammas, betas) => run(circuitOf(graph.n, qaoaSteps(graph, gammas, betas)))

/** The state after the superposition and one cost layer only, no mixer at all. Used to show that the cost layer alone leaves every probability unchanged. */
export const afterCostOnly = (graph, gamma) =>
  run(circuitOf(graph.n, [...initSteps(graph), ...costLayerSteps(graph, gamma)]))

/* ── Reading the circuit out ─────────────────────────────────── */

/** Every basis state with its probability and its cut value, in index order. */
export function probabilities(graph, gammas, betas) {
  const result = qaoaRun(graph, gammas, betas)
  return allStates(result, graph.n).map((s) => ({ ...s, cut: cutValue(s.index, graph) }))
}

/** F(beta, gamma, ...) = the expected cut value, the quantity the classical optimiser tries to raise. */
export const expectedCut = (graph, gammas, betas) =>
  probabilities(graph, gammas, betas).reduce((total, s) => total + s.prob * s.cut, 0)

/** The expected cut as a fraction of the best possible cut, from 0 to 1. */
export const approxRatio = (graph, gammas, betas) => expectedCut(graph, gammas, betas) / maxCut(graph)

/* ── The p = 1 landscape ─────────────────────────────────────── */

/**
 * F over a grid of (beta, gamma). Both angles are periodic; the QAOA p = 1
 * landscape on an unweighted graph repeats with period pi in gamma and
 * period pi/2 in beta, so scanning one period of each shows the whole
 * function.
 */
export function landscape(graph, resolution = 33) {
  const gammaMax = Math.PI
  const betaMax = Math.PI / 2
  const grid = []
  for (let bi = 0; bi < resolution; bi += 1) {
    const beta = (bi / (resolution - 1)) * betaMax
    const row = []
    for (let gi = 0; gi < resolution; gi += 1) {
      const gamma = (gi / (resolution - 1)) * gammaMax
      row.push(expectedCut(graph, [gamma], [beta]))
    }
    grid.push(row)
  }
  return { grid, resolution, gammaMax, betaMax }
}

/** The best point on a landscape grid, and its (beta, gamma). */
export function bestOnGrid({ grid, resolution, gammaMax, betaMax }) {
  let best = { value: -Infinity, bi: 0, gi: 0 }
  for (let bi = 0; bi < resolution; bi += 1) {
    for (let gi = 0; gi < resolution; gi += 1) {
      if (grid[bi][gi] > best.value) best = { value: grid[bi][gi], bi, gi }
    }
  }
  return {
    ...best,
    beta: (best.bi / (resolution - 1)) * betaMax,
    gamma: (best.gi / (resolution - 1)) * gammaMax,
  }
}

/* ── A small seeded generator, so every figure and every test draws the same run ── */
export function mulberry32(seed) {
  let a = seed >>> 0
  return function next() {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A coordinate-ascent search for good angles at depth p, with random
 * restarts. Each coordinate is swept on a fixed grid and set to its best
 * value with every other angle held fixed, and the sweep is repeated a few
 * times so later coordinates can correct earlier ones. This is an ordinary
 * classical optimiser standing in for the one QAOA actually pairs with a
 * quantum computer: nothing about it is quantum, which is the point part 6
 * makes about the outer loop.
 */
export function optimizeQaoa(graph, p, { restarts = 5, sweeps = 3, steps = 24, seed = 1, init = null } = {}) {
  const rng = mulberry32(seed)
  let best = null
  for (let r = 0; r < restarts; r += 1) {
    const useInit = init && r === 0
    const gammas = useInit ? [...init.gammas] : Array.from({ length: p }, () => rng() * Math.PI)
    const betas = useInit ? [...init.betas] : Array.from({ length: p }, () => rng() * (Math.PI / 2))
    for (let sweep = 0; sweep < sweeps; sweep += 1) {
      for (let layer = 0; layer < p; layer += 1) {
        gammas[layer] = sweepCoordinate(graph, gammas, betas, layer, 'gamma', steps)
        betas[layer] = sweepCoordinate(graph, gammas, betas, layer, 'beta', steps)
      }
    }
    const value = expectedCut(graph, gammas, betas)
    if (!best || value > best.value) best = { gammas: [...gammas], betas: [...betas], value }
  }
  return { ...best, ratio: best.value / maxCut(graph) }
}

function sweepCoordinate(graph, gammas, betas, layer, which, steps) {
  const max = which === 'gamma' ? Math.PI : Math.PI / 2
  const startX = which === 'gamma' ? gammas[layer] : betas[layer]
  // Seeded with the current value's own score, not -Infinity, so a sweep can
  // only ever match or improve on where it started. That is what lets
  // depthCurve below warm-start depth p from depth p-1's answer and get a
  // provably non-decreasing curve out of an otherwise heuristic optimiser.
  let bestValue = expectedCut(graph, gammas, betas)
  let bestX = startX
  for (let s = 0; s <= steps; s += 1) {
    const x = (s / steps) * max
    const g = which === 'gamma' ? gammas.map((v, i) => (i === layer ? x : v)) : gammas
    const b = which === 'beta' ? betas.map((v, i) => (i === layer ? x : v)) : betas
    const value = expectedCut(graph, g, b)
    if (value > bestValue) { bestValue = value; bestX = x }
  }
  return bestX
}

/**
 * The best approximation ratio reachable at each depth in `depths`, on
 * `graph`. Each depth is warm-started from the previous one's answer with an
 * extra all-zero layer appended, which is exactly the construction behind the
 * claim that more layers never hurt: an all-zero extra layer is the identity,
 * so the warm start alone already matches the previous depth's value, and the
 * coordinate ascent above only ever matches or improves on where it starts.
 * Computed once, at module load: it is deterministic and cheap at these sizes.
 */
export function depthCurve(graph, depths, options) {
  let previous = null
  return depths.map((p) => {
    const init = previous ? { gammas: [...previous.gammas, 0], betas: [...previous.betas, 0] } : null
    const result = optimizeQaoa(graph, p, { ...options, init })
    previous = result
    return { p, ...result }
  })
}

/* ── Sampling ─────────────────────────────────────────────────── */

/** One sampled bitstring, drawn from the exact QAOA output distribution. */
export function sampleOne(probs, rng) {
  const u = rng()
  let acc = 0
  for (const row of probs) {
    acc += row.prob
    if (u <= acc) return row
  }
  return probs[probs.length - 1]
}

/** `shots` samples, and the running best cut seen after each one. */
export function sampleSequence(graph, gammas, betas, shots, seed = 11) {
  const probs = probabilities(graph, gammas, betas)
  const rng = mulberry32(seed)
  let best = 0
  const trail = []
  for (let s = 1; s <= shots; s += 1) {
    const draw = sampleOne(probs, rng)
    best = Math.max(best, draw.cut)
    trail.push({ shot: s, label: draw.label, cut: draw.cut, best })
  }
  return trail
}

/* ── How hard the classical half gets, measured rather than asserted ── */

/**
 * Twelve independent single-restart searches at depth `p`, on `graph`, none
 * of them warm-started from a neighbouring depth the way `depthCurve` is.
 * Each one is an honest attempt at the classical optimisation QAOA actually
 * depends on: draw random angles, run coordinate ascent, stop.
 *
 * The spread between the best and worst of the twelve is the thing to read.
 * At p = 1 the landscape has one basin and every restart lands in it. As p
 * grows, the basins multiply and a fixed search budget increasingly lands in
 * the wrong one, which is what "harder to tune" means in practice: not that
 * a good answer stops existing, but that a bounded search stops reliably
 * finding it.
 */
export function restartSpread(graph, p, { restarts = 12, sweeps = 3, steps = 20, seed = 999 } = {}) {
  const rng = mulberry32(seed)
  const values = []
  for (let trial = 0; trial < restarts; trial += 1) {
    const runSeed = Math.floor(rng() * 1e6)
    const { value } = optimizeQaoa(graph, p, { restarts: 1, sweeps, steps, seed: runSeed })
    values.push(value)
  }
  const min = Math.min(...values)
  const max = Math.max(...values)
  return { p, values, min, max, spread: max - min, mean: values.reduce((t, v) => t + v, 0) / values.length }
}

export const restartSpreadCurve = (graph, depths, options) => depths.map((p) => restartSpread(graph, p, options))

/* ── The chapter's two running examples, computed once at module load ── */

/** Part 5's landscape example: the triangle's p = 1 answer. */
export const TRIANGLE_BEST = bestOnGrid(landscape(TRIANGLE, 65))

/** Parts 6 to 8's running example: the 6-node ring, which has real headroom left at p = 1. */
export const RING6 = ringGraph(6)
export const RING6_DEPTH_CURVE = depthCurve(RING6, [1, 2, 3, 4], { seed: 7 })
export const RING6_SPREAD_CURVE = restartSpreadCurve(RING6, [1, 2, 3, 4])

/* ── The claims table ─────────────────────────────────────────── */

export const CLAIMS = [
  {
    id: 'guaranteed',
    claim: 'QAOA is guaranteed to find the best cut.',
    holds: false,
    why: 'It returns a distribution over bitstrings whose expected cut value the classical optimiser tries to raise. Even with perfect angles, the optimum only gets extra amplitude, not certainty, and on the triangle graph no depth of QAOA reaches probability 1 on a single best cut, because more than one bitstring ties for the maximum.',
  },
  {
    id: 'cost-alone',
    claim: 'The cost layer by itself changes what you are likely to measure.',
    holds: false,
    why: 'The cost layer is a phase on each basis state and nothing else, so measuring right after it gives the same distribution as measuring the plain superposition. Every probability in the run comes from the interference the mixer creates afterward, which part 3 and part 4 show as two separate steps rather than one.',
  },
  {
    id: 'one-circuit',
    claim: 'Every term of the cost Hamiltonian can be read from a single circuit.',
    holds: true,
    why: 'Every term is a product of Z operators, all diagonal in the computational basis, so one measurement of the register in the standard basis gives every edge’s outcome at once. This is the opposite of VQE, where a non-commuting Hamiltonian forces one circuit per term.',
  },
  {
    id: 'more-layers',
    claim: 'More layers never make the best reachable answer worse.',
    holds: true,
    why: 'A depth-p circuit can always reproduce a depth-(p-1) one by setting the extra gamma and beta to zero, so the best expected cut at depth p is at least as good as at depth p-1. What gets worse with depth is finding those angles: the search space grows and a fixed-budget optimiser can still land on a worse point in practice.',
  },
  {
    id: 'easy-tuning',
    claim: 'Tuning beta and gamma is an easy classical problem.',
    holds: false,
    why: 'The p = 1 landscape already has more than one peak of equal height, from the symmetries of the mixer and the cost layer, and deeper circuits add more parameters and more local optima on top of that. The classical half of QAOA is ordinary but not trivial optimisation.',
  },
  {
    id: 'adiabatic-limit',
    claim: 'As p grows without bound, with optimal angles, QAOA approaches the exact optimum.',
    holds: true,
    why: 'A large-p QAOA schedule can approximate the adiabatic path from the mixer’s ground state to the cost Hamiltonian’s ground state, and the adiabatic theorem says that path reaches the true optimum arbitrarily closely if it is followed slowly enough. The catch is the word slowly: the p needed grows with the problem, and finding the angles gets harder exactly as fast.',
  },
  {
    id: 'advantage',
    claim: 'QAOA has demonstrated a real quantum advantage on a hard optimisation problem.',
    holds: false,
    why: 'Every instance run on hardware to date is small enough for classical methods to match or beat, often easily. QAOA’s case is the same as VQE’s: it is a shape of computation that fits near-term hardware, not a demonstrated speedup.',
  },
]
