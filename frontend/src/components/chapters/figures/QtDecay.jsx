import { useState } from 'react'
import { plusExcited, plusCoherence, t2Of } from '../../../lib/programming/qutipChecks.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - what mesolve returns for a qubit that starts in |+⟩.
 *
 * Accent: P(1) = ½ e^(−t/T1), the expectation of a†a. Cyan: ⟨X⟩ = e^(−t/T2),
 * with 1/T2 = 1/(2T1) + 1/Tφ. The dots are the program's printed values at
 * t = 0, 10 and 20 for T1 = 10, Tφ = 20; they sit on the curves at those
 * settings. Pure dephasing moves only the cyan curve.
 */

const W = 280
const H = 160
const TMAX = 40
const s = scales({ W, H, x0: 0, x1: TMAX, y0: 0, y1: 1 })
const P1_PRINTED = [[0, 0.5], [10, 0.184], [20, 0.068]]
const X_PRINTED = [[0, 1], [10, 0.368], [20, 0.135]]

export default function QtDecay() {
  const [t1, setT1] = useState(10)
  const [tp, setTp] = useState(20)
  const t2 = t2Of(t1, tp)
  const atDefault = t1 === 10 && tp === 20

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="T1" value={t1} min={2} max={40} step={1} onChange={setT1} aria="T1" />
        <OsSlider label="Tφ" value={tp} min={2} max={80} step={1} onChange={setTp} aria="Pure dephasing time T phi" />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`From |+⟩: P of 1 decays with T1 ${t1}, the X expectation with T2 ${t2.toFixed(2)}.`}>
        <Axes s={s} xTicks={[0, 10, 20, 30, 40]} yTicks={[0, 0.5, 1]} xLabel="t" />
        <path d={path((t) => plusExcited(t, t1), 0, TMAX, s.sx, s.sy, 160)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((t) => plusCoherence(t, t1, tp), 0, TMAX, s.sx, s.sy, 160)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        {atDefault && P1_PRINTED.map(([t, p]) => <circle key={`p${t}`} cx={s.sx(t)} cy={s.sy(p)} r="3" fill="var(--ch-accent)" />)}
        {atDefault && X_PRINTED.map(([t, p]) => <circle key={`x${t}`} cx={s.sx(t)} cy={s.sy(p)} r="3" fill="var(--signal)" />)}
        <text x={s.sx(22)} y={s.top + 14} fontSize="8" fill="var(--signal)">⟨X⟩</text>
        <text x={s.sx(22)} y={s.top + 26} fontSize="8" fill="var(--ch-accent)">P(1)</text>
      </svg>

      <p className="fig-dm-readout">
        <span>T2: <b>{t2.toFixed(2)}</b></span>
        <span>⟨X⟩ at t = 10: <b>{plusCoherence(10, t1, tp).toFixed(3)}</b></span>
        <span>P(1) at t = 10: <b>{plusExcited(10, t1).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`T1 ${t1}, T phi ${tp}: T2 ${t2.toFixed(2)}.`} />
    </div>
  )
}
