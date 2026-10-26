import { useState } from 'react'
import { CONSTRUCTIONS, verifyConstruction } from '../../../lib/quantum/decompose.js'
import DecCircuit from './DecCircuit.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the Toffoli from six CNOTs, seven T or T† gates and two H
 * (Nielsen and Chuang, Fig. 4.9). Pick a kind of gate to pick it out. The
 * fifteen gates are multiplied out and compared with the Toffoli matrix.
 */

const TOF = CONSTRUCTIONS.find((c) => c.id === 'toffoli')
const V = verifyConstruction(TOF)

const KINDS = [
  { k: 'cx', label: 'CNOT', test: (g) => g.g === 'cx' },
  { k: 't', label: 'T and T†', test: (g) => g.g === 'T' || g.g === 'Tdg' },
  { k: 'h', label: 'H', test: (g) => g.g === 'H' },
]

export default function DecToffoli() {
  const [kind, setKind] = useState('t')
  const sel = KINDS.find((x) => x.k === kind)
  const count = TOF.gates.filter(sel.test).length

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Pick out">
        {KINDS.map((x) => (
          <button key={x.k} type="button" aria-pressed={kind === x.k} className={`fig-dm-chip${kind === x.k ? ' is-on' : ''}`} onClick={() => setKind(x.k)}>{x.label}</button>
        ))}
      </div>
      <DecCircuit n={3} gates={TOF.gates} maxWidth={560} step={30} tone={(g) => (sel.test(g) ? 'signal' : null)}
        title={`Toffoli circuit of 15 gates: 6 CNOTs, 7 T or T dagger, 2 H. ${count} ${sel.label} highlighted.`} />
      <p className="fig-dm-readout">
        <span>{sel.label}: <b>{count}</b></span>
        <span>Total gates: <b>{V.total}</b></span>
        <span>Equals the Toffoli: <b>{V.ok ? 'yes, exactly' : 'no'}</b></span>
      </p>
      <SettledReadout text={`${count} ${sel.label} gates highlighted.`} />
    </div>
  )
}
