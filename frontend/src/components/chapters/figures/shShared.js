/** Number formatting for the Shannon Entropy figures and lab (Sh...). */

/** A value in bits to `d` places; an infinite value prints as ∞. */
export const bits = (v, d = 3) => (v === Infinity ? '∞' : (Math.abs(v) < 5e-10 ? 0 : v).toFixed(d))

/** A probability to two places. */
export const prob = (p) => p.toFixed(2)
