import { sci } from './mtShared.js'

/**
 * Number formatting for the Quantising the Field figures (Fq...) and the
 * field modes lab: three significant figures written plainly between 0.01
 * and 10,000, and as a power of ten (with superscript digits) outside that,
 * so 0.555 V/m and 13.0 Pa read as they are said and 2.05 × 10⁻⁴ V/m does
 * not turn into a row of zeros.
 */
export function fqNum(v) {
  if (!Number.isFinite(v) || v === 0) return '0'
  const a = Math.abs(v)
  if (a >= 1000 && a < 1e4) return Math.round(v).toLocaleString('en-US')
  if (a >= 0.01 && a < 1000) return v.toPrecision(3)
  return sci(v)
}
