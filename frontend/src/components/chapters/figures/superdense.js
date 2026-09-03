/**
 * The superdense coding protocol, written down once.
 *
 * Nine figures in chapter 7 run some part of this protocol, and they must all
 * agree about which gate encodes which message and which wire Bob reads first.
 * A figure that used a different encoding table from the one in the prose would
 * be teaching a different protocol while looking correct, so the table lives
 * here and every figure imports it.
 *
 * Wires: q0 is Alice's half of the pair, q1 is Bob's. Both are little-endian
 * as everywhere in the intermediate track, so `labelOf` prints q1 first and a
 * reader comparing a ket to the message will see it reversed. That is exactly
 * why Bob's readout is presented as two named wires rather than as a ket.
 */

/** Make the shared pair: H then CNOT gives |Φ+>. */
export const DISTRIBUTE = [['H', 0], ['CX', [1], [0]]]

/**
 * Bob's decoder, which is the distribution circuit run backwards.
 *
 * That is the whole trick and it is worth saying plainly: CNOT and H are each
 * their own inverse, so undoing the entangling circuit turns the four Bell
 * states back into the four basis states, which an ordinary readout can tell
 * apart. Bob is not performing an exotic joint measurement, he is unbuilding
 * the pair.
 */
export const DECODE = [['CX', [1], [0]], ['H', 0]]

/**
 * The four messages, each with the gate Alice applies and the Bell state it
 * reaches. Verified against the engine, not copied from a textbook.
 */
export const MESSAGES = [
  { bits: '00', gates: [], gateLabel: 'nothing', bell: 'Φ+' },
  { bits: '01', gates: [['X', 0]], gateLabel: 'X', bell: 'Ψ+' },
  { bits: '10', gates: [['Z', 0]], gateLabel: 'Z', bell: 'Φ−' },
  { bits: '11', gates: [['Z', 0], ['X', 0]], gateLabel: 'Z then X', bell: 'Ψ−' },
]

export const messageFor = (bits) => MESSAGES.find((m) => m.bits === bits)

/**
 * The two bits Bob reads, in message order.
 *
 * The first character of the message comes back on q0 and the second on q1.
 * Note that this is NOT the ket label: a label writes the highest numbered
 * qubit first, so the state |10> means q0 = 0 and q1 = 1, which is message 01.
 * Reading the label as the message is the single most likely mistake here, so
 * every figure goes through this function instead.
 */
export const readWires = (index) => `${(index >> 0) & 1}${(index >> 1) & 1}`

/** A partially entangled pair, for the part about imperfect resources. */
export const partialPair = (theta) => [['RY', [0], [], 2 * theta], ['CX', [1], [0]]]

/**
 * How often Bob recovers the message from a pair of a given concurrence.
 *
 * Exactly (1 + C)/2, which the chapter states and the test pins. At C = 1 it
 * is certain; at C = 0 it is a half, which is the same as getting one of the
 * two bits reliably and guessing the other.
 */
export const successFor = (concurrence) => (1 + concurrence) / 2
