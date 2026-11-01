import { useState } from 'react'
import { coherenceAfter, coherenceSmallAngle, deg } from '../../../lib/qm/openSystems.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - many weak kicks: decoherence is exponential, and it picks a basis.
 *
 * n environment qubits each turn by θ when the system is |1⟩. The cyan curve
 * is the coherence of |+⟩, ½ cosⁿ θ; the dashed curve is ½ exp(−nθ²/2),
 * the small-angle form. The flat line is |0⟩ (or |1⟩): a state of the basis
 * the environment reads is not changed at all.
 */

const W = 280
const H = 160
const NMAX = 200
const s = scales({ W, H, x0: 0, x1: NMAX, y0: 0, y1: 0.5 })
const ANGLES = [5, 10, 20]

export default function OsPointer() {
  const [a, setA] = useState(10)
  const [n, setN] = useState(100)
  const th = deg(a)
  const now = coherenceAfter(n, th)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Turn per environment qubit">
          {ANGLES.map((v) => (
            <button key={v} type="button" aria-pressed={a === v} className={`fig-dm-chip${a === v ? ' is-on' : ''}`} onClick={() => setA(v)}>θ = {v}°</button>
          ))}
        </div>
        <OsSlider label="qubits n" value={n} min={0} max={NMAX} step={10} onChange={setN} aria="Number of environment qubits" />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Coherence of plus against the number of environment qubits for theta ${a} degrees. After ${n} it is ${now.toFixed(3)}. A basis state keeps its populations.`}>
        <Axes s={s} xTicks={[0, 50, 100, 150, 200]} yTicks={[0, 0.25, 0.5]} xLabel="n" yLabel="|ρ01|" />
        <line x1={s.left} y1={s.sy(0.5)} x2={s.right} y2={s.sy(0.5)} stroke="var(--ch-accent)" strokeWidth="1.5" strokeDasharray="1 3" />
        <text x={s.right} y={s.sy(0.5) + 10} fontSize="8" textAnchor="end" fill="var(--ch-accent)">|0⟩: populations unchanged</text>
        <path d={path((x) => coherenceSmallAngle(x, th), 0, NMAX, s.sx, s.sy, 100)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
        <path d={path((x) => coherenceAfter(x, th), 0, NMAX, s.sx, s.sy, 200)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <circle cx={s.sx(n)} cy={s.sy(now)} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>|+⟩ coherence: <b>{now.toFixed(3)}</b></span>
        <span>Small-angle form: <b>{coherenceSmallAngle(n, th).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Theta ${a} degrees, ${n} qubits: coherence ${now.toFixed(3)}.`} />
    </div>
  )
}
