import { useState } from 'react'
import { correlator, chsh, winRate, TSIRELSON, PRODUCT_ZERO_PLUS } from '../../../lib/quantum/bellInequality.js'
import { densityOf, PAIRS } from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - choose the four measurement angles yourself.
 *
 * Alice measures along a0 or a1 and Bob along b0 or b1, all Bloch angles in
 * the x-z plane. The bars are the four correlators E(a, b) = Tr ρ(A ⊗ B) and
 * the gauge is S, with the local limit 2 and the quantum limit 2√2 marked.
 * On Φ+ the angles 0°, 90°, 45°, −45° reach 2√2. On the product |0⟩|+⟩ no
 * angles get past 2.
 */

const STATES = [
  { id: 'bell', label: 'Φ+', rho: densityOf(PAIRS['Φ+']) },
  { id: 'product', label: '|0⟩|+⟩', rho: PRODUCT_ZERO_PLUS },
]
const SLIDERS = [
  { k: 'a0', label: 'Alice a0' },
  { k: 'a1', label: 'Alice a1' },
  { k: 'b0', label: 'Bob b0' },
  { k: 'b1', label: 'Bob b1' },
]
const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

export default function BellAngles() {
  const [state, setState] = useState('bell')
  const [ang, setAng] = useState({ a0: 0, a1: 90, b0: 45, b1: -45 })
  const rho = STATES.find((s) => s.id === state).rho
  const S = chsh(rho, ang)
  const rows = [
    { k: 'E(a0, b0)', v: correlator(rho, ang.a0, ang.b0), s: '+' },
    { k: 'E(a0, b1)', v: correlator(rho, ang.a0, ang.b1), s: '+' },
    { k: 'E(a1, b0)', v: correlator(rho, ang.a1, ang.b0), s: '+' },
    { k: 'E(a1, b1)', v: correlator(rho, ang.a1, ang.b1), s: '−' },
  ]
  const pos = (x) => `${50 + (x / 4) * 50}%`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Shared state">
        {STATES.map((s) => (
          <button key={s.id} type="button" aria-pressed={state === s.id} className={`fig-dm-chip${state === s.id ? ' is-on' : ''}`} onClick={() => setState(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="fig-dm-controls">
        {SLIDERS.map(({ k, label }) => (
          <label key={k} className="fig-dm-slider">
            <span>{label}</span>
            <input type="range" min="-180" max="180" step="5" value={ang[k]}
              onChange={(e) => setAng((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
              aria-label={`${label} angle`} aria-valuetext={`${ang[k]} degrees`} />
            <b>{ang[k]}°</b>
          </label>
        ))}
      </div>

      <div className="fig-dm-eigs">
        {rows.map(({ k, v, s }) => (
          <div key={k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">{s} {k}</span>
            <span className="fig-dm-eig-track">
              <span className={`fig-dm-eig-fill${v < -1e-9 ? ' is-neg' : ''}`} style={{ width: `${Math.min(50, Math.abs(v) * 50)}%`, [v < 0 ? 'right' : 'left']: '50%' }} />
            </span>
            <b>{fmt(v)}</b>
          </div>
        ))}
      </div>

      <div className="fig-bell-gauge" role="img" aria-label={`S is ${fmt(S)}. The local limit is 2 and the quantum limit 2.828.`}>
        <span className="fig-bell-gauge-mark" style={{ left: pos(2) }}>2</span>
        <span className="fig-bell-gauge-mark" style={{ left: pos(-2) }}>−2</span>
        <span className="fig-bell-gauge-mark is-q" style={{ left: pos(TSIRELSON) }}>2√2</span>
        <span className="fig-bell-gauge-mark is-q" style={{ left: pos(-TSIRELSON) }}>−2√2</span>
        <span className={`fig-bell-gauge-dot${Math.abs(S) > 2 + 1e-9 ? ' is-over' : ''}`} style={{ left: pos(S) }} />
      </div>

      <p className="fig-dm-readout">
        <span>S = <b>{fmt(S)}</b></span>
        <span>Game win rate ½ + S/8: <b>{winRate(S).toFixed(3)}</b></span>
        <span>{Math.abs(S) > 2 + 1e-9 ? 'Beats every local strategy.' : 'Within the local limit.'}</span>
      </p>
      <SettledReadout text={`Angles ${ang.a0}, ${ang.a1}, ${ang.b0}, ${ang.b1} degrees: S is ${fmt(S)}.`} />
    </div>
  )
}
