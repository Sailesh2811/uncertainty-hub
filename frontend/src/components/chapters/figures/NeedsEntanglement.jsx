import { useState } from 'react'
import { circuitOf, run, allStates } from './registerMath.js'
import { DECODE, MESSAGES, readWires } from './superdense.js'

/**
 * Fig. — the same protocol without the shared pair, which is the control.
 *
 * Every claim in this chapter rests on the entanglement doing the work, and
 * the way to test that is to take it away and run everything else unchanged.
 *
 * Two ways to take it away, and they fail differently, which is the useful
 * part. With no pair at all Bob still gets one bit: Alice's X is visible on
 * the qubit she sends, so the message's second bit arrives and the first one,
 * carried by Z, is lost completely. That one bit is not a coincidence, it is
 * the classical limit that part 07 names.
 *
 * With a pair that was prepared but never entangled, Bob's decoder is asked to
 * unbuild something that was never built, and it hands back a uniform mess:
 * he gets zero bits, and cannot even tell that anything went wrong.
 */

const SETUPS = [
  {
    id: 'bell',
    label: 'A shared Bell pair',
    dist: [['H', 0], ['CX', [1], [0]]],
    note: 'The real protocol. Two bits arrive, with certainty.',
  },
  {
    id: 'none',
    label: 'No pair at all',
    dist: [],
    note: 'Alice just sends a qubit she prepared from |0⟩. Bob still learns the bit that Alice encoded with X, because that one shows up on the qubit itself. The bit she encoded with Z is gone.',
  },
  {
    id: 'unentangled',
    label: 'Two qubits, not entangled',
    dist: [['H', 0]],
    note: 'The pair was prepared but the entangling gate was skipped. Bob\'s decoder tries to unbuild something that was never built and returns a uniform mess.',
  },
]

/** Bob's distribution over the four readings, for one message. */
function readout(dist, gates) {
  const result = run(circuitOf(2, [...dist, ...gates, ...DECODE]))
  const out = { '00': 0, '01': 0, '10': 0, '11': 0 }
  for (const s of allStates(result, 2)) out[readWires(s.index)] += s.prob
  return out
}

/**
 * How many of the two bits survive, counted honestly.
 *
 * Per bit position, how often Bob's reading matches Alice's, averaged over the
 * four equally likely messages. A bit that always matches counts 1; a bit that
 * is a coin flip counts 0, because guessing gets that for free.
 */
function bitsDelivered(dist) {
  let total = 0
  for (const pos of [0, 1]) {
    let agree = 0
    for (const m of MESSAGES) {
      const dis = readout(dist, m.gates)
      for (const [got, p] of Object.entries(dis)) {
        if (got[pos] === m.bits[pos]) agree += p / MESSAGES.length
      }
    }
    // 0.5 is chance, 1.0 is certainty. Anything below chance is still zero
    // information, so the floor is deliberate rather than a clamp on noise.
    total += Math.max(0, 2 * agree - 1)
  }
  return total
}

export default function NeedsEntanglement() {
  const [pick, setPick] = useState('none')
  const setup = SETUPS.find((s) => s.id === pick)
  const delivered = bitsDelivered(setup.dist)

  return (
    <div className="fig6-panel fig-need">
      <div className="fig6-chips" role="group" aria-label="What Alice and Bob share">
        {SETUPS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`fig6-chip${s.id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <table className="fig6-table fig-need-table">
        <thead>
          <tr>
            <th scope="col">Alice sent</th>
            <th scope="col">00</th>
            <th scope="col">01</th>
            <th scope="col">10</th>
            <th scope="col">11</th>
          </tr>
        </thead>
        <tbody>
          {MESSAGES.map((m) => {
            const dis = readout(setup.dist, m.gates)
            return (
              <tr key={m.bits}>
                <th scope="row">{m.bits}</th>
                {['00', '01', '10', '11'].map((k) => (
                  <td key={k} className={k === m.bits && dis[k] > 0.01 ? 'is-key' : ''}>
                    {dis[k] < 0.005 ? '.' : dis[k].toFixed(2)}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="fig6-label">What Bob reads, as a probability for each of his four possible answers</p>

      <dl className="fig6-readout">
        <div>
          <dt>Bits that actually arrive</dt>
          <dd className="is-key">{delivered.toFixed(2)} of 2</dd>
        </div>
        <div>
          <dt>Qubits sent</dt>
          <dd>1</dd>
        </div>
      </dl>

      <p className="fig6-note">{setup.note}</p>

      <p className={`fig6-verdict${delivered > 1.5 ? ' is-on' : ''}`}>
        {delivered > 1.5
          ? 'A diagonal table: every message arrives as itself. This is the only row of the picker where the protocol works, and the only one where a Bell pair was shared.'
          : delivered > 0.5
            ? 'One bit, not two. Alice\'s X gate is visible on the qubit she sent, so that bit arrives; her Z gate only put a global phase on |0⟩ or |1⟩, which no measurement can see. One qubit, one bit, which is exactly the classical limit.'
            : 'Nothing at all. Every message produces the same uniform spread, so Bob cannot distinguish them even in principle, and nothing in his data would tell him the protocol had failed.'}
      </p>
    </div>
  )
}
