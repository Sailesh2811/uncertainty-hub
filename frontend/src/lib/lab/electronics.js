/**
 * Electronics for the Lab: the teaching module behind the first lesson of
 * QTM 06 Quantum Technology Lab 1 (AICTE: "Digital electronics: adders,
 * encoders, flip-flops and shift registers; Analog electronics: RLC filters
 * and Q factor, diode circuits, op amps").
 *
 * Small and self-contained. Bits are 0 or 1. Multi-bit numbers are arrays
 * least significant bit first, so index i is worth 2^i. SI units throughout:
 * ohms, henries, farads, hertz, volts, amperes.
 *
 * The bench readings are seeded: a reading is the true value times
 * (1 + relative noise × a standard normal number), drawn from seededRng in
 * lib/quantum/densityMatrix.js, so the same seed gives the same readings
 * table and the guided steps can quote it.
 *
 * Every number the chapter, the lab and the quiz quote comes from here, and
 * ElectronicsChapter.test.jsx / ElectronicsBenchLab.test.jsx pin them.
 */
import { seededRng } from '../quantum/densityMatrix.js'

export const KB = 1.380649e-23
export const QE = 1.602176634e-19

// ── logic ───────────────────────────────────────────────────────────────────

export const GATES = {
  AND: (a, b) => a & b,
  OR: (a, b) => a | b,
  XOR: (a, b) => a ^ b,
  NAND: (a, b) => 1 - (a & b),
  NOR: (a, b) => 1 - (a | b),
  NOT: (a) => 1 - a,
}

/** Every input row of an n-input function, with its output. */
export function truthTable(fn, n = 2) {
  const rows = []
  for (let k = 0; k < 2 ** n; k += 1) {
    const ins = Array.from({ length: n }, (_, i) => (k >> (n - 1 - i)) & 1)
    rows.push({ ins, out: fn(...ins) })
  }
  return rows
}

/** Half adder: one XOR for the sum, one AND for the carry. */
export const halfAdder = (a, b) => ({ sum: a ^ b, carry: a & b })

/** Full adder from two half adders and an OR: 2 XOR, 2 AND, 1 OR. */
export function fullAdder(a, b, cin) {
  const h1 = halfAdder(a, b)
  const h2 = halfAdder(h1.sum, cin)
  return { sum: h2.sum, carry: h1.carry | h2.carry }
}

/** Gates in a ripple adder of n bits: a half adder (2) then n − 1 full adders (5 each). */
export const rippleGateCount = (n) => 2 + 5 * (n - 1)

/**
 * Add two n-bit numbers (arrays, LSB first) with a half adder on bit 0 and
 * full adders above it. Returns the sum bits, the final carry, the value,
 * and the carry into each stage.
 */
export function rippleAdd(aBits, bBits) {
  const n = Math.max(aBits.length, bBits.length)
  const sum = []
  const carries = [0]
  let c = 0
  for (let i = 0; i < n; i += 1) {
    const a = aBits[i] || 0
    const b = bBits[i] || 0
    const r = i === 0 ? halfAdder(a, b) : fullAdder(a, b, c)
    sum.push(r.sum)
    c = r.carry
    carries.push(c)
  }
  return { sum, carry: c, value: toNumber([...sum, c]), carries }
}

export const toBits = (v, n) => Array.from({ length: n }, (_, i) => (v >> i) & 1)
export const toNumber = (bits) => bits.reduce((s, b, i) => s + b * 2 ** i, 0)
/** Bits written most significant first, as a person reads them: [1, 0, 1] LSB first is "101". */
export const bitString = (bits) => [...bits].reverse().join('')

/**
 * 4-to-2 priority encoder. `ins` is [I0, I1, I2, I3]. The output is the index
 * of the highest active input as two bits (LSB first), and `valid` says
 * whether any input was active.
 */
export function priorityEncoder4(ins) {
  for (let i = 3; i >= 0; i -= 1) if (ins[i]) return { code: toBits(i, 2), index: i, valid: 1 }
  return { code: [0, 0], index: null, valid: 0 }
}

/** 2-to-4 decoder: a one-hot output [Y0, Y1, Y2, Y3] for the 2-bit input (LSB first). */
export function decoder2to4(code) {
  const k = toNumber(code)
  return [0, 1, 2, 3].map((i) => (i === k ? 1 : 0))
}

/**
 * SR latch from two cross-coupled NOR gates, settled. S = R = 1 is the
 * forbidden input: both outputs go to 0 and the next state is undefined.
 */
export function srLatch(s, r, q) {
  if (s && r) return { q: 0, qBar: 0, invalid: true }
  if (s) return { q: 1, qBar: 0, invalid: false }
  if (r) return { q: 0, qBar: 1, invalid: false }
  return { q, qBar: 1 - q, invalid: false }
}

/** A D flip-flop on a rising clock edge: Q takes the value of D. */
export const dFlipFlop = (d) => d

/**
 * A serial-in shift register of `width` D flip-flops. On each clock the
 * input enters Q0 and every bit moves one place up. Returns the state
 * [Q0, Q1, ...] after each clock, starting from `initial`.
 */
export function shiftRegister(inputs, width = 4, initial = null) {
  let q = initial ? [...initial] : Array(width).fill(0)
  const states = [q]
  for (const d of inputs) {
    q = [dFlipFlop(d), ...q.slice(0, width - 1)]
    states.push(q)
  }
  return states
}

/** Clock ticks in a duration: a 250 MHz FPGA clock ticks every 4 ns. */
export const ticks = (durationS, clockHz) => durationS * clockHz

// ── RLC and RC circuits ─────────────────────────────────────────────────────

/** Resonant frequency 1/(2π√(LC)). */
export const resonance = (L, C) => 1 / (2 * Math.PI * Math.sqrt(L * C))

/** Q of a series RLC: (1/R)√(L/C). */
export const seriesQ = (R, L, C) => Math.sqrt(L / C) / R

/** Q of a parallel RLC: R√(C/L). */
export const parallelQ = (R, L, C) => R * Math.sqrt(C / L)

/** Full width between the half-power points: f0/Q. */
export const bandwidth = (f0, Q) => f0 / Q

/** Impedance of a series RLC at f: R + i(ωL − 1/ωC). */
export function seriesImpedance(R, L, C, f) {
  const w = 2 * Math.PI * f
  const im = w * L - 1 / (w * C)
  return { re: R, im, mag: Math.hypot(R, im), phaseDeg: (Math.atan2(im, R) * 180) / Math.PI }
}

/**
 * The series RLC as a band-pass filter: the voltage across R over the drive
 * voltage, R/|Z|. It is 1 at f0 and 1/√2 at the half-power points.
 */
export function rlcResponse(R, L, C, f) {
  const z = seriesImpedance(R, L, C, f)
  return { gain: R / z.mag, phaseDeg: -z.phaseDeg }
}

/** The same response from f0 and Q alone: 1/√(1 + Q²(f/f0 − f0/f)²). */
export const lorentzGain = (f, f0, Q) => 1 / Math.sqrt(1 + Q * Q * (f / f0 - f0 / f) ** 2)

/** First-order RC low-pass: corner 1/(2πRC). */
export const rcCorner = (R, C) => 1 / (2 * Math.PI * R * C)

/** RC low-pass response at f: |H| = 1/√(1 + (f/fc)²), phase −atan(f/fc). */
export function rcLowPass(f, fc) {
  const x = f / fc
  return { gain: 1 / Math.sqrt(1 + x * x), phaseDeg: (-Math.atan(x) * 180) / Math.PI }
}

/** Voltage ratio in decibels: 20 log10. */
export const dB = (ratio) => 20 * Math.log10(ratio)

// ── diodes ──────────────────────────────────────────────────────────────────

/** Thermal voltage kT/e: 25.85 mV at 300 K. */
export const thermalVoltage = (tK = 300) => (KB * tK) / QE

/** Shockley diode current Is(e^(V/nVT) − 1). */
export const diodeCurrent = (v, { is = 1e-14, n = 1, tK = 300 } = {}) => is * (Math.exp(v / (n * thermalVoltage(tK))) - 1)

/** The forward voltage that carries current i. */
export const diodeVoltage = (i, { is = 1e-14, n = 1, tK = 300 } = {}) => n * thermalVoltage(tK) * Math.log(i / is + 1)

/** Extra forward voltage per tenfold current: nVT ln 10, about 59.5 mV at 300 K. */
export const voltsPerDecade = ({ n = 1, tK = 300 } = {}) => n * thermalVoltage(tK) * Math.LN10

/**
 * A half-wave rectifier with a reservoir capacitor: peak output vPeak − vDrop,
 * and ripple about I/(fC) with I = vOut/R, valid when the ripple is small.
 */
export function rectifier({ vPeak, vDrop = 0.7, freq, rLoad, c }) {
  const vOut = vPeak - vDrop
  const iLoad = vOut / rLoad
  const ripple = iLoad / (freq * c)
  return { vOut, iLoad, ripple, vMin: vOut - ripple }
}

/**
 * The rectifier's output over time, for a figure: the capacitor follows the
 * input while the diode conducts and decays as e^(−t/RC) while it does not.
 */
export function rectifierTrace({ vPeak, vDrop = 0.7, freq, rLoad, c }, cycles = 3, n = 600) {
  const T = cycles / freq
  const dt = T / n
  const out = []
  let v = 0
  for (let k = 0; k <= n; k += 1) {
    const t = k * dt
    const vin = vPeak * Math.sin(2 * Math.PI * freq * t)
    v *= Math.exp(-dt / (rLoad * c))
    if (vin - vDrop > v) v = vin - vDrop
    out.push({ t, vin, vout: v })
  }
  return out
}

// ── op amps ─────────────────────────────────────────────────────────────────

/** Inverting amplifier: −Rf/Rin. */
export const invertingGain = (rf, rin) => -rf / rin

/** Non-inverting amplifier: 1 + Rf/Rg. */
export const nonInvertingGain = (rf, rg) => 1 + rf / rg

/** Noise gain 1 + Rf/Rin: what the gain-bandwidth product is divided by. */
export const noiseGain = (rf, rin) => 1 + rf / rin

/** Closed-loop −3 dB bandwidth of a single-pole op amp: GBW over the noise gain. */
export const closedLoopBandwidth = (gbw, rf, rin) => gbw / noiseGain(rf, rin)

/** Closed-loop gain magnitude at f with a single pole at fb. */
export const gainAt = (g0, f, fb) => Math.abs(g0) / Math.sqrt(1 + (f / fb) ** 2)

/** Transimpedance amplifier: Vout = −I Rf. */
export const tiaOutput = (current, rf) => -current * rf

/** A TIA's bandwidth with photodiode capacitance Cd: about √(GBW/(2π Rf Cd)). */
export const tiaBandwidth = (gbw, rf, cd) => Math.sqrt(gbw / (2 * Math.PI * rf * cd))

// ── bench readings ──────────────────────────────────────────────────────────

/** A standard normal number from a uniform generator (Box-Muller). */
export function gaussian(rng) {
  let u = 0
  while (u === 0) u = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
}

/** `n` frequencies spaced evenly in log from f1 to f2. */
export function logSpace(f1, f2, n) {
  const a = Math.log10(f1)
  const b = Math.log10(f2)
  return Array.from({ length: n }, (_, i) => 10 ** (a + ((b - a) * i) / (n - 1)))
}

/**
 * Seeded readings of `trueFn` at each x: true value × (1 + rel × N(0, 1)).
 * Returns rows { x, value } rounded to 4 significant figures, as a meter
 * would show them.
 */
export function readings(trueFn, xs, { seed = 1, rel = 0.02 } = {}) {
  const rng = seededRng(seed)
  return xs.map((x) => ({ x, value: Number((trueFn(x) * (1 + rel * gaussian(rng))).toPrecision(4)) }))
}

/** Rows as CSV text with a header line. */
export function toCsv(rows, header) {
  return [header.join(','), ...rows.map((r) => header.map((h) => r[h]).join(','))].join('\n')
}

/**
 * Least-squares fit of the band-pass response 1/√(1 + Q²(f/f0 − f0/f)²) to
 * readings { x: f, value: gain }. A grid over log f0 and log Q, refined four
 * times around the best point: deterministic and good to about 0.1%.
 */
export function fitResonance(rows) {
  const sse = (f0, Q) => rows.reduce((s, r) => s + (r.value - lorentzGain(r.x, f0, Q)) ** 2, 0)
  const xs = rows.map((r) => r.x)
  let lf = [Math.log10(Math.min(...xs)), Math.log10(Math.max(...xs))]
  let lq = [-1, 3]
  let best = null
  for (let round = 0; round < 5; round += 1) {
    best = null
    for (let i = 0; i <= 40; i += 1) {
      for (let j = 0; j <= 40; j += 1) {
        const a = lf[0] + ((lf[1] - lf[0]) * i) / 40
        const b = lq[0] + ((lq[1] - lq[0]) * j) / 40
        const e = sse(10 ** a, 10 ** b)
        if (!best || e < best.e) best = { a, b, e }
      }
    }
    const wf = (lf[1] - lf[0]) / 10
    const wq = (lq[1] - lq[0]) / 10
    lf = [best.a - wf, best.a + wf]
    lq = [best.b - wq, best.b + wq]
  }
  return { f0: 10 ** best.a, Q: 10 ** best.b, sse: best.e }
}

/**
 * The frequency where a gain reading first falls below 1/√2 of `g0`,
 * interpolated in log frequency between the two readings either side.
 * Null if it never does.
 */
export function minus3dB(rows, g0) {
  const target = Math.abs(g0) / Math.SQRT2
  for (let i = 1; i < rows.length; i += 1) {
    if (rows[i].value < target && rows[i - 1].value >= target) {
      const a = rows[i - 1]
      const b = rows[i]
      const t = (a.value - target) / (a.value - b.value)
      return 10 ** (Math.log10(a.x) + t * (Math.log10(b.x) - Math.log10(a.x)))
    }
  }
  return null
}
