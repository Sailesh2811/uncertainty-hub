import { useState } from 'react'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { dressedEnergies, dressedWeight, fmt } from '../../../lib/optics/lightMatter.js'

/**
 * Fig. the Jaynes-Cummings ladder. For the blocks n = 0, 1, 2, the two
 * dressed energies ±½√(δ² + 4g²(n + 1)) against the atom-cavity detuning
 * δ = ω0 − ωc, in units of g, measured from the middle of each block. The
 * dashed lines are the bare energies ±δ/2 they would have with g = 0. The
 * slider sets δ; the readout gives the n = 0 splitting and how much of
 * |e, 0⟩ the upper dressed state holds.
 */

const W = 300
const H = 170
const COLS = ['var(--ch-accent)', 'var(--text-secondary)', 'var(--text-muted)']

export default function LmLadder() {
  const [det, setDet] = useState(0)
  const s = scales({ W, H, x0: -6, x1: 6, y0: -4.2, y1: 4.2 })
  const e0 = dressedEnergies(0, 1, det)
  const wE = dressedWeight(0, 1, det)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="δ / g" value={det} min={-6} max={6} step={0.5} onChange={setDet} aria="Atom cavity detuning in units of g" show={(v) => fmt(v, 1)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Dressed energies against detuning for n = 0, 1 and 2. At δ = ${fmt(det, 1)} g the n = 0 splitting is ${fmt(e0.splitting, 2)} g.`}>
        <Axes s={s} xTicks={[-6, -3, 0, 3, 6]} fmtX={(t) => (t < 0 ? `−${-t}` : String(t))} yTicks={[-4, -2, 0, 2, 4]} fmtY={(t) => (t < 0 ? `−${-t}` : String(t))} xLabel="δ / g" yLabel="E / g" />
        <path d={path((x) => x / 2, -6, 6, s.sx, s.sy)} fill="none" stroke="var(--border-strong)" strokeDasharray="3 3" />
        <path d={path((x) => -x / 2, -6, 6, s.sx, s.sy)} fill="none" stroke="var(--border-strong)" strokeDasharray="3 3" />
        {[2, 1, 0].map((n) => (
          <g key={n}>
            <path d={path((x) => dressedEnergies(n, 1, x).plus, -6, 6, s.sx, s.sy)} fill="none" stroke={COLS[n]} strokeWidth={n === 0 ? 2 : 1.2} />
            <path d={path((x) => dressedEnergies(n, 1, x).minus, -6, 6, s.sx, s.sy)} fill="none" stroke={COLS[n]} strokeWidth={n === 0 ? 2 : 1.2} />
            <text x={s.sx(0) + 3} y={s.sy(dressedEnergies(n, 1, 0).plus) - 3} fontSize="7.5" fill={COLS[n]}>n = {n}</text>
          </g>
        ))}
        <line x1={s.sx(det)} y1={s.top} x2={s.sx(det)} y2={s.bottom} stroke="var(--signal)" strokeWidth="0.8" />
      </svg>
      <p className="fig-dm-readout">
        <span>Splitting, n = 0: <b>{fmt(e0.splitting, 2)} g</b></span>
        <span>|e, 0⟩ in the upper state: <b>{fmt(wE)}</b></span>
      </p>
      <SettledReadout text={`Detuning ${fmt(det, 1)} g: splitting ${fmt(e0.splitting, 2)} g, upper state ${fmt(wE)} excited atom.`} />
    </div>
  )
}
