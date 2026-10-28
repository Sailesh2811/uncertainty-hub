import { useState } from 'react'
import { chooseOneQubo, quboTable, quboMinimum, CHOOSE_WEIGHTS } from '../../../lib/quantum/adiabatic.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a penalty turns a constraint into energy.
 *
 * Choose exactly one of three items worth 3, 2 and 1. The QUBO is
 * f(x) = −3x₁ − 2x₂ − x₃ + P (x₁ + x₂ + x₃ − 1)². Toggle the bits to read
 * f; the table lists all eight strings and marks the minimum. With P = 2
 * the minimum is shared by 100 and the forbidden 110; above 2 only 100 is
 * left.
 */

const PENALTIES = [0, 1, 2, 3, 4]
const fmt = (v) => (v < 0 ? `−${-v}` : String(v))

export default function AdiaQubo() {
  const [P, setP] = useState(4)
  const [bits, setBits] = useState([1, 1, 0])
  const { Q, offset } = chooseOneQubo(CHOOSE_WEIGHTS, P)
  const table = quboTable(Q, offset)
  const min = quboMinimum(Q, offset)
  const value = table.find((r) => r.bits.join('') === bits.join('')).value

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Penalty P</span>
          <input type="range" min="0" max={PENALTIES.length - 1} step="1" value={P} onChange={(e) => setP(Number(e.target.value))}
            aria-label="Penalty P" aria-valuetext={String(P)} />
          <b>{P}</b>
        </label>
      </div>
      <div className="fig-dm-row" role="group" aria-label="Choose items">
        {bits.map((b, i) => (
          <button key={i} type="button" aria-pressed={b === 1} className={`fig-dm-chip${b ? ' is-on' : ''}`}
            onClick={() => setBits((prev) => prev.map((x, j) => (j === i ? 1 - x : x)))}>
            x{i + 1} = {b} (worth {CHOOSE_WEIGHTS[i]})
          </button>
        ))}
      </div>

      <div className="fig-nm-recap" style={{ maxWidth: '24rem', margin: '0 auto', width: '100%' }}>
        <table>
          <thead><tr><th scope="col">x₁x₂x₃</th><th scope="col">f(x)</th><th scope="col">Allowed</th></tr></thead>
          <tbody>
            {[...table].sort((a, b) => a.value - b.value).map((r) => {
              const s = r.bits.join('')
              const isMin = min.argmin.includes(s)
              return (
                <tr key={s}>
                  <th scope="row" style={{ color: isMin ? 'var(--ch-accent)' : undefined }}>{s}{s === bits.join('') ? ' (yours)' : ''}</th>
                  <td>{fmt(r.value)}{isMin ? ' minimum' : ''}</td>
                  <td>{r.bits.reduce((a, b) => a + b, 0) === 1 ? 'yes' : 'no'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p className="fig-dm-readout">
        <span>Your f(x): <b>{fmt(value)}</b></span>
        <span>Minimum: <b>{fmt(min.value)}</b> at <b>{min.argmin.join(', ')}</b></span>
      </p>
      <SettledReadout text={`Penalty ${P}: your string ${bits.join('')} has f ${fmt(value)}; the minimum is ${fmt(min.value)} at ${min.argmin.join(' and ')}.`} />
    </div>
  )
}
