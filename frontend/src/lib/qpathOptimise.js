// The numbers behind the Q-Path track "Optimisation and finance", kept apart
// from the widgets so a test can hold them. Nothing here is new physics:
// every number comes from lib/quantum/adiabatic.js (the piles game and the
// blend), lib/quantum/qaoa.js (Max-Cut on the four-corner square) and
// lib/quantum/portfolio.js (the four-asset basket). This module is the
// bridge between those tables and the Q-Path figures.
//
// Pattern order. The lib/quantum tables index little-endian (bit i of the
// index is qubit i); Q-Path reads a pattern string first qubit first and
// indexes it as parseInt(pattern, 2). Every bridge goes through the
// pattern string: table[k] is shown under the key bitsOf(k, n), and
// toQpathOrder lays a little-endian table out in patternsN order. So the
// piles pattern 011 (the 3 and the 4 move to pile B) scores 0, and 101
// scores 4.

import { bitsOf, evolve, minimumGap, partitionCosts, qubitProblem, scheduleKnots, spectrum, transverseField } from './quantum/adiabatic'
import {
  circuitFidelity,
  cutTable,
  expectedCut,
  landscape,
  nelderMead,
  noisyExpectedCut,
  optimiseDepths,
  qaoaProbs,
  qaoaState,
  routingCost,
  sampleShots,
  singleQubitCount,
} from './quantum/qaoa'
import { bruteForce, energy, greedy, marketOf, mulberry32, stats } from './quantum/portfolio'
import { patternsN } from './qpathMany'

const RAD = Math.PI / 180

/* ── The bridge ──────────────────────────────────────────── */

/** The little-endian index of a Q-Path pattern string (first qubit first). */
export const littleIndex = (pattern) => parseInt(pattern.split('').reverse().join(''), 2)

/** A little-endian table laid out in Q-Path order (patternsN). */
export function toQpathOrder(table, n) {
  const out = new Array(2 ** n).fill(0)
  for (let k = 0; k < table.length; k++) out[parseInt(bitsOf(k, n), 2)] = table[k]
  return out
}

/** A Q-Path-ordered state laid out little-endian, for the lib/quantum engines. */
export function toLittleOrder(state, n) {
  const out = new Array(2 ** n).fill(0)
  for (const p of patternsN(n)) out[littleIndex(p)] = state[parseInt(p, 2)]
  return out
}

/** A number with a real minus sign, for printing. */
export const signed = (x, digits = 2) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(digits)}`

/* ── The piles game (chapters 1 to 3, and 5) ─────────────── */

export const PILE_NUMBERS = [5, 2, 3, 4]
export const PILE_COSTS = partitionCosts(PILE_NUMBERS)
export const DECISIONS = PILE_NUMBERS.slice(1)
export const N_PILES = DECISIONS.length

/** The score of a pattern of the piles game: 1 means pile B holds that number. */
export const scoreOf = (pattern) => PILE_COSTS[littleIndex(pattern)]

/** Every pattern of the piles game with its score, in Q-Path order. */
export const pileScores = () => patternsN(N_PILES).map((p) => ({ key: p, value: scoreOf(p) }))

/** The pattern that scores 0. */
export const PILE_ANSWER = pileScores().find((it) => it.value === 0).key

/** The patterns one change away from `pattern`. */
export const neighboursOf = (pattern) => pattern.split('').map((b, i) => pattern.slice(0, i) + (b === '0' ? '1' : '0') + pattern.slice(i + 1))

/** The best single change, or null when every change scores higher. */
export function bestChange(pattern) {
  const here = scoreOf(pattern)
  let best = null
  for (const q of neighboursOf(pattern)) if (scoreOf(q) < here && (best === null || scoreOf(q) < scoreOf(best))) best = q
  return best
}

/** The sum of one pile: the 5 is always in pile A. */
export const pileSum = (pattern, side) =>
  PILE_NUMBERS[0] * (side === 'A' ? 1 : 0) + DECISIONS.reduce((s, a, i) => s + ((pattern[i] === '1') === (side === 'B') ? a : 0), 0)

/* ── Chapter 1: terrain and doubling ─────────────────────── */

export const TERRAIN = [9, 7, 5, 4, 5, 7, 8, 6, 3, 1, 0, 2]

export function timeToList(decisions, perSecond = 1e9) {
  const seconds = 2 ** decisions / perSecond
  if (seconds < 1) return 'under a second'
  if (seconds < 90) return `${Math.round(seconds)} seconds`
  if (seconds < 90 * 60) return `${Math.round(seconds / 60)} minutes`
  if (seconds < 36 * 3600) return `${Math.round(seconds / 3600)} hours`
  if (seconds < 400 * 86400) return `${Math.round(seconds / 86400)} days`
  const years = seconds / (365.25 * 86400)
  return `${Math.round(years).toLocaleString('en-US')} years`
}

export const patternCount = (decisions) => (2n ** BigInt(decisions)).toLocaleString('en-US')

/* ── Chapter 3: the blend ────────────────────────────────── */

/** The piles game as a blend problem, energies scaled by a tenth. */
export const PILES = qubitProblem(N_PILES, PILE_COSTS, 1 / 10)

/** The easy score −(X on each qubit) of a Q-Path-ordered real state. */
export function easyScore(state) {
  const A = transverseField(N_PILES)
  const v = toLittleOrder(state, N_PILES)
  let e = 0
  for (let i = 0; i < v.length; i++) for (let j = 0; j < v.length; j++) e += v[i] * A[i][j] * v[j]
  return e
}

const cache = new Map()
const once = (key, f) => {
  if (!cache.has(key)) cache.set(key, f())
  return cache.get(key)
}

/** The spectrum of the blend on `points` grid values of s. */
export const pilesSpectrum = (points) => once(`sp${points}`, () => spectrum(PILES, points))

/** The narrowest gap between the two lowest levels: { gap, s }. */
export const narrowest = () => once('gap', () => minimumGap(PILES))

/** The chances of the lowest state of the blend at grid point k of 21, Q-Path order. */
export function blendChances(k) {
  const g = pilesSpectrum(21).ground[k]
  return toQpathOrder(g.map((x) => x * x), N_PILES)
}

export const RUN_TIMES = [0.5, 1, 2, 4, 8, 16, 32]

/** The chances after one run of time T on a schedule, in Q-Path order. */
export function runChances(T, kind = 'linear') {
  return once(`run${T}${kind}`, () => {
    const knots = scheduleKnots(pilesSpectrum(201).gap, T, kind)
    const { re, im } = evolve(PILES, knots)
    return toQpathOrder(re.map((r, i) => r * r + im[i] * im[i]), N_PILES)
  })
}

/** The share of the run time used by each grid value of s (101 points). */
export function scheduleShares(kind) {
  const knots = scheduleKnots(pilesSpectrum(101).gap, 1, kind)
  return knots.map((k) => k.t)
}

/* ── Chapter 4: Max-Cut on the square ────────────────────── */

export const SQUARE = { n: 4, edges: [[0, 1], [1, 2], [2, 3], [3, 0]] }
export const SQUARE_CUTS = cutTable(SQUARE.n, SQUARE.edges)
const E = SQUARE.edges.length

/** The score of a colouring: the edges whose two corners share a colour. */
export const squareScore = (pattern) => E - SQUARE_CUTS[littleIndex(pattern)]
export const SQUARE_PATTERNS = patternsN(SQUARE.n)
export const SQUARE_ANSWERS = SQUARE_PATTERNS.filter((p) => squareScore(p) === 0)

/** The chances of every colouring after the given turns (degrees), Q-Path order. */
export function qaoaChances(gammasDeg, betasDeg) {
  const probs = qaoaProbs(SQUARE.n, SQUARE.edges, gammasDeg.map((g) => g * RAD), betasDeg.map((b) => b * RAD), SQUARE_CUTS)
  return toQpathOrder(Array.from(probs), SQUARE.n)
}

/** The chance of an answer in a Q-Path-ordered list of chances. */
export const answerChance = (chances) => SQUARE_ANSWERS.reduce((s, p) => s + chances[parseInt(p, 2)], 0)

/** The dial of one colouring after the score turn alone, in degrees [0, 360). */
export function dialAfterScoreTurn(pattern, gammaDeg) {
  const { re, im } = qaoaState(SQUARE.n, SQUARE.edges, [gammaDeg * RAD], [0], SQUARE_CUTS)
  const k = littleIndex(pattern)
  const deg = Math.atan2(im[k], re[k]) / RAD
  return ((Math.round(deg * 1e6) / 1e6) % 360 + 360) % 360
}

/** The average score (edges not cut) after one round at angles in degrees. */
export const averageScore = (gammaDeg, betaDeg) => E - expectedCut(SQUARE.n, SQUARE.edges, [gammaDeg * RAD], [betaDeg * RAD], SQUARE_CUTS)

/** The one-round landscape as average scores: rows are beta, columns gamma. */
export const LANDSCAPE = { cols: 36, rows: 24 }
export const scoreLandscape = () =>
  once('landscape', () => {
    const ls = landscape(SQUARE.n, SQUARE.edges, LANDSCAPE.cols, LANDSCAPE.rows)
    return { grid: ls.grid.map((row) => row.map((v) => E - v)), best: E - ls.best.value, worst: E - ls.min }
  })

/** The grid cell holding an angle pair in degrees. */
export function cellOf(gammaDeg, betaDeg) {
  const col = Math.min(LANDSCAPE.cols - 1, Math.max(0, Math.floor((gammaDeg / 180) * LANDSCAPE.cols)))
  const row = Math.min(LANDSCAPE.rows - 1, Math.max(0, Math.floor((betaDeg / 90) * LANDSCAPE.rows)))
  return { col, row }
}

/** Nelder-Mead from `start` (radians), with every point it tried, in degrees. */
export const TUNE_START = [0.3, 0.3]
export function tune(start = TUNE_START) {
  return once(`tune${start}`, () => {
    const path = []
    const f = ([g, b]) => {
      path.push({ gamma: g / RAD, beta: b / RAD })
      return expectedCut(SQUARE.n, SQUARE.edges, [g], [b], SQUARE_CUTS)
    }
    const r = nelderMead(f, start)
    return { gamma: r.x[0] / RAD, beta: r.x[1] / RAD, score: E - r.value, evals: r.evals, path }
  })
}

/** Rounds one and two, tuned (seeded so the run is repeatable). */
export const tunedDepths = () =>
  once('depths', () =>
    optimiseDepths(SQUARE.n, SQUARE.edges, 2, { rng: mulberry32(3) }).map((d) => ({
      p: d.p,
      gammas: d.gammas.map((g) => g / RAD),
      betas: d.betas.map((b) => b / RAD),
      score: E - d.value,
      evals: d.evals,
    })),
  )

/* ── Chapter 5: race, noise, basket ──────────────────────── */

/** Shots of one round at the best angles: how many land on an answer. */
export function shotsAtBest(shots, random = Math.random) {
  const d = tunedDepths()[0]
  const probs = qaoaProbs(SQUARE.n, SQUARE.edges, d.gammas.map((g) => g * RAD), d.betas.map((b) => b * RAD), SQUARE_CUTS)
  const r = sampleShots({ n: SQUARE.n, probs, cuts: SQUARE_CUTS, shots, maxCutValue: E, nEdges: E }, random)
  return Math.round(r.hitRate * shots)
}

export const NOISE_STEPS = [0, 0.01, 0.02, 0.03, 0.04, 0.05]

/** Two-qubit gate counts of one and two rounds on a ring of qubits. */
export const gatesFor = (p) => ({ cx: routingCost(SQUARE.n, SQUARE.edges, p, 'ring').cx, oneQ: singleQubitCount(SQUARE.n, SQUARE.edges, p) })

/** The average score of one and two tuned rounds when each two-qubit gate fails with eps2. */
export function noisyScores(eps2) {
  const [one, two] = tunedDepths()
  const at = (d) => {
    const { cx, oneQ } = gatesFor(d.p)
    return E - noisyExpectedCut(E - d.score, E, circuitFidelity(cx, oneQ, eps2))
  }
  return { one: at(one), two: at(two) }
}

/** Random guessing: half the edges cut on average. */
export const GUESS_SCORE = E / 2

export const BASKET_INDICES = [0, 1, 3, 4]
export const BASKET_MARKET = marketOf(BASKET_INDICES)
export const BASKET_PARAMS = { q: 2, lam: 0.05, B: 2 }
export const ASSETS = BASKET_MARKET.names

/** The score of a basket, a pattern string with asset 0 first (1 is held). */
export const basketScore = (pattern) => energy(littleIndex(pattern), BASKET_MARKET, BASKET_PARAMS)
export const basketStats = (pattern) => stats(littleIndex(pattern), BASKET_MARKET)

const asPattern = (k) => bitsOf(k, ASSETS.length)
export const greedyBasket = () => asPattern(greedy(BASKET_MARKET, BASKET_PARAMS))
export const bestBasket = () => asPattern(bruteForce(BASKET_MARKET, BASKET_PARAMS).bestFeasible)
export const basketNames = (pattern) => ASSETS.filter((_, i) => pattern[i] === '1')

/** A random pattern of the piles game, for a restart. */
export const randomPattern = (random = Math.random) => patternsN(N_PILES)[Math.floor(random() * 2 ** N_PILES)]
