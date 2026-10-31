/**
 * Helpers the RSA and the Quantum Threat figures (Rs*.jsx) and RsaLab share.
 */

/** A whole number with thousands separators, BigInt or Number. */
export const grouped = (v) => BigInt(v).toLocaleString('en-US')

/** A power of two written in words-and-digits for a readout: "2 to the 116.9". */
export const pow2 = (log2) => `2 to the ${log2.toFixed(1)}`

/** Years in readable form. */
export function yearsText(y) {
  if (y < 1 / 365) return `${(y * 365 * 24).toFixed(1)} hours`
  if (y < 1) return `${(y * 12).toFixed(1)} months`
  if (y < 1e6) return `${Math.round(y).toLocaleString('en-US')} years`
  const e = Math.floor(Math.log10(y))
  return `${(y / 10 ** e).toFixed(1)} × 10${superscript(e)} years`
}

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
export const superscript = (n) => String(n).split('').map((c) => SUP[c]).join('')

/** Why a Shor run on one base did or did not give the factors. */
export const REASONS = {
  ok: 'The order is even and a to the r/2 is not −1, so the gcds give the factors.',
  'odd-order': 'The order is odd, so a to the r/2 is not a whole power. Try another a.',
  'minus-one': 'a to the r/2 is −1 mod N, so the gcds give only 1 and N. Try another a.',
  lucky: 'a already shares a factor with N, so gcd(a, N) is a factor with no quantum step at all.',
  trivial: 'The gcds give only 1 and N. Try another a.',
}

/** Small primes the key builders offer. */
export const SMALL_PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103]

/** The moduli the attack figures and the lab factor. */
export const TARGETS = [
  { N: 3233, label: '3233 = 61 × 53' },
  { N: 10403, label: '10403 = 101 × 103' },
  { N: 1000036000099, label: '1,000,036,000,099' },
]
