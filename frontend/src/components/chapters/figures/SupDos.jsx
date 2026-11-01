import { useState } from 'react'
import { dosRatio, nisCurrent } from '../../../lib/materials/superconductivity.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Where the states went, and what a tunnel junction sees.
 *
 * Left: the superconducting density of states over the normal one,
 * |E|/√(E² − Δ²), zero inside the gap. Right: the current through a
 * normal-insulator-superconductor junction at T = 0 in units of Δ/(e Rn),
 * √(v² − 1) for v = eV/Δ above 1, beside the ohmic line of the normal state.
 */

const W = 300
const H = 160

export default function SupDos() {
  const [x, setX] = useState(1.1)
  const a = scales({ W: 150, H, padL: 24, padR: 8, padT: 10, padB: 26, x0: 0, x1: 3, y0: 0, y1: 4 })
  const b0 = scales({ W: 150, H, padL: 24, padR: 8, padT: 10, padB: 26, x0: 0, x1: 3, y0: 0, y1: 3 })
  const b = { ...b0, sx: (v) => 150 + b0.sx(v), left: 150 + b0.left, right: 150 + b0.right }
  const ns = dosRatio(x)
  const cur = nisCurrent(x)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="E/Δ or eV/Δ" value={x} min={0} max={3} step={0.1} onChange={setX} aria="Energy or bias in units of the gap" show={(v) => num(v, 1)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At ${num(x, 1)} gaps the density of states is ${num(ns, 3)} of the normal value and the tunnel current is ${num(cur, 3)}.`}>
        <Axes s={a} xTicks={[0, 1, 2, 3]} yTicks={[0, 1, 2, 4]} xLabel="E/Δ" yLabel="Ns/N0" />
        <line x1={a.left} y1={a.sy(1)} x2={a.right} y2={a.sy(1)} stroke="var(--text-muted)" strokeDasharray="3 3" />
        <path d={path((v) => dosRatio(v), 1.002, 3, a.sx, a.sy, 200, 0, 4)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <line x1={a.sx(0)} y1={a.sy(0)} x2={a.sx(1)} y2={a.sy(0)} stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <circle cx={a.sx(x)} cy={a.sy(Math.min(ns, 4))} r="2.8" fill="var(--ch-accent, var(--accent))" />
        <Axes s={b} xTicks={[0, 1, 2, 3]} yTicks={[0, 1, 2, 3]} xLabel="eV/Δ" yLabel="I e Rn/Δ" />
        <line x1={b.sx(0)} y1={b.sy(0)} x2={b.sx(3)} y2={b.sy(3)} stroke="var(--text-muted)" strokeDasharray="3 3" />
        <path d={path((v) => nisCurrent(v), 0, 3, b.sx, b.sy, 200)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <circle cx={b.sx(x)} cy={b.sy(cur)} r="2.8" fill="var(--ch-accent, var(--accent))" />
      </svg>
      <p className="fig-dm-readout">
        <span>Ns/N0: <b>{num(ns, 3)}</b></span>
        <span>NIS current: <b>{num(cur, 3)}</b> Δ/(e Rn)</span>
      </p>
    </div>
  )
}
