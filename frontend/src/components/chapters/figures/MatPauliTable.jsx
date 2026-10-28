import { useState } from 'react'
import { pauliProduct, phaseLabel } from '../../../lib/toolkit/matricesAndOperators.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the Pauli multiplication table.
 *
 * Row times column: the cell in row X and column Y is XY = iZ. Every
 * product of two Paulis is again a Pauli times 1, −1, i or −i. Choose a cell
 * to compare it with the product in the other order and read the
 * commutator: two different Paulis never commute, because swapping them
 * flips the sign.
 */

const P = ['I', 'X', 'Y', 'Z']
const name = (p, q) => {
  const r = pauliProduct(p, q)
  return `${phaseLabel(r.phase)}${r.name}`
}

export default function MatPauliTable() {
  const [cell, setCell] = useState(['X', 'Y'])
  const [p, q] = cell
  const pq = name(p, q)
  const qp = name(q, p)
  const commute = pq === qp
  const prod = pauliProduct(p, q)
  const comm = commute ? '0' : `${{ '': '2', '−': '−2', i: '2i', '−i': '−2i' }[phaseLabel(prod.phase)]}${prod.name}`
  const text = `${p}${q} = ${pq} and ${q}${p} = ${qp}. ${commute ? `${p} and ${q} commute: [${p}, ${q}] = 0.` : `They differ by a sign, so [${p}, ${q}] = ${comm}.`}`

  return (
    <div className="fig-dm-panel">
      <table style={{ margin: '0 auto', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)', color: 'var(--text-muted)' }} aria-label="Pauli products, row times column">
        <thead>
          <tr>
            <th scope="col">row × col</th>
            {P.map((c) => <th key={c} scope="col">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {P.map((r) => (
            <tr key={r}>
              <th scope="row">{r}</th>
              {P.map((c) => {
                const on = r === p && c === q
                return (
                  <td key={c} style={{ padding: 2 }}>
                    <button type="button" className={`fig-dm-chip${on ? ' is-on' : ''}`} aria-pressed={on}
                      aria-label={`${r} times ${c}`} onClick={() => setCell([r, c])} style={{ width: '3.4rem' }}>
                      {name(r, c)}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fig-dm-readout">
        <span>{p}{q} = <b>{pq}</b></span>
        <span>{q}{p} = <b>{qp}</b></span>
        <span>[{p}, {q}] = <b>{comm}</b></span>
      </p>
      <p className="fig-dm-note">{commute ? 'These two commute.' : 'Swapping the order flips the sign: these two do not commute.'}</p>
      <SettledReadout text={text} />
    </div>
  )
}
