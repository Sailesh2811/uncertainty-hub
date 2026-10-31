/**
 * Shared number formatting for the Postulates figures (Pd...) and lab.
 * Real minus signs, and complex numbers written as a + bi.
 */

/** A real number with a true minus sign; tiny values print as 0. */
export function f(v, d = 3) {
  if (!Number.isFinite(v)) return '·'
  const r = Math.abs(v) < 0.5 * 10 ** -d ? 0 : v
  return `${r < 0 ? '−' : ''}${Math.abs(r).toFixed(d)}`
}

/** A complex number { re, im } as "a", "bi" or "a + bi". */
export function fc(z, d = 3) {
  const tiny = 0.5 * 10 ** -d
  const re = Math.abs(z.re) < tiny ? 0 : z.re
  const im = Math.abs(z.im) < tiny ? 0 : z.im
  if (im === 0) return f(re, d)
  const imPart = `${Math.abs(im).toFixed(d)}i`
  if (re === 0) return `${im < 0 ? '−' : ''}${imPart}`
  return `${f(re, d)} ${im < 0 ? '−' : '+'} ${imPart}`
}

/** A vector as (a, b, …). */
export const fv = (v, d = 3) => `(${v.map((z) => fc(z, d)).join(', ')})`
