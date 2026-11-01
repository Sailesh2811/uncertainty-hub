import { useState } from 'react'
import { sloshDensity, sloshMeanX, sloshPeriod } from '../../../lib/qm/potentials1d.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - an equal superposition of ψ1 and ψ2 in a 1 nm box.
 *
 * The density |Ψ|² sloshes from one side to the other and back with period
 * h/(E2 − E1) = 3.67 fs. The triangle is ⟨x⟩, which swings between
 * 0.320 nm and 0.680 nm.
 */

const W = 280
const H = 160
const L = 1
const s = scales({ W, H, x0: 0, x1: L, y0: 0, y1: 4 })

export default function OpSlosh() {
  const T = sloshPeriod(L)
  const [t, setT] = useState(0)
  const m = sloshMeanX(t, L)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>time t (fs)</span>
          <input type="range" min="0" max={T.toFixed(2)} step="0.05" value={t} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Time t in femtoseconds" aria-valuetext={`${t.toFixed(2)} femtoseconds`} />
          <b>{t.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Probability density of the superposition at ${t.toFixed(2)} femtoseconds. Mean position ${m.toFixed(3)} nanometres.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 2, 4]} xLabel="x (nm)" yLabel="|Ψ|²" />
        <path d={path((x) => sloshDensity(x, t, L), 0, L, s.sx, s.sy, 160)} fill="none" stroke="var(--signal)" strokeWidth="2.5" />
        <path d={`M ${s.sx(m)} ${s.bottom} l -5 9 l 10 0 z`} fill="var(--text-primary)" />
        <text x={s.sx(m)} y={s.bottom - 4} fontSize="8" textAnchor="middle" fill="var(--text-primary)">⟨x⟩</text>
      </svg>

      <p className="fig-dm-readout">
        <span>⟨x⟩: <b>{m.toFixed(3)} nm</b></span>
        <span>Period: <b>{T.toFixed(2)} fs</b></span>
      </p>
      <SettledReadout text={`At ${t.toFixed(2)} femtoseconds the mean position is ${m.toFixed(3)} nanometres.`} />
    </div>
  )
}
