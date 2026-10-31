import { useState } from 'react'
import { curieM, curieX } from '../../../lib/materials/magnetism.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Curie paramagnetism. M/Ms = tanh(μB B/kT) for spin-1/2 moments
 * against B at 1, 2, 4 and 300 K. At room temperature the curve hugs zero;
 * at 1 K a few tesla line almost every moment up.
 */

const TEMPS = [1, 2, 4, 300]
const W = 280
const H = 170

export default function MgCurie() {
  const [T, setT] = useState(1)
  const [B, setB] = useState(1)
  const s = scales({ W, H, padL: 28, padR: 10, padT: 10, padB: 26, x0: 0, x1: 10, y0: 0, y1: 1.05 })
  const m = curieM(B, T)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Temperature" options={TEMPS.map((t) => ({ value: t, label: `${t} K` }))} value={T} onChange={setT} />
        <OsSlider label="Field B" value={B} min={0} max={10} step={0.5} onChange={setB} aria="Magnetic field in tesla" show={(v) => `${num(v, 1)} T`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At ${T} kelvin and ${B} tesla the magnetisation is ${num(m, 3)} of saturation.`}>
        <Axes s={s} xTicks={[0, 2, 4, 6, 8, 10]} yTicks={[0, 0.5, 1]} xLabel="B (T)" yLabel="M / Ms" />
        {TEMPS.map((t) => (
          <path key={t} d={path((b) => curieM(b, t), 0, 10, s.sx, s.sy, 120)} fill="none"
            stroke={t === T ? 'var(--ch-accent)' : 'var(--border-strong)'} strokeWidth={t === T ? 2 : 1} />
        ))}
        {TEMPS.map((t) => (
          <text key={`l${t}`} x={s.sx(9.8)} y={s.sy(curieM(9.8, t)) - 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t} K</text>
        ))}
        <circle cx={s.sx(B)} cy={s.sy(m)} r="3.5" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>μB B / kT: <b>{num(curieX(B, T), 4)}</b></span>
        <span>M / Ms: <b>{num(m, 3)}</b></span>
      </p>
    </div>
  )
}
