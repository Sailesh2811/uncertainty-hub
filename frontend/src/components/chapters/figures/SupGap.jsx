import { useState } from 'react'
import { MATERIALS, gapRatio, gap0Ev, pairBreakingGhz } from '../../../lib/materials/superconductivity.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'
import { SUP_GAP_MATERIALS } from './supShared.js'

/**
 * Fig. - The BCS gap against temperature.
 *
 * Δ(T)/Δ(0) from the weak-coupling gap equation, solved numerically in
 * lib/materials/superconductivity.js. One curve serves every BCS metal; the
 * material sets only the scale, Δ(0) = 1.764 kTc.
 */

const W = 260
const H = 170
const GRID = [...Array.from({ length: 20 }, (_, i) => i * 0.05), 0.97, 0.99, 1]

export function GapCurve({ s, t }) {
  const d = GRID.map((x, i) => `${i ? 'L' : 'M'}${s.sx(x).toFixed(1)} ${s.sy(gapRatio(x)).toFixed(1)}`).join('')
  return (
    <g>
      <path d={d} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
      <circle cx={s.sx(t)} cy={s.sy(gapRatio(t))} r="3" fill="var(--ch-accent, var(--accent))" />
    </g>
  )
}

export default function SupGap() {
  const [mat, setMat] = useState('Al')
  const [t, setT] = useState(0.5)
  const d0 = gap0Ev(MATERIALS[mat].Tc)
  const dT = d0 * gapRatio(t)
  const s = scales({ W, H, padL: 26, padR: 10, padT: 10, padB: 26, x0: 0, x1: 1, y0: 0, y1: 1.05 })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Material" options={SUP_GAP_MATERIALS.map((k) => ({ value: k, label: MATERIALS[k].name }))} value={mat} onChange={setMat} />
        <OsSlider label="T/Tc" value={t} min={0} max={1} step={0.05} onChange={setT} aria="Temperature as a fraction of Tc" show={(v) => num(v, 2)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`BCS gap against temperature. At T/Tc = ${num(t, 2)} the gap is ${num(gapRatio(t), 3)} of its zero temperature value.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="T/Tc" yLabel="Δ(T)/Δ(0)" />
        <GapCurve s={s} t={t} />
      </svg>
      <p className="fig-dm-readout">
        <span>Δ(T)/Δ(0): <b>{num(gapRatio(t), 3)}</b></span>
        <span>Δ(0): <b>{num(d0 * 1e6, 1)}</b> µeV</span>
        <span>Δ(T): <b>{num(dT * 1e6, 1)}</b> µeV</span>
        <span>2Δ(0)/h: <b>{num(pairBreakingGhz(d0), 1)}</b> GHz</span>
      </p>
    </div>
  )
}
