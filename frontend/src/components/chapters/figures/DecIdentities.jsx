import { useState } from 'react'
import { CONSTRUCTIONS, verifyConstruction } from '../../../lib/quantum/decompose.js'
import DecCircuit from './DecCircuit.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - two-qubit gates built from CNOTs.
 *
 * Pick a construction. The circuit is multiplied out (circuitMatrix) and
 * compared with the gate it claims to build. CNOTs are drawn in the accent
 * colour so the count is visible at a glance.
 */

const TWO = CONSTRUCTIONS.filter((c) => c.n === 2)

export default function DecIdentities() {
  const [id, setId] = useState('cz')
  const c = TWO.find((x) => x.id === id)
  const v = verifyConstruction(c)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Construction">
        {TWO.map((x) => (
          <button key={x.id} type="button" aria-pressed={id === x.id} className={`fig-dm-chip${id === x.id ? ' is-on' : ''}`} onClick={() => setId(x.id)}>{x.label}</button>
        ))}
      </div>
      <DecCircuit n={2} gates={c.gates} maxWidth={320} tone={(g) => (g.g === 'cx' ? 'accent' : null)}
        title={`${c.label} built from ${v.cnot} CNOTs and ${v.oneQubit} one-qubit gates.`} />
      <p className="fig-dm-readout">
        <span>CNOTs: <b>{v.cnot}</b></span>
        <span>One-qubit gates: <b>{v.oneQubit}</b></span>
        <span>Matches {c.label.replace(' (ABC)', '')}: <b>{v.ok ? 'yes' : 'no'}</b></span>
      </p>
      <SettledReadout text={`${c.label}: ${v.cnot} CNOTs and ${v.oneQubit} one-qubit gates. ${v.ok ? 'The product equals the gate.' : 'The product differs.'}`} />
    </div>
  )
}
