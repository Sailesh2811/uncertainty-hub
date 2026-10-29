import { useState } from 'react'
import { truncatedCoherentMeanN, poissonTail } from '../../../lib/programming/qutipChecks.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { scales, svgStyle } from './deShared.js'

/**
 * Fig. - how many levels a coherent state needs.
 *
 * Bars: ⟨n⟩ of qt.coherent(N, α) for N = 2 to 20, computed the way QuTiP
 * builds it (the displacement operator of the cut space applied to |0⟩).
 * The dashed line is the true |α|². A bar reaches the line only once the cut
 * holds nearly all the Poisson weight, which the readout gives for the
 * chosen N.
 */

const W = 280
const H = 160
const NS = Array.from({ length: 19 }, (_, i) => i + 2)
const ALPHAS = [1, 2, 3]
const tailText = (v) => (v < 0.001 ? 'under 0.001' : v.toFixed(3))

export default function QtCavity() {
  const [alpha, setAlpha] = useState(2)
  const [N, setN] = useState(5)
  const mean = alpha * alpha
  const s = scales({ W, H, x0: 1, x1: 21, y0: 0, y1: Math.max(4.5, mean * 1.15) })
  const bw = (s.sx(2) - s.sx(1)) * 0.7
  const cut = truncatedCoherentMeanN(N, alpha)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Amplitude alpha">
        {ALPHAS.map((a) => (
          <button key={a} type="button" aria-pressed={alpha === a} className={`fig-dm-chip${alpha === a ? ' is-on' : ''}`} onClick={() => setAlpha(a)}>
            α = {a}
          </button>
        ))}
      </div>
      <label className="fig-dm-slider">
        <span>Cut N</span>
        <input type="range" min={2} max={20} step={1} value={N} onChange={(e) => setN(Number(e.target.value))} aria-label="Number of cavity levels N" />
        <b>{N}</b>
      </label>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`With alpha ${alpha}, a cut at ${N} levels gives mean photon number ${cut.toFixed(3)} against the true ${mean}.`}>
        <Axes s={s} xTicks={[2, 5, 10, 15, 20]} yTicks={[0, Math.round(mean)]} xLabel="N" yLabel="⟨n⟩" />
        {NS.map((n) => {
          const v = truncatedCoherentMeanN(n, alpha)
          return (
            <rect key={n} x={s.sx(n) - bw / 2} y={s.sy(v)} width={bw} height={s.sy(0) - s.sy(v)}
              fill={n === N ? 'var(--signal)' : 'var(--ch-accent)'} opacity={n === N ? 1 : 0.55} />
          )
        })}
        <line x1={s.left} y1={s.sy(mean)} x2={s.right} y2={s.sy(mean)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
      </svg>

      <p className="fig-dm-readout">
        <span>⟨n⟩ at N = {N}: <b>{cut.toFixed(3)}</b></span>
        <span>True |α|²: <b>{mean}</b></span>
        <span>Poisson weight past the cut: <b>{tailText(poissonTail(alpha, N))}</b></span>
      </p>
      <SettledReadout text={`Alpha ${alpha}, cut ${N}: mean photon number ${cut.toFixed(3)}, true ${mean}.`} />
    </div>
  )
}
