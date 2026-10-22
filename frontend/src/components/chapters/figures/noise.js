/**
 * Noise channel math for the Quantum Noise Models chapter's figures.
 *
 * Every channel acts on a single qubit written by its Bloch vector r =
 * (rx, ry, rz). That is the honest representation for mixed states, since a
 * pure ket cannot describe what a channel does: a bit flip on |0> with
 * probability 0.5 is not a state vector at all, it is a mixture, and the Bloch
 * vector shrinks to say so.
 *
 * The four channels covered here have closed-form Bloch maps, and this module
 * writes them out rather than composing Kraus operators. That is deliberate.
 * The chapter's argument is about what happens to length and to individual
 * axes, so the Bloch coordinates are the interesting numbers. A reader can
 * check every equation here against the diagonal of the corresponding
 * quantum-map matrix by hand.
 *
 *   bit flip     p X rho X:      (rx, ry, rz) -> (rx, (1-2p) ry, (1-2p) rz)
 *   phase flip   p Z rho Z:      (rx, ry, rz) -> ((1-2p) rx, (1-2p) ry, rz)
 *   depolarizing p:              (rx, ry, rz) -> (1-p)(rx, ry, rz)
 *   amp damping  gamma:          (rx, ry, rz) -> (sqrt(1-g) rx, sqrt(1-g) ry,
 *                                                 (1-g) rz + g)
 *
 * The last is the one that has a destination rather than a centre. It pulls
 * the state toward the north pole (rz = 1, which is |0>) rather than toward
 * the origin. The tests pin every one of those maps.
 */

const clamp01 = (p) => Math.min(1, Math.max(0, p))

export const NAMED_STATES = {
  '|0>': { x: 0, y: 0, z: 1 },
  '|1>': { x: 0, y: 0, z: -1 },
  '|+>': { x: 1, y: 0, z: 0 },
  '|->': { x: -1, y: 0, z: 0 },
  '|+i>': { x: 0, y: 1, z: 0 },
  '|-i>': { x: 0, y: -1, z: 0 },
}

export const CHANNELS = ['bit_flip', 'phase_flip', 'depolarizing', 'amp_damping']

/** Apply a channel to a Bloch vector. Returns a new vector. */
export function applyChannel(channel, p, r) {
  const q = clamp01(p)
  switch (channel) {
    case 'bit_flip': {
      const k = 1 - 2 * q
      return { x: r.x, y: k * r.y, z: k * r.z }
    }
    case 'phase_flip': {
      const k = 1 - 2 * q
      return { x: k * r.x, y: k * r.y, z: r.z }
    }
    case 'depolarizing': {
      const k = 1 - q
      return { x: k * r.x, y: k * r.y, z: k * r.z }
    }
    case 'amp_damping': {
      const s = Math.sqrt(1 - q)
      return { x: s * r.x, y: s * r.y, z: (1 - q) * r.z + q }
    }
    default:
      return { ...r }
  }
}

/** Length of a Bloch vector. Purity is (1 + length^2) / 2. */
export function length(r) {
  return Math.sqrt(r.x * r.x + r.y * r.y + r.z * r.z)
}

/**
 * Probability of reading 0 when measuring in a chosen basis.
 *
 *   Z basis: P(0) = (1 + rz) / 2
 *   X basis: P(+) = (1 + rx) / 2
 *   Y basis: P(+i) = (1 + ry) / 2
 *
 * The Born rule in one line: whichever axis you measure along, the
 * probability of the +1 outcome is (1 + that Bloch component) / 2.
 */
export function probZero(r, basis) {
  if (basis === 'Z') return (1 + r.z) / 2
  if (basis === 'X') return (1 + r.x) / 2
  if (basis === 'Y') return (1 + r.y) / 2
  return 0.5
}

/** A short name for a Bloch vector, or null. Used by the readout beside a figure. */
export function nameOf(r, tol = 0.02) {
  for (const [ket, v] of Object.entries(NAMED_STATES)) {
    if (
      Math.abs(v.x - r.x) < tol &&
      Math.abs(v.y - r.y) < tol &&
      Math.abs(v.z - r.z) < tol
    ) {
      return ket
    }
  }
  return null
}

export const CHANNEL_SHORT = {
  bit_flip: 'Bit flip',
  phase_flip: 'Phase flip',
  depolarizing: 'Depolarizing',
  amp_damping: 'Amp. damping',
}


/**
 * A mixture of two states, as a Bloch vector. Preparing A with probability w
 * and B otherwise, then forgetting which, is described by the weighted
 * average of the two vectors. That average is the whole reason a mixed state
 * sits inside the sphere: the average of two different points on a sphere is
 * a point inside it.
 */
export function mixture(a, b, w) {
  const q = clamp01(w)
  return {
    x: q * a.x + (1 - q) * b.x,
    y: q * a.y + (1 - q) * b.y,
    z: q * a.z + (1 - q) * b.z,
  }
}

/** Purity of a single qubit from its Bloch vector: (1 + length^2) / 2. */
export function purity(r) {
  const l = length(r)
  return (1 + l * l) / 2
}

/**
 * The image of the x-z great circle under a channel: n points of the unit
 * circle, each sent through the channel. A Pauli channel squashes the circle
 * into an ellipse along the axes it shrinks, depolarizing shrinks it into a
 * smaller circle, and damping shrinks it and slides it toward |0>.
 */
export function sliceImage(channel, p, n = 72) {
  const pts = []
  for (let i = 0; i < n; i += 1) {
    const t = (2 * Math.PI * i) / n
    pts.push(applyChannel(channel, p, { x: Math.cos(t), y: 0, z: Math.sin(t) }))
  }
  return pts
}

/**
 * The semi-axes and centre of that image, in closed form, so a figure can
 * print them and a test can pin them: half widths along x and z, and the
 * height of the centre.
 */
export function sliceAxes(channel, p) {
  const q = clamp01(p)
  switch (channel) {
    case 'bit_flip': return { ax: 1, az: Math.abs(1 - 2 * q), cz: 0 }
    case 'phase_flip': return { ax: Math.abs(1 - 2 * q), az: 1, cz: 0 }
    case 'depolarizing': return { ax: 1 - q, az: 1 - q, cz: 0 }
    case 'amp_damping': return { ax: Math.sqrt(1 - q), az: 1 - q, cz: q }
    default: return { ax: 1, az: 1, cz: 0 }
  }
}

/**
 * The damping probability for an idle time t on a qubit with relaxation time
 * T1: the chance a |1> has decayed by then, p = 1 - exp(-t / T1). Times in
 * any one unit, as long as both use it.
 */
export function dampingProbability(t, T1) {
  if (!(T1 > 0)) return 0
  return 1 - Math.exp(-Math.max(0, t) / T1)
}

/**
 * Probability that a block of three qubits suffers two or more errors in one
 * round, which is what defeats a code that corrects one.
 *
 *   independent  each qubit fails alone with probability p:  3p^2 - 2p^3
 *   correlated   with probability c, one event flips two qubits at once;
 *                otherwise the qubits fail independently:  c + (1 - c)(3p^2 - 2p^3)
 */
export function twoOrMore(p, c = 0) {
  const q = clamp01(p)
  const ind = 3 * q * q - 2 * q * q * q
  const k = clamp01(c)
  return k + (1 - k) * ind
}
