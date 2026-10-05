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

/**
 * A one line description of what a channel does, used by every figure.
 * Kept here so the four descriptions never disagree between figures.
 */
export const CHANNEL_LABEL = {
  bit_flip: 'Bit flip · p X rho X',
  phase_flip: 'Phase flip · p Z rho Z',
  depolarizing: 'Depolarizing · toward the centre',
  amp_damping: 'Amplitude damping · toward |0>',
}

export const CHANNEL_SHORT = {
  bit_flip: 'Bit flip',
  phase_flip: 'Phase flip',
  depolarizing: 'Depolarizing',
  amp_damping: 'Amp. damping',
}

/**
 * The claims table for the closing part. Each row is a sentence a short
 * account of noise tends to leave standing, together with the truth and a
 * one line reason.
 */
export const CLAIMS = [
  {
    id: 'classical',
    text: 'Noise is just bit flips. If we make gates better, the counts will match.',
    holds: false,
    why: 'A phase flip leaves every classical count alone and still destroys interference. On most hardware phase errors are the more common kind, and they are invisible to any check that only compares values.',
  },
  {
    id: 'basis',
    text: 'Measuring in the computational basis is enough to see how bad the noise is.',
    holds: false,
    why: 'A phase flip on |+> keeps the Z counts at 50 and 50 for any error probability. The same state read in the X basis moves from |+> toward |->, and only that reading tells you the coherence is gone.',
  },
  {
    id: 'depol',
    text: 'Depolarizing noise pushes the state toward some particular direction.',
    holds: false,
    why: 'It pushes toward the centre, which is the maximally mixed state, and it does so equally along every axis. That is the point of the model: it forgets direction rather than choosing one.',
  },
  {
    id: 'damping',
    text: 'Amplitude damping is symmetric under swapping |0> and |1>.',
    holds: false,
    why: 'It has a destination, which is |0>. Damping does nothing at all to |0> and pulls |1> back toward it. That asymmetry is what makes it a model of energy relaxation rather than of random bit flips.',
  },
  {
    id: 'threshold',
    text: 'A noise model is a full description of a real device.',
    holds: false,
    why: 'It is a single qubit picture and it treats every gate independently. Real hardware also has correlated errors, gate errors that depend on the neighbours, crosstalk, and leakage out of the qubit subspace. The four channels are the vocabulary, not the whole language.',
  },
  {
    id: 'purpose',
    text: 'Noise models tell you which error correction strategy will pay off.',
    holds: true,
    why: 'They pin down what kind of error is happening. A code blind to phase noise is worse than nothing on hardware whose T2 is short. Naming the channel before choosing the code is the whole reason the vocabulary exists.',
  },
]
