// Turn simulator output into *real* mathematics.
//
// The labs used to print amplitudes as `0.707` and `-0.707`, which is the one
// form the textbook never uses. A learner who has just read that H|0> is
// (|0> + |1>)/sqrt(2) should see exactly that written back, not its decimal
// shadow. Everything here recognises the small set of exact values a beginner
// circuit can actually produce — 1/sqrt(n), i, -1, e^{i pi k/n} — and falls
// back to a 3-decimal literal only when nothing matches.
//
// Output is LaTeX destined for <MathText raw />: it is already clean, so it
// must NOT go through the content-repair pass, which exists to fix hand-written
// lesson strings and would rewrite these fractions and matrices.

import { STATIC_MATRICES } from './gates.js'

const EPS = 1e-9
const NEGLIGIBLE = 1e-6
const PI = Math.PI

/** Accepts both simulator shapes: {real, imag} (results) and {re, im} (matrices). */
function toComplex(value) {
  return {
    re: Number(value?.real ?? value?.re ?? 0),
    im: Number(value?.imag ?? value?.im ?? 0),
  }
}

function magnitude(value) {
  return Math.hypot(value.re, value.im)
}

/** `1/sqrt(n)` for small n, `1/n` when the root is whole, else a decimal. */
export function magnitudeLatex(m) {
  if (Math.abs(m - 1) < EPS) return ''
  for (let n = 2; n <= 64; n += 1) {
    if (Math.abs(m - 1 / Math.sqrt(n)) < EPS) {
      const root = Math.sqrt(n)
      return Number.isInteger(root) ? `\\tfrac{1}{${root}}` : `\\tfrac{1}{\\sqrt{${n}}}`
    }
  }
  return m.toFixed(3)
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b)
}

/**
 * A unit-modulus phase, split into a leading sign and a multiplicative factor,
 * so `-i|1>` prints as a subtraction rather than as `+ (-i)|1>`.
 */
function phaseParts(angle) {
  let theta = angle % (2 * PI)
  if (theta <= -PI - EPS) theta += 2 * PI
  if (theta > PI + EPS) theta -= 2 * PI

  if (Math.abs(theta) < EPS) return { sign: '+', factor: '' }
  if (Math.abs(Math.abs(theta) - PI) < EPS) return { sign: '-', factor: '' }
  if (Math.abs(theta - PI / 2) < EPS) return { sign: '+', factor: 'i' }
  if (Math.abs(theta + PI / 2) < EPS) return { sign: '+', factor: '-i' }

  // e^{i k pi / n} for the denominators a beginner circuit can reach (T, S, RZ).
  const ratio = theta / PI
  for (const den of [4, 3, 6, 8, 12]) {
    const num = Math.round(ratio * den)
    if (Math.abs(ratio * den - num) > 1e-7 || num === 0) continue
    const divisor = Math.abs(gcd(Math.abs(num), den))
    const p = num / divisor
    const q = den / divisor
    const sign = p < 0 ? '-' : ''
    const top = Math.abs(p) === 1 ? '' : Math.abs(p)
    return { sign: '+', factor: `e^{${sign}${top}i\\pi/${q}}` }
  }

  return { sign: '+', factor: `e^{${theta.toFixed(2)}i}` }
}

/** One amplitude as a coefficient, with `common` already divided out. */
function coefficientParts(value, common) {
  const mag = magnitude(value) / (common || 1)
  const { sign, factor } = phaseParts(Math.atan2(value.im, value.re))
  const magTex = magnitudeLatex(mag)

  if (factor.startsWith('-')) return { sign: '-', body: `${magTex}${factor.slice(1)}` }
  return { sign, body: `${magTex}${factor}` }
}

function normalizeEntries(amplitudes) {
  return Object.entries(amplitudes || {})
    .map(([label, value]) => [label, toComplex(value)])
    .filter(([, value]) => magnitude(value) > NEGLIGIBLE)
    .sort(([a], [b]) => a.localeCompare(b))
}

/**
 * The right-hand side of |psi> = ..., with any shared magnitude pulled out in
 * front: `\tfrac{1}{\sqrt{2}}\left(\ket{0} + \ket{1}\right)`.
 *
 * Returns null for an empty/zero state so callers can skip the row entirely
 * rather than render `|psi> = `.
 */
export function stateLatex(amplitudes) {
  const entries = normalizeEntries(amplitudes)
  if (entries.length === 0) return null

  const magnitudes = entries.map(([, value]) => magnitude(value))
  const uniform = magnitudes.every(m => Math.abs(m - magnitudes[0]) < EPS)
  const factorOut = uniform && entries.length > 1 ? magnitudes[0] : 1
  const factorTex = uniform && entries.length > 1 ? magnitudeLatex(factorOut) : ''

  const body = entries
    .map(([label, value], index) => {
      const { sign, body: coefficient } = coefficientParts(value, factorOut)
      const term = `${coefficient}\\ket{${label}}`
      if (index === 0) return sign === '-' ? `-${term}` : term
      return ` ${sign} ${term}`
    })
    .join('')

  return factorTex ? `${factorTex}\\left(${body}\\right)` : body
}

/** A single amplitude as exact math: `\tfrac{1}{\sqrt{2}}`, `-i`, `e^{i\pi/4}`. */
export function amplitudeLatex(value) {
  const complex = toComplex(value)
  if (magnitude(complex) <= NEGLIGIBLE) return '0'
  const { sign, body } = coefficientParts(complex, 1)
  const text = body || '1'
  return sign === '-' ? `-${text}` : text
}

/** `|psi> = ...`, ready for <MathText raw />. */
export function stateEquationLatex(amplitudes, label = '\\psi') {
  const rhs = stateLatex(amplitudes)
  return rhs ? `\\ket{${label}} = ${rhs}` : null
}

/** A 2x2 (or 4x4) matrix, shared magnitude factored out the way a book writes it. */
export function matrixLatex(rows) {
  const cells = rows.map(row => row.map(toComplex))
  const nonZero = cells.flat().filter(value => magnitude(value) > NEGLIGIBLE)
  if (nonZero.length === 0) return null

  const magnitudes = nonZero.map(magnitude)
  const uniform = magnitudes.every(m => Math.abs(m - magnitudes[0]) < EPS)
  const factorOut = uniform ? magnitudes[0] : 1
  const factorTex = uniform ? magnitudeLatex(factorOut) : ''

  const body = cells
    .map(row => row
      .map(value => {
        if (magnitude(value) <= NEGLIGIBLE) return '0'
        const { sign, body: coefficient } = coefficientParts(value, factorOut)
        const text = coefficient || '1'
        return sign === '-' ? `-${text}` : text
      })
      .join(' & '))
    .join(' \\\\ ')

  return `${factorTex}\\begin{pmatrix} ${body} \\end{pmatrix}`
}

/** The matrix of a named gate, or null for gates without a static one. */
export function gateMatrixLatex(type) {
  const rows = STATIC_MATRICES[type]
  return rows ? matrixLatex(rows) : null
}
