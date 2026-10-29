import { useState } from 'react'
import { X, Z, KETS, hamiltonian, evolve, overlap2 } from '../../../lib/qm/postulates.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'
import { f } from './pdShared.js'

/**
 * Fig. - time evolution under H = (ħω/2)Z or (ħω/2)X, ω = 2π × 1 MHz.
 *
 * Two curves over one microsecond: the probability of + when X is measured
 * (solid), and the probability of 0 when Z is measured (dashed). Under Z the
 * state |+⟩ turns about the z axis: P(+) swings between 1 and 0 while P(0)
 * stays at 0.5. Under X the state |0⟩ swings to |1⟩ and back.
 */

const HAMS = { Z: { label: 'H ∝ Z', m: Z }, X: { label: 'H ∝ X', m: X } }
const STARTS = { plus: { label: 'start |+⟩', psi: KETS.plus }, zero: { label: 'start |0⟩', psi: KETS.zero } }
const W = 280
const H = 160
const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 1 })

export default function PdEvolution() {
  const [h, setH] = useState('Z')
  const [st, setSt] = useState('plus')
  const [t, setT] = useState(0.25)
  const Hm = hamiltonian(HAMS[h].m)
  const psi0 = STARTS[st].psi
  const pPlus = (u) => overlap2(KETS.plus, evolve(Hm, u, psi0))
  const pZero = (u) => overlap2(KETS.zero, evolve(Hm, u, psi0))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Hamiltonian">
          {Object.entries(HAMS).map(([k, v]) => (
            <button key={k} type="button" className={`fig-dm-chip${h === k ? ' is-on' : ''}`} aria-pressed={h === k} onClick={() => setH(k)}>{v.label}</button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Starting state">
          {Object.entries(STARTS).map(([k, v]) => (
            <button key={k} type="button" className={`fig-dm-chip${st === k ? ' is-on' : ''}`} aria-pressed={st === k} onClick={() => setSt(k)}>{v.label}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>t (µs)</span>
          <input type="range" min="0" max="1" step="0.05" value={t} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Time t in microseconds" aria-valuetext={`${t.toFixed(2)} microseconds`} />
          <b>{t.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At ${t.toFixed(2)} microseconds, P(+) is ${f(pPlus(t))} and P(0) is ${f(pZero(t))}.`}>
        <Axes s={s} xTicks={[0, 0.25, 0.5, 0.75, 1]} yTicks={[0, 0.5, 1]} xLabel="t (µs)" yLabel="probability" />
        <path d={path(pZero, 0, 1, s.sx, s.sy)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" strokeWidth="1.5" />
        <path d={path(pPlus, 0, 1, s.sx, s.sy)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <line x1={s.sx(t)} y1={s.top} x2={s.sx(t)} y2={s.bottom} stroke="var(--ch-accent)" />
        <text x={s.right} y={s.top + 8} fontSize="8" textAnchor="end" fill="var(--signal)">P(+), measure X</text>
        <text x={s.right} y={s.top + 18} fontSize="8" textAnchor="end" fill="var(--text-muted)">P(0), measure Z</text>
      </svg>

      <p className="fig-dm-readout">
        <span>P(+) = <b>{f(pPlus(t))}</b></span>
        <span>P(0) = <b>{f(pZero(t))}</b></span>
      </p>
      <SettledReadout text={`${HAMS[h].label}, ${STARTS[st].label}, t ${t.toFixed(2)}: P(+) ${f(pPlus(t))}, P(0) ${f(pZero(t))}.`} />
    </div>
  )
}
