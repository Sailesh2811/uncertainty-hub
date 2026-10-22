import { simulate } from '../../lib/quantum/simulator.js'

// The CHSH game from part 08 of the chapter. Alice measures along 0° or 90°
// on the sphere (in the X-Z plane) depending on her question x, Bob along 45°
// or −45° depending on y. Measuring along an axis at angle a is RY(−a), which
// turns that axis onto Z, then an ordinary readout. They win a round when
// their bits differ exactly when x = y = 1.
export const CHSH_ALICE = [0, 90]
export const CHSH_BOB = [45, -45]
export const CHSH_ROUNDS = 400
const DEG = Math.PI / 180

/** Play the game on the prepared pair, sampling the real statevector. */
export function playChsh(prepGates, rounds = CHSH_ROUNDS, random = Math.random) {
  const cases = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([x, y]) => ({ x, y, played: 0, won: 0 }))
  const column = prepGates.length
  for (let i = 0; i < rounds; i += 1) {
    const x = random() < 0.5 ? 0 : 1
    const y = random() < 0.5 ? 0 : 1
    const run = simulate({
      numQubits: 2,
      gates: [
        ...prepGates,
        { id: 'ca', type: 'RY', targets: [0], controls: [], column, params: [-CHSH_ALICE[x] * DEG] },
        { id: 'cb', type: 'RY', targets: [1], controls: [], column, params: [-CHSH_BOB[y] * DEG] },
        { id: 'ma', type: 'MEASURE', targets: [0], controls: [], column: column + 1 },
        { id: 'mb', type: 'MEASURE', targets: [1], controls: [], column: column + 1 },
      ],
    })
    const a = run.measurements.find(m => m.qubit === 0).outcome
    const b = run.measurements.find(m => m.qubit === 1).outcome
    const entry = cases[x * 2 + y]
    entry.played += 1
    if ((a ^ b) === (x & y)) entry.won += 1
  }
  const won = cases.reduce((sum, c) => sum + c.won, 0)
  return { cases, rounds, won, rate: won / rounds }
}
