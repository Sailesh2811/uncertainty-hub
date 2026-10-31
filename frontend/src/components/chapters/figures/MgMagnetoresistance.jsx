import { useState } from 'react'
import { MR_PRESETS, magnetoresistance } from '../../../lib/materials/magnetism.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { num, whole } from './nlShared.js'

/**
 * Fig. - Magnetoresistance from two kinds of carrier. One band gives none:
 * the Hall field cancels the magnetic force exactly. Equal numbers of
 * electrons and holes (compensated) give (μB)² without limit. Half as many
 * holes gives a rise that levels off near 800%. Mobility 1 m²/(V s) for all.
 */

const W = 280
const H = 180
const MAX = 10 // the plot's top, as a ratio (1000%)

export default function MgMagnetoresistance() {
  const [key, setKey] = useState('compensated')
  const [B, setB] = useState(1)
  const s = scales({ W, H, padL: 34, padR: 10, padT: 10, padB: 26, x0: 0, x1: 5, y0: 0, y1: MAX })
  const mr = magnetoresistance(MR_PRESETS[key].bands, B)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Carriers" options={Object.entries(MR_PRESETS).map(([k, v]) => ({ value: k, label: v.label }))} value={key} onChange={setKey} />
        <OsSlider label="Field B" value={B} min={0} max={5} step={0.5} onChange={setB} aria="Magnetic field in tesla" show={(v) => `${num(v, 1)} T`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`${MR_PRESETS[key].label} at ${B} tesla: magnetoresistance ${whole(mr * 100)} percent.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3, 4, 5]} yTicks={[0, 5, 10]} fmtY={(v) => `${v * 100}%`} xLabel="B (T)" yLabel="MR" />
        {Object.keys(MR_PRESETS).map((k) => (
          <path key={k} d={path((b) => magnetoresistance(MR_PRESETS[k].bands, b), 0, 5, s.sx, s.sy, 150, 0, MAX)} fill="none"
            stroke={k === key ? 'var(--ch-accent)' : 'var(--border-strong)'} strokeWidth={k === key ? 2 : 1} />
        ))}
        {mr <= MAX && <circle cx={s.sx(B)} cy={s.sy(mr)} r="3.5" fill="var(--signal)" />}
      </svg>
      <p className="fig-dm-readout">
        <span>Magnetoresistance: <b>{num(mr * 100, 1)}%</b></span>
      </p>
    </div>
  )
}
