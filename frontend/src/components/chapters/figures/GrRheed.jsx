import { useState } from 'react'
import { growthRate, rheedIntensity } from '../../../lib/materials/growth.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { sig3 } from './grShared.js'

/**
 * Fig. - RHEED counts monolayers.
 *
 * The specular RHEED intensity over 12 s of growth, in the kinematic model.
 * Layer by layer, the top layer fills and empties once per monolayer, so the
 * intensity (1 − 2θ)² peaks at every completed layer: one period per
 * monolayer. Random deposition stacks atoms where they land and the
 * intensity e^(−4D) just decays. The cell chips set the rate, and with it
 * the period.
 */

const MODES = [
  { value: 'layer', label: 'Layer by layer' },
  { value: 'random', label: 'Random deposition' },
]
const CELLS = [
  { value: 1150, label: '1150 K' },
  { value: 1200, label: '1200 K' },
  { value: 1250, label: '1250 K' },
]
const W = 280
const H = 170
const TMAX = 12

export default function GrRheed() {
  const [mode, setMode] = useState('layer')
  const [T, setT] = useState(1200)
  const rate = growthRate(T)
  const s = scales({ W, H, padL: 26, padR: 8, padT: 8, padB: 26, x0: 0, x1: TMAX, y0: 0, y1: 1.05 })
  const d = path((t) => rheedIntensity(rate * t, mode), 0, TMAX, s.sx, s.sy, 600)
  const period = 1 / rate
  const peaks = mode === 'layer' ? Math.floor(TMAX / period) : 0
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Growth" options={MODES} value={mode} onChange={setMode} />
        <Chips label="Gallium cell" options={CELLS} value={T} onChange={setT} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={mode === 'layer' ? `The intensity oscillates with a period of ${sig3(period)} seconds.` : 'The intensity decays without oscillating.'}>
        <Axes s={s} xTicks={[0, 3, 6, 9, 12]} yTicks={[0, 1]} xLabel="time (s)" yLabel="intensity" />
        <path d={d} fill="none" stroke="var(--signal)" strokeWidth="1.5" />
      </svg>
      <p className="fig-dm-readout">
        <span>Rate: <b>{sig3(rate)} ML/s</b></span>
        <span>Period: <b>{mode === 'layer' ? `${sig3(period)} s` : 'no oscillation'}</b></span>
        {mode === 'layer' && <span>Monolayers in 12 s: <b>{peaks}</b></span>}
      </p>
    </div>
  )
}
