// The numbers behind Q-Path chapter 16, finding a rhythm, and the Shor
// chapter of the cryptography track.
//
// A striped pattern is a list of N bars lit at every period-th position
// from an offset. The Fourier step turns it into peaks whose spacing is
// N divided by the period, wherever the stripe started. The amplitudes
// after a Fourier step are complex, which the course never shows: this
// module keeps the complex sum private and hands out only the chances,
// which is all a measurement ever shows.

import { orbit } from './quantum/shor'

export { orbit }

/** N equal bars lit at offset, offset + period, offset + 2 period, ... */
export function stripes(N, period, offset = 0) {
  const bars = new Array(N).fill(0)
  let lit = 0
  for (let x = offset % period; x < N; x += period) {
    bars[x] = 1
    lit++
  }
  return bars.map((b) => b / Math.sqrt(lit || 1))
}

/** The chance of each outcome after the Fourier step: |F_k|^2 / N. */
export function fourierPower(bars) {
  const N = bars.length
  const power = new Array(N).fill(0)
  for (let k = 0; k < N; k++) {
    let re = 0
    let im = 0
    for (let x = 0; x < N; x++) {
      if (bars[x] === 0) continue
      const angle = (2 * Math.PI * k * x) / N
      re += bars[x] * Math.cos(angle)
      im -= bars[x] * Math.sin(angle)
    }
    power[k] = (re * re + im * im) / N
  }
  return power
}

/** The outcomes that carry a chance above `floor`. */
export function peaks(power, floor = 0.01) {
  return power.map((p, k) => (p > floor ? k : -1)).filter((k) => k >= 0)
}

/** The spacing between neighbouring peaks (the smallest gap). */
export function peakSpacing(power, floor = 0.01) {
  const ks = peaks(power, floor)
  if (ks.length < 2) return null
  let gap = Infinity
  for (let i = 1; i < ks.length; i++) gap = Math.min(gap, ks[i] - ks[i - 1])
  return gap
}

/** The period from the spacing: N divided by it. */
export function spacingToPeriod(N, spacing) {
  return spacing ? Math.round(N / spacing) : null
}

/** One measurement of the Fourier outcome. */
export function sampleOutcome(power, random = Math.random) {
  let r = random()
  for (let k = 0; k < power.length; k++) {
    if (r < power[k]) return k
    r -= power[k]
  }
  return power.length - 1
}

/** Count `shots` measurements of the Fourier outcome. */
export function samplePower(power, shots, random = Math.random) {
  const counts = new Array(power.length).fill(0)
  for (let i = 0; i < shots; i++) counts[sampleOutcome(power, random)]++
  return counts
}

/** The period of the list a, a^2, a^3, ... mod N: how many steps until it repeats. */
export function periodOf(a, N) {
  const seen = orbit(a, N, N + 1)
  for (let r = 1; r < seen.length; r++) if (seen[r] === 1) return r
  return null
}

/** The factors the period gives, for the chapter's one worked case (15, 2). */
export function factorsFromPeriod(a, N, r) {
  if (r % 2 !== 0) return null
  const half = Math.pow(a, r / 2) % N
  const gcd = (x, y) => (y === 0 ? x : gcd(y, x % y))
  const f1 = gcd(half - 1, N)
  const f2 = gcd(half + 1, N)
  if (f1 === 1 || f1 === N || f2 === 1 || f2 === N) return null
  return [f1, f2].sort((x, y) => x - y)
}
