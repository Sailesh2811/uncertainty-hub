/**
 * Data the Linear Programming figures (Lp*.jsx) and the SimplexLab share:
 * the named problems and how to describe one.
 */
import { FACTORY, DIET, INFEASIBLE, UNBOUNDED, TIED, BEALE } from '../../../lib/optimisation/linear.js'

/** The two-variable problems a reader can pick, with the window to draw them in. */
export const PROBLEMS = {
  factory: { label: 'Factory', lp: FACTORY, box: [7, 10] },
  diet: { label: 'Diet', lp: DIET, box: [7, 6] },
  tied: { label: 'Tied profit', lp: TIED, box: [7, 10] },
  unbounded: { label: 'Unbounded', lp: UNBOUNDED, box: [8, 8] },
  infeasible: { label: 'Infeasible', lp: INFEASIBLE, box: [6, 6] },
}

export { BEALE }

const REL = { '<=': '≤', '>=': '≥', '=': '=' }

/** "3x1 + 2x2 ≤ 18", with real minus signs. */
export function rowText(coeffs, rel, rhs, names = ['x1', 'x2']) {
  const terms = []
  coeffs.forEach((a, j) => {
    if (a === 0) return
    const mag = Math.abs(a)
    const body = `${mag === 1 ? '' : mag}${names[j]}`
    if (!terms.length) terms.push(a < 0 ? `−${body}` : body)
    else terms.push(a < 0 ? `− ${body}` : `+ ${body}`)
  })
  return `${terms.join(' ') || '0'} ${REL[rel]} ${rhs}`
}

/** "max Z = 3x1 + 5x2" */
export function objectiveText(lp) {
  return `${lp.sense} Z = ${rowText(lp.c, '<=', 0, lp.names).replace(/ ≤ 0$/, '')}`
}

/** Whole numbers plainly, fractions as fractions, other values to 2 places. */
export function num(v) {
  if (v === Infinity) return '∞'
  const s = typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(2)) : String(v)
  return s.replace(/^-/, '−')
}
