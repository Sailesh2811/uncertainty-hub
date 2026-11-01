import { useState } from 'react'
import { coherenceFactor, signCorrect } from '../../../lib/sensing/measurementTheory.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { svgStyle, scales } from './deShared.js'

/**
 * Fig. - information against disturbance for the Gaussian meter.
 *
 * Each meter spread σ gives one point: across, the chance Φ(1/σ) that one
 * reading names the right state; up, the coherence factor exp(−1/(2σ²)) an
 * average state keeps. The curve runs from the top left (σ large: no
 * information, no disturbance) to the bottom right (σ small: full
 * information, all coherence gone). No meter reaches the top right.
 */

const W = 260
const H = 170
const SIGMAS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 8]

export default function MtTradeoff() {
  const [k, setK] = useState(3)
  const sigma = SIGMAS[k]
  const s = scales({ W, H, padL: 30, padB: 26, x0: 0.5, x1: 1, y0: 0, y1: 1 })
  let d = ''
  for (let i = 0; i <= 200; i += 1) {
    const sg = 0.2 * Math.exp((Math.log(40) * i) / 200)
    d += `${i ? 'L' : 'M'}${s.sx(signCorrect(sg)).toFixed(1)} ${s.sy(coherenceFactor(sg)).toFixed(1)}`
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="meter spread σ" value={k} min={0} max={SIGMAS.length - 1} step={1} onChange={setK}
          aria="Meter spread sigma for the trade-off" show={(i) => String(SIGMAS[i])} valueText={`sigma ${sigma}`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Information against disturbance. At spread ${sigma}, the sign is right with probability ${signCorrect(sigma).toFixed(3)} and the coherence factor is ${coherenceFactor(sigma).toFixed(3)}.`}>
        <Axes s={s} xTicks={[0.5, 0.75, 1]} yTicks={[0, 0.5, 1]} xLabel="chance the reading is right" yLabel="coherence kept" />
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(1)} cy={s.sy(1)} r="4" fill="none" stroke="var(--text-muted)" strokeDasharray="2 2" />
        <text x={s.sx(1) - 6} y={s.sy(1) + 14} fontSize="8" textAnchor="end" fill="var(--text-muted)">out of reach</text>
        <circle cx={s.sx(signCorrect(sigma))} cy={s.sy(coherenceFactor(sigma))} r="4.5" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Right: <b>{signCorrect(sigma).toFixed(3)}</b></span>
        <span>Coherence kept: <b>{coherenceFactor(sigma).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Spread ${sigma}: right ${signCorrect(sigma).toFixed(3)}, coherence kept ${coherenceFactor(sigma).toFixed(3)}.`} />
    </div>
  )
}
