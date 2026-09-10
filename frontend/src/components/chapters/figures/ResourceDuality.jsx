import { useState } from 'react'

/**
 * Fig. — superdense coding and teleportation, side by side.
 *
 * These two protocols are the same idea read in opposite directions, and
 * putting them in one table is the fastest way to see it. Both spend one
 * shared Bell pair. One trades a qubit for two classical bits; the other
 * trades two classical bits for a qubit.
 *
 * The symmetry is worth a part because it converts a pile of protocols into a
 * small piece of bookkeeping. Entanglement is a currency, classical bits and
 * qubits are goods, and these are the two exchange rates. Teleportation is the
 * next lesson, so this figure is also the bridge to it.
 *
 * The row that stops the symmetry from being too neat is the last one. Neither
 * protocol sends anything faster than light, and neither creates a resource
 * from nothing: both consume the pair, and both need something to travel.
 */

const ROWS = [
  {
    k: 'What you want to send',
    dense: 'Two classical bits',
    tele: 'One qubit, in an unknown state',
  },
  {
    k: 'Shared in advance',
    dense: 'One Bell pair',
    tele: 'One Bell pair',
    same: true,
  },
  {
    k: 'What actually travels',
    dense: 'One qubit',
    tele: 'Two classical bits',
  },
  {
    k: 'Who acts first',
    dense: 'Alice, with one gate on her half',
    tele: 'Alice, with a Bell measurement on both her qubits',
  },
  {
    k: 'What the receiver does',
    dense: 'Undoes the entangling circuit and reads two wires',
    tele: 'Applies a correction chosen by the two bits',
  },
  {
    k: 'The pair afterwards',
    dense: 'Used up',
    tele: 'Used up',
    same: true,
  },
  {
    k: 'The original afterwards',
    dense: 'Alice still knows her two bits',
    tele: 'Destroyed, as no cloning requires',
  },
  {
    k: 'Faster than light?',
    dense: 'No, a qubit has to cross the room',
    tele: 'No, two bits have to cross the room',
    same: true,
  },
]

const SIDES = [
  { id: 'dense', label: 'Superdense coding', sub: 'qubit in, two bits out' },
  { id: 'tele', label: 'Teleportation', sub: 'two bits in, qubit out' },
]

export default function ResourceDuality() {
  const [focus, setFocus] = useState(null)

  return (
    <div className="fig6-panel fig-dual">
      <div className="fig6-chips" role="group" aria-label="Highlight one side">
        {SIDES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`fig6-chip${focus === s.id ? ' is-active' : ''}`}
            onClick={() => setFocus(focus === s.id ? null : s.id)}
          >
            {s.label}
          </button>
        ))}
        <button
          type="button"
          className={`fig6-chip${focus === null ? ' is-active' : ''}`}
          onClick={() => setFocus(null)}
        >
          Both
        </button>
      </div>

      <div className="fig-dual-heads">
        {SIDES.map((s) => (
          <div className={`fig-dual-head${focus && focus !== s.id ? ' is-dim' : ''}`} key={s.id}>
            <p className="fig-dual-title">{s.label}</p>
            <p className="fig6-note">{s.sub}</p>
          </div>
        ))}
      </div>

      <table className="fig6-table fig-dual-table">
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.k} className={r.same ? 'is-same' : ''}>
              <th scope="row">{r.k}</th>
              <td className={focus === 'tele' ? 'is-dim' : ''}>{r.dense}</td>
              <td className={focus === 'dense' ? 'is-dim' : ''}>{r.tele}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig6-verdict is-on">
        Read the shaded rows first: what is shared, what is left of the pair,
        and the answer about light speed are identical. Then read rows one and
        three, which are the two protocols swapped over. One buys classical
        bits with a qubit, the other buys a qubit with classical bits, and both
        pay the same price in entanglement.
      </p>
    </div>
  )
}
