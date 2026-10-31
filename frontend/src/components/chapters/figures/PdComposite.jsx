import { useState } from 'react'
import { TWO_QUBIT_STATES, measureLeft } from '../../../lib/qm/postulates.js'
import SettledReadout from './SettledReadout'
import { fc, f, fv } from './pdShared.js'

/**
 * Fig. - measuring one part of a two-qubit state.
 *
 * The four amplitudes of |ψ⟩ in the basis |00⟩, |01⟩, |10⟩, |11⟩, left bit
 * first. Reading the left qubit as a keeps the two rows whose left bit is a:
 * the probability is the sum of their squared sizes, and the right qubit is
 * left in those two amplitudes, renormalised.
 */

const LABELS = ['00', '01', '10', '11']
const cell = { padding: '4px 10px', textAlign: 'right', fontFamily: 'var(--font-mono)' }

export default function PdComposite() {
  const [k, setK] = useState('three')
  const [a, setA] = useState(0)
  const psi = TWO_QUBIT_STATES[k].psi
  const r = measureLeft(psi, a)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Two-qubit state">
          {Object.entries(TWO_QUBIT_STATES).map(([key, v]) => (
            <button key={key} type="button" className={`fig-dm-chip${k === key ? ' is-on' : ''}`} aria-pressed={k === key} onClick={() => setK(key)}>{v.label}</button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Result for the left qubit">
          {[0, 1].map((x) => (
            <button key={x} type="button" className={`fig-dm-chip${a === x ? ' is-on' : ''}`} aria-pressed={a === x} onClick={() => setA(x)}>left reads {x}</button>
          ))}
        </div>
      </div>

      <table aria-label="Amplitudes of the two-qubit state" style={{ borderCollapse: 'collapse', fontSize: 13, margin: '0 auto' }}>
        <thead>
          <tr style={{ color: 'var(--text-muted)' }}>
            <th scope="col" style={{ ...cell, textAlign: 'left' }}>Basis</th>
            <th scope="col" style={cell}>Amplitude</th>
            <th scope="col" style={cell}>|amp|²</th>
          </tr>
        </thead>
        <tbody>
          {LABELS.map((l, i) => {
            const kept = Number(l[0]) === a
            return (
              <tr key={l} data-kept={kept} style={{ borderTop: '1px solid var(--border)', color: kept ? 'var(--text-primary)' : 'var(--text-muted)', background: kept ? 'var(--surface-soft)' : 'transparent' }}>
                <th scope="row" style={{ ...cell, textAlign: 'left' }}>|{l}⟩</th>
                <td style={cell}>{fc(psi[i])}</td>
                <td style={cell}>{f(psi[i].re ** 2 + psi[i].im ** 2)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <p className="fig-dm-readout">
        <span>p(left = {a}) = <b>{f(r.p)}</b></span>
        <span>Right qubit after: <b>{r.right ? fv(r.right) : 'this result never happens'}</b></span>
      </p>
      <SettledReadout text={`Left reads ${a} with probability ${f(r.p)}.`} />
    </div>
  )
}
