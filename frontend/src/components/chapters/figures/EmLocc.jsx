import { useState } from 'react'
import {
  partialPair, applyLocal, LOCAL_OPS, concurrence, negativity, fidelityPhiPlus, deg,
} from '../../../lib/info/entanglementMeasures.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - local operations do not create entanglement.
 *
 * The pair cos(θ/2)|00⟩ + sin(θ/2)|11⟩ before and after one local operation
 * on qubit A: nothing, a Hadamard, depolarizing noise of strength 0.5, or a
 * Z measurement whose result is forgotten. The concurrence and negativity
 * never rise. The fidelity to Φ+ is shown too: a local Hadamard drops it to
 * almost zero while the measures stay put, so it is not a measure.
 */

const f3 = (v) => v.toFixed(3)

export default function EmLocc() {
  const [t, setT] = useState(60)
  const [op, setOp] = useState('measure')
  const before = partialPair(deg(t))
  const after = applyLocal(before, op)
  const rows = [
    { k: 'Concurrence C', a: concurrence(before), b: concurrence(after) },
    { k: 'Negativity N', a: negativity(before), b: negativity(after) },
    { k: 'Fidelity to Φ+', a: fidelityPhiPlus(before), b: fidelityPhiPlus(after) },
  ]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>θ</span>
          <input type="range" min="0" max="90" step="5" value={t} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Entangling angle theta" aria-valuetext={`${t} degrees`} />
          <b>{t}°</b>
        </label>
      </div>
      <div className="fig-dm-row" role="group" aria-label="Local operation on qubit A">
        {Object.entries(LOCAL_OPS).map(([k, v]) => (
          <button key={k} type="button" aria-pressed={op === k} className={`fig-dm-chip${op === k ? ' is-on' : ''}`} onClick={() => setOp(k)}>
            {v.label}
          </button>
        ))}
      </div>

      <table className="fig-bell-table" aria-label="Before and after the local operation">
        <thead>
          <tr><th scope="col">Quantity</th><th scope="col">Before</th><th scope="col">After</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.k}>
              <th scope="row">{r.k}</th>
              <td>{f3(r.a)}</td>
              <td>{f3(r.b)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <SettledReadout text={`θ ${t} degrees, ${LOCAL_OPS[op].label}: concurrence ${f3(rows[0].a)} before and ${f3(rows[0].b)} after.`} />
    </div>
  )
}
