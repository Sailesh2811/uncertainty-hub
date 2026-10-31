import { useState } from 'react'
import { g1Mag } from '../../../lib/optics/coherence.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './ocShared.js'

/**
 * Fig. - first-order coherence |g1(τ)| against delay for a Lorentzian and a
 * Gaussian line with the same coherence time τc (here 1 ps), and the fringe
 * visibility each gives at the chosen delay τ.
 */

const W = 300
const H = 160
const TC = 1

export default function OcFirstOrder() {
  const [tau, setTau] = useState(1)
  const s = scales({ W, H, x0: 0, x1: 3, y0: 0, y1: 1.05 })
  const vl = g1Mag('lorentzian', tau, TC)
  const vg = g1Mag('gaussian', tau, TC)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Delay τ (ps)" value={tau} min={0} max={3} step={0.1} onChange={setTau} aria="Delay tau in picoseconds" show={(v) => v.toFixed(1)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Visibility against delay for a coherence time of 1 picosecond. At a delay of ${tau.toFixed(1)} picoseconds the Lorentzian line gives ${fmt(vl)} and the Gaussian line ${fmt(vg)}.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[0, 0.5, 1]} xLabel="τ (ps)" yLabel="|g1(τ)|" fmtY={(v) => v.toFixed(1)} />
        <path d={path((t) => g1Mag('lorentzian', t, TC), 0, 3, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((t) => g1Mag('gaussian', t, TC), 0, 3, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeWidth="2" strokeDasharray="5 3" />
        <line x1={s.sx(tau)} y1={s.top} x2={s.sx(tau)} y2={s.bottom} stroke="var(--border-strong)" strokeDasharray="2 2" />
        <circle cx={s.sx(tau)} cy={s.sy(vl)} r="3.5" fill="var(--ch-accent)" />
        <circle cx={s.sx(tau)} cy={s.sy(vg)} r="3.5" fill="var(--text-secondary)" />
        <text x={s.right} y={s.top + 16} fontSize="8" textAnchor="end" fill="var(--ch-accent)">Lorentzian</text>
        <text x={s.right} y={s.top + 27} fontSize="8" textAnchor="end" fill="var(--text-secondary)">Gaussian (dashed)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Lorentzian visibility: <b>{fmt(vl)}</b></span>
        <span>Gaussian visibility: <b>{fmt(vg)}</b></span>
      </p>
      <SettledReadout text={`Delay ${tau.toFixed(1)} picoseconds: visibility ${fmt(vl)} for the Lorentzian line, ${fmt(vg)} for the Gaussian line.`} />
    </div>
  )
}
