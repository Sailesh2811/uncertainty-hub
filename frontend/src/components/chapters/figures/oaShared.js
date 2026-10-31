/**
 * Shared helpers for the Optimisation in Practice figures (Oa...) and the
 * OptimisationCaseLab: number formatting and the chip option lists, so a
 * figure, the lab and the chapter text print a value the same way.
 */
import {
  PENALTIES, TSP_PENALTIES, FIXED_SCALES, CARD, tspExact, distances, cities, capacityExact, annealTsp,
  qaoaRun, annealPortfolio, randomFeasibleChance,
} from '../../../lib/optimisation/applications.js'

/** A number with a real minus sign. */
export const num = (v, d = 2) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`
/** A fraction as a percentage. */
export const pct = (v, d = 1) => `${num(100 * v, d)}%`
/** Whole numbers with thousands separators. */
export const int = (v) => Math.round(v).toLocaleString('en-US')

export const Q_CHOICES = [1, 2.5, 5, 10].map((v) => ({ value: v, label: `q = ${v}` }))
export const LAM_CHOICES = PENALTIES.map((v) => ({ value: v, label: `λ = ${v}` }))
export const A_CHOICES = TSP_PENALTIES.map((v) => ({ value: v, label: `A = ${v}` }))
export const SCALE_CHOICES = FIXED_SCALES.map((v) => ({ value: v, label: `× ${v}` }))
export const CITY_CHOICES = [5, 6].map((v) => ({ value: v, label: `${v} cities` }))
export const SEED_CHOICES = [1, 2, 3].map((v) => ({ value: v, label: `seed ${v}` }))

function factorial(n) { let f = 1; for (let i = 2; i <= n; i += 1) f *= i; return f }

/** The search spaces Fig. 1 compares. */
export function spaces() {
  return [
    { label: 'Baskets, 2 of 5', count: 10 },
    { label: 'Tours, 5 cities', count: tspExact(distances(cities(5, 1))).distinct },
    { label: 'Tours, 6 cities', count: tspExact(distances(cities(6, 1))).distinct },
    { label: 'Capacity plans', count: capacityExact(1).candidates },
    { label: 'Tours, 20 cities', count: factorial(19) / 2 },
  ]
}

/** 40 annealing runs on the five-city TSP QUBO (seed 1) at each penalty weight. */
export function tspPenaltyRows(runs = 40) {
  const D = distances(cities(5, 1))
  return TSP_PENALTIES.map((A) => ({ A, ...annealTsp(D, A, runs, 1) }))
}

/** Chance per sample of the optimal basket, solver by solver, at penalty lam. */
export function solverRows(lam) {
  const sa = annealPortfolio(lam, 100, 1)
  const rows = [
    { label: 'Random valid basket', p: randomFeasibleChance(5, CARD.B), ratio: null, quantum: false },
    { label: 'One annealing run', p: sa.hits / sa.runs, ratio: null, quantum: false },
  ]
  for (const [mixer, name] of [['x', 'X'], ['xy', 'XY']]) {
    for (const p of [1, 2]) {
      const r = qaoaRun(lam, p, mixer)
      rows.push({ label: `QAOA ${name}, p = ${p}`, p: r.pBest, ratio: r.ratio, valid: r.feasible, quantum: true })
    }
  }
  return rows
}
