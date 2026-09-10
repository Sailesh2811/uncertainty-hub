/**
 * Chapter 15's arithmetic: quantum error correction.
 *
 * Error correction is the part of the course where a picture is least
 * trustworthy. Every claim in it is a claim about what survives, and a figure
 * that draws a tidy arrow from "error" to "fixed" can be drawn just as tidily
 * for a code that does nothing at all. So every number this chapter shows a
 * reader is computed here, on the project's own statevector engine, from the
 * same circuit the lab at the foot of the chapter runs.
 *
 * Four separate things have to be said, and they are said four different ways
 * on purpose, so the test can check them against each other:
 *
 *  - Copying is illegal. Stated as linearity, and measured as the fidelity
 *    between what a cloning machine would have to output and what linearity
 *    forces it to output. Those two agree only at the two classical states,
 *    and the gap at the equator is exactly one half.
 *  - Encoding is not copying. The encoded register is run, and the reduced
 *    state of each physical qubit is read off it. A copy would leave every
 *    qubit with a Bloch vector of length one. The encoder leaves them with
 *    length |cos theta|, which is zero exactly where the state is most
 *    quantum.
 *  - The syndrome discretises the error. A partial rotation is applied instead
 *    of a full flip, the register is branched on the two ancilla readings, and
 *    both branches come back with fidelity one. That is the single most
 *    important fact in the subject and the one a static figure cannot show.
 *  - A code sees what anticommutes with it. Syndromes for every code in the
 *    chapter come from Pauli commutation rather than from a lookup table, so
 *    the three qubit code being blind to Z and the Shor code not being blind
 *    to anything are the same computation with different inputs.
 *
 * The accounting at the end is deliberately unflattering. Under a bit flip
 * channel the three qubit code helps below p = 0.5. Under depolarizing noise,
 * which is the honest default, it is worse than a bare qubit at every error
 * rate, because it cannot touch a Z error and there are three qubits for a Z
 * to land on. Both curves are computed here and the chapter shows both.
 */

import { simulate } from '../../../lib/quantum/simulator.js'
import { toCircuit } from '../../../lib/quantum/lessonCircuit.js'
import { encodeOps, locate, DATA_QUBITS } from '../../../lib/quantum/bitFlipCode.js'

export { encodeOps, locate, DATA_QUBITS }

const ANCILLA_A = 3
const ANCILLA_B = 4
const TOTAL = 5
const TOL = 1e-9

/* -- Part 01. What an error is --------------------------- */

/**
 * The four things that can happen to one qubit.
 *
 * Every 2x2 matrix is a combination of these four, which is why a code that
 * handles X and Z handles everything. Y is not a third kind of error: it is a
 * bit flip and a phase flip at the same time, up to a phase no measurement can
 * see.
 */
export const PAULIS = [
  { id: 'I', label: 'I', name: 'Nothing', effect: 'The qubit is left alone.' },
  { id: 'X', label: 'X', name: 'Bit flip', effect: 'Swaps the |0> and |1> amplitudes. The classical kind of error.' },
  { id: 'Z', label: 'Z', name: 'Phase flip', effect: 'Negates the |1> amplitude. Invisible to a classical bit, fatal to a superposition.' },
  { id: 'Y', label: 'Y', name: 'Both', effect: 'A bit flip and a phase flip together. Y = iXZ, so it is not a new kind of damage.' },
]

/** The unit axes a rotation error can be about, for figure 1. */
export const AXES = [
  { id: 'x', label: 'about X', vec: [1, 0, 0] },
  { id: 'y', label: 'about Y', vec: [0, 1, 0] },
  { id: 'z', label: 'about Z', vec: [0, 0, 1] },
  { id: 'tilted', label: 'a tilted axis', vec: [0.6, 0.48, 0.64] },
]

export const axisById = (id) => AXES.find((a) => a.id === id) ?? AXES[0]

/**
 * A rotation by eps about an axis, written as weights on I, X, Y and Z.
 *
 * R(eps) = cos(eps/2) I - i sin(eps/2) (nx X + ny Y + nz Z). The weights below
 * are the squared coefficients, so they are the probabilities the syndrome
 * measurement collapses onto, and they add to one for any axis and any angle.
 */
export function rotationWeights(eps, axisId = 'x') {
  const [nx, ny, nz] = axisById(axisId).vec
  const norm = Math.hypot(nx, ny, nz) || 1
  const s = Math.sin(eps / 2) ** 2
  return {
    I: Math.cos(eps / 2) ** 2,
    X: s * (nx / norm) ** 2,
    Y: s * (ny / norm) ** 2,
    Z: s * (nz / norm) ** 2,
  }
}

/* -- Part 02. Why copying is not available --------------- */

/** cos(theta/2) and sin(theta/2), the amplitudes Ry(theta)|0> produces. */
export const amplitudesOf = (theta) => ({ a: Math.cos(theta / 2), b: Math.sin(theta / 2) })

/**
 * How close linearity's output is to a real copy.
 *
 * A copier is fixed by what it does to |0> and |1>. Linearity then forces its
 * action on everything else: a|0> + b|1> goes to a|00> + b|11>, which is an
 * entangled pair and not two copies of anything. A real copy would be
 * (a|0> + b|1>) twice over, so the overlap is a^3 + b^3 and the fidelity is
 * its square.
 *
 * It is 1 at the two states a classical copier handles and exactly 0.5 at the
 * equator, which is the largest a cloning machine can ever be wrong by on this
 * family.
 */
export function cloneFidelity(theta) {
  const { a, b } = amplitudesOf(theta)
  return (a ** 3 + b ** 3) ** 2
}

/** What linearity forces, as four amplitudes on two qubits. */
export function linearOutput(theta) {
  const { a, b } = amplitudesOf(theta)
  return [
    { label: '00', amp: a },
    { label: '01', amp: 0 },
    { label: '10', amp: 0 },
    { label: '11', amp: b },
  ]
}

/** What an actual copy would be, as four amplitudes on two qubits. */
export function copyOutput(theta) {
  const { a, b } = amplitudesOf(theta)
  return [
    { label: '00', amp: a * a },
    { label: '01', amp: a * b },
    { label: '10', amp: a * b },
    { label: '11', amp: b * b },
  ]
}

/* -- Part 03. Encoding, on the real engine --------------- */

const runOps = (ops, minQubits) => simulate(toCircuit(ops, { minQubits }), { ignoreMeasurement: true })

/** The encoded register, as the basis states that carry any amplitude. */
export function encodedState(theta) {
  const result = runOps(encodeOps(theta), 3)
  const out = []
  for (let i = 0; i < result.statevector.length; i += 1) {
    const { re, im } = result.statevector[i]
    const prob = re * re + im * im
    if (prob <= TOL) continue
    let label = ''
    for (let q = 2; q >= 0; q -= 1) label += (i >> q) & 1
    out.push({ index: i, label, amp: re, prob })
  }
  return out
}

/**
 * The length of each physical qubit's Bloch vector after encoding.
 *
 * This is the whole answer to "isn't encoding just copying". A copy would give
 * every qubit a state of its own, so length 1. The encoder gives |cos theta|,
 * which falls to zero at the equator: at the point where the logical state
 * carries the most quantum information, no single physical qubit carries any.
 */
export function marginalLengths(theta) {
  const result = runOps(encodeOps(theta), 3)
  return DATA_QUBITS.map((q) => {
    const r = result.reducedStates[q]
    return Math.hypot(r.x, r.y, r.z)
  })
}

/** What a copy would give, for the figure to draw next to the real thing. */
export const copyMarginal = () => 1

/* -- Parts 04 to 06. Syndromes on the real engine -------- */

/** Z0Z1 onto one ancilla and Z1Z2 onto the other, with no measurement. */
const parityOps = () => [
  { gate: 'CNOT', control: 0, target: ANCILLA_A },
  { gate: 'CNOT', control: 1, target: ANCILLA_A },
  { gate: 'CNOT', control: 1, target: ANCILLA_B },
  { gate: 'CNOT', control: 2, target: ANCILLA_B },
]

const hadamards = () => DATA_QUBITS.map((q) => ({ gate: 'H', target: q }))

/**
 * The two codes of this chapter, written as a difference of one basis change.
 *
 * The phase flip code is the bit flip code with a Hadamard on every data qubit.
 * That single line is the whole idea: H turns Z into X, so a code that catches
 * bit flips in one basis catches phase flips in the other. Writing it as a
 * flag rather than as a second circuit is what keeps the two honest.
 */
export const CODE_BASES = [
  { id: 'bit', label: 'Bit flip code', encoded: 'a|000> + b|111>', catches: 'X', blindTo: 'Z' },
  { id: 'phase', label: 'Phase flip code', encoded: 'a|+++> + b|--->', catches: 'Z', blindTo: 'X' },
]

export const basisById = (id) => CODE_BASES.find((c) => c.id === id) ?? CODE_BASES[0]

const encodeFor = (theta, basis) =>
  (basis === 'phase' ? [...encodeOps(theta), ...hadamards()] : encodeOps(theta))

const syndromeFor = (basis) =>
  (basis === 'phase' ? [...hadamards(), ...parityOps(), ...hadamards()] : parityOps())

/** An error operator on one data qubit. `type` is one of I, X, Y, Z or RX. */
export function errorOp(qubit, type, eps = Math.PI) {
  if (qubit === null || type === 'I') return []
  if (type === 'RX') return [{ gate: 'RX', target: qubit, angle: eps }]
  return [{ gate: type, target: qubit }]
}

/** Apply X to bit `q` of an amplitude array, in place of a gate. */
function flipBit(vec, q, size) {
  const out = new Array(size)
  for (let i = 0; i < size; i += 1) out[i] = vec[i ^ (1 << q)]
  return out
}

/** Apply Z to bit `q` of an amplitude array: negate where that bit is 1. */
function signFlip(vec, q, size) {
  const out = new Array(size)
  for (let i = 0; i < size; i += 1) out[i] = ((i >> q) & 1) ? -vec[i] : vec[i]
  return out
}

/**
 * Run encode, then the error, then the parity checks, and split the register
 * on what the two ancillas read.
 *
 * The ancillas are not measured by the engine. They are branched on by hand,
 * which is the only way to answer the question the chapter is actually asking:
 * not "what did this shot do" but "what does every outcome do". Each branch is
 * renormalised, given the correction its syndrome names, and compared against a
 * clean encode of the same logical state.
 *
 * Fidelity is taken over the data register only. The ancillas have collapsed
 * onto the syndrome and carry no logical information, which is exactly the
 * property that lets the code work at all.
 */
export function branches(theta, { basis = 'bit', qubit = null, type = 'I', eps = Math.PI } = {}) {
  const ops = [
    ...encodeFor(theta, basis),
    ...errorOp(qubit, type, eps),
    ...syndromeFor(basis),
  ]
  const result = runOps(ops, TOTAL)
  const ideal = runOps(encodeFor(theta, basis), TOTAL)
  const size = 1 << TOTAL

  const out = []
  for (let s1 = 0; s1 < 2; s1 += 1) {
    for (let s2 = 0; s2 < 2; s2 += 1) {
      let prob = 0
      const re = new Array(size).fill(0)
      const im = new Array(size).fill(0)
      for (let i = 0; i < size; i += 1) {
        if (((i >> ANCILLA_A) & 1) !== s1) continue
        if (((i >> ANCILLA_B) & 1) !== s2) continue
        const amp = result.statevector[i]
        prob += amp.re * amp.re + amp.im * amp.im
        re[i] = amp.re
        im[i] = amp.im
      }
      if (prob <= TOL) continue

      const accused = locate(s1, s2)
      // The syndrome names a qubit; the basis names the operator. The bit flip
      // code undoes an X with an X. The phase flip code is the same code read
      // through a Hadamard, so the thing that looks like a bit flip in its own
      // basis is a Z on the physical qubit, and correcting with an X there
      // would leave the state exactly as damaged as it found it.
      const repair = basis === 'phase' ? signFlip : flipBit
      const cRe = accused === null ? re : repair(re, accused, size)
      const cIm = accused === null ? im : repair(im, accused, size)

      let dot = 0
      let dotIm = 0
      const scale = 1 / Math.sqrt(prob)
      for (let i = 0; i < size; i += 1) {
        // The ideal state has both ancillas at |0>, so compare against the
        // same data pattern with the ancilla bits cleared.
        const ref = ideal.statevector[i & 0b111]
        dot += ref.re * cRe[i] * scale + ref.im * cIm[i] * scale
        dotIm += ref.re * cIm[i] * scale - ref.im * cRe[i] * scale
      }
      out.push({
        s1,
        s2,
        syndrome: `${s1}${s2}`,
        prob,
        accused,
        fidelity: dot * dot + dotIm * dotIm,
      })
    }
  }
  return out.sort((p, q) => q.prob - p.prob)
}

/** The single most likely branch, which is all a deterministic error has. */
export const branchOf = (theta, options) => branches(theta, options)[0]

/**
 * The syndrome table, derived rather than typed.
 *
 * Every row comes from `locate`, which is the function the lab uses, so the
 * table in the chapter cannot disagree with the correction the lab applies.
 */
export const SYNDROME_TABLE = [
  [0, 0], [1, 0], [1, 1], [0, 1],
].map(([s1, s2]) => ({
  s1,
  s2,
  syndrome: `${s1}${s2}`,
  accused: locate(s1, s2),
  meaning: locate(s1, s2) === null ? 'No error seen' : `Flip on q${locate(s1, s2)}`,
}))

/* -- Part 08. The stabiliser language -------------------- */

/**
 * Do two Pauli strings commute?
 *
 * Position by position, two different non-identity Paulis anticommute and
 * everything else commutes. So the strings anticommute exactly when the number
 * of positions where they differ and neither is I is odd. This is the whole of
 * syndrome extraction, and it is why a code is written as a list of Pauli
 * strings rather than as a circuit.
 */
export function commutes(a, b) {
  let odd = 0
  for (let i = 0; i < a.length; i += 1) {
    const p = a[i]
    const q = b[i]
    if (p !== 'I' && q !== 'I' && p !== q) odd += 1
  }
  return odd % 2 === 0
}

/** The syndrome of an error under a code: one bit per stabiliser generator. */
export const syndromeOf = (code, error) =>
  code.stabilisers.map((s) => (commutes(s, error) ? 0 : 1))

/** A single-qubit Pauli error written as a full-length string. */
export function singleError(n, qubit, pauli) {
  let out = ''
  for (let i = 0; i < n; i += 1) out += i === qubit ? pauli : 'I'
  return out
}

export const CODES = [
  {
    id: 'bitflip',
    label: 'Three qubit bit flip',
    chip: 'Bit flip 3',
    n: 3, k: 1, d: 1,
    notation: '[[3,1,1]]',
    stabilisers: ['ZZI', 'IZZ'],
    note: 'Distance 3 against bit flips alone, and distance 1 as a general code, because a single Z is invisible to it.',
  },
  {
    id: 'phaseflip',
    label: 'Three qubit phase flip',
    chip: 'Phase flip 3',
    n: 3, k: 1, d: 1,
    notation: '[[3,1,1]]',
    stabilisers: ['XXI', 'IXX'],
    note: 'The same code in the Hadamard basis. It catches every phase flip and no bit flip at all.',
  },
  {
    id: 'shor',
    label: 'Shor nine qubit code',
    chip: 'Shor 9',
    n: 9, k: 1, d: 3,
    notation: '[[9,1,3]]',
    stabilisers: [
      'ZZIIIIIII', 'IZZIIIIII',
      'IIIZZIIII', 'IIIIZZIII',
      'IIIIIIZZI', 'IIIIIIIZZ',
      'XXXXXXIII', 'IIIXXXXXX',
    ],
    note: 'The bit flip code nested inside the phase flip code. The first complete quantum code, and still the clearest to read.',
  },
  {
    id: 'steane',
    label: 'Steane code',
    chip: 'Steane 7',
    n: 7, k: 1, d: 3,
    notation: '[[7,1,3]]',
    stabilisers: [
      'IIIZZZZ', 'IZZIIZZ', 'ZIZIZIZ',
      'IIIXXXX', 'IXXIIXX', 'XIXIXIX',
    ],
    note: 'The classical Hamming code used twice over, once for each kind of error. Two qubits cheaper than Shor.',
  },
  {
    id: 'five',
    label: 'Five qubit code',
    chip: 'Five qubit',
    n: 5, k: 1, d: 3,
    notation: '[[5,1,3]]',
    stabilisers: ['XZZXI', 'IXZZX', 'XIXZZ', 'ZXIXZ'],
    note: 'The smallest code that corrects any single qubit error. Nothing smaller can exist, and the price is that every check touches four qubits.',
  },
]

export const codeById = (id) => CODES.find((c) => c.id === id) ?? CODES[0]

/** Every single-qubit Pauli error on a code, with the syndrome it produces. */
export function errorTable(code) {
  const out = []
  for (let q = 0; q < code.n; q += 1) {
    for (const pauli of ['X', 'Y', 'Z']) {
      const error = singleError(code.n, q, pauli)
      const syndrome = syndromeOf(code, error)
      out.push({ qubit: q, pauli, error, syndrome, seen: syndrome.some(Boolean) })
    }
  }
  return out
}

/** Does the code notice every single-qubit error? Distance 3 means yes. */
export const detectsAllSingles = (code) => errorTable(code).every((row) => row.seen)

/** How many of the 3n single-qubit errors a code is blind to. */
export const blindSpots = (code) => errorTable(code).filter((row) => !row.seen).length

/* -- Part 09. Whether it pays ---------------------------- */

/**
 * The logical error rate of the three qubit code, under two noise channels.
 *
 * Bit flip. Each qubit flips with probability p, and the code fails only if
 * two or three do: 3p^2(1-p) + p^3 = 3p^2 - 2p^3. Below p = 0.5 that is
 * smaller than p, so the code helps. This is the classic picture and it is the
 * one almost every account of error correction draws.
 *
 * Depolarizing. Each qubit gets X, Y or Z with probability p/3 each. The code
 * corrects the X part and cannot touch Z, so a Y or a Z on any of the three
 * qubits is a logical phase error that goes straight through. That alone is
 * 1 - (1 - 2p/3)^3, which is about 2p for small p, against p for a bare qubit.
 * The code is worse everywhere, and no tuning changes it, because the failure
 * is structural: three qubits are three chances for a Z.
 */
export const CHANNELS = [
  {
    id: 'bitflip',
    label: 'Bit flip only',
    note: 'The channel the three qubit code was designed for. It helps below p = 0.5.',
  },
  {
    id: 'depolarizing',
    label: 'Depolarizing',
    note: 'The honest default. X, Y and Z are equally likely, and the code cannot touch two of them.',
  },
]

export const channelById = (id) => CHANNELS.find((c) => c.id === id) ?? CHANNELS[0]

/** What a single unprotected qubit does. It fails when any error lands. */
export const bareError = (p) => p

/** What the three qubit code does under each channel. */
export function logicalError(p, channel = 'bitflip') {
  if (channel === 'depolarizing') {
    // Phase-type errors pass straight through, on any of the three qubits.
    const noPhase = (1 - (2 * p) / 3) ** 3
    // Bit-type errors are corrected unless two or more land.
    const px = p / 3
    const bitFail = 3 * px * px * (1 - px) + px ** 3
    return 1 - noPhase * (1 - bitFail)
  }
  return 3 * p * p - 2 * p ** 3
}

/** Does encoding help at this error rate, under this channel? */
export const helps = (p, channel) => logicalError(p, channel) < bareError(p)

/**
 * The break-even point: the physical error rate below which the code wins.
 *
 * For the bit flip channel 3p^2 - 2p^3 = p solves to p = 0.5 exactly. For
 * depolarizing noise there is no crossing at all, and this returns null rather
 * than a number, because inventing a threshold for a code that does not have
 * one is the exact mistake this part exists to prevent.
 */
export function breakEven(channel = 'bitflip') {
  if (!helps(1e-4, channel)) return null
  let lo = 1e-6
  let hi = 0.999
  for (let i = 0; i < 80; i += 1) {
    const mid = (lo + hi) / 2
    if (helps(mid, channel)) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/**
 * Concatenation: encode the encoded qubits, over and over.
 *
 * Each level applies the same map to the error rate it was handed. Below the
 * break-even point the map contracts, so the error falls doubly exponentially
 * in the number of levels while the qubit count grows only exponentially. That
 * gap is the threshold theorem, in one sentence.
 */
export function concatenate(p, levels, channel = 'bitflip') {
  const out = [p]
  let cur = p
  for (let i = 0; i < levels; i += 1) {
    cur = logicalError(cur, channel)
    out.push(cur)
  }
  return out
}

/** Physical qubits used by L levels of the three qubit code. */
export const concatCost = (levels) => 3 ** levels

/* -- Part 10. The chapter on one page -------------------- */

export const CLAIMS = [
  {
    id: 'copy',
    claim: 'Error correction copies the qubit three times.',
    holds: false,
    why: 'No-cloning forbids it, and the encoder does something else. It spreads one logical state over three qubits so that no single qubit holds any of it. Read one qubit of an encoded superposition and you get a coin flip, not a copy.',
  },
  {
    id: 'measure',
    claim: 'You have to measure the qubits to find the error.',
    holds: false,
    why: 'You measure the ancillas. The parity checks are arranged so an ancilla learns whether two data qubits agree without learning what either of them is, which is why the encoded superposition is still there afterwards.',
  },
  {
    id: 'discrete',
    claim: 'Errors are continuous, so a code with a finite lookup table cannot fix them.',
    holds: false,
    why: 'The syndrome measurement is what makes them discrete. A small rotation is a superposition of no error and a full flip, and measuring the ancillas collapses it onto one or the other. After that, correcting the flip is exact.',
  },
  {
    id: 'three',
    claim: 'The three qubit code protects a qubit.',
    holds: false,
    why: 'It protects against bit flips only. Under noise that also produces phase flips it is worse than doing nothing, because three qubits give a phase error three places to land and the code cannot see any of them.',
  },
  {
    id: 'pauli',
    claim: 'A code that fixes X and Z fixes every error.',
    holds: true,
    why: 'Any single qubit error is a combination of I, X, Z and XZ. The syndrome measurement projects onto one of them, so handling those four handles all of them, including errors nobody wrote down.',
  },
  {
    id: 'threshold',
    claim: 'Below a threshold error rate, arbitrarily long computation is possible.',
    holds: true,
    why: 'That is the threshold theorem. Each level of encoding squares the error rate, so below the crossing point the error falls doubly exponentially while the qubit count grows only exponentially.',
  },
  {
    id: 'cheap',
    claim: 'A fault tolerant machine needs a few extra qubits per logical qubit.',
    holds: false,
    why: 'Current surface code estimates run to roughly a thousand physical qubits per logical qubit at useful error rates, and the syndrome has to be extracted and decoded continuously for the whole computation.',
  },
]
