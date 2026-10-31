import { useState } from 'react'
import { misalignment, driftErrors } from '../../../lib/qcomm/polarisation.js'
import { svgStyle, lin } from './snScales.js'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Fibre drift as a turn of the sphere.
 *
 * A stretch of birefringent fibre turns every state about one axis of the
 * sphere, here S1. H and V lie on that axis and are untouched; D and A are
 * carried round by the turn Δ, and Bob, measuring in the old D/A frame,
 * errs with probability sin²(Δ/2). The curve is that error. 20° gives
 * 3.02%, 90° gives 50%, and the 3.3% misalignment error of QKD in Practice
 * is a turn of 20.9°.
 */

const W = 250
const H = 140

export default function PoDrift() {
  const [turn, setTurn] = useState(20)
  const left = 30
  const right = W - 10
  const top = 10
  const bottom = H - 24
  const sx = lin(0, 90, left, right)
  const sy = lin(0, 0.5, bottom, top)
  let d = ''
  for (let a = 0; a <= 90; a += 1) d += `${a ? 'L' : 'M'}${sx(a).toFixed(1)} ${sy(misalignment(a)).toFixed(1)}`
  const e = driftErrors(turn)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Fibre turn Δ" value={turn} min={0} max={90} step={5} onChange={setTurn} aria="Fibre turn on the sphere" show={(t) => `${t}°`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`A turn of ${turn} degrees: H/V error ${num(100 * e.HV, 2)} percent, D/A error ${num(100 * e.DA, 2)} percent.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 0.25, 0.5].map((v) => (
          <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{`${v * 100}%`}</text>
        ))}
        {[0, 30, 60, 90].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{`${v}°`}</text>
        ))}
        <text x={right} y={bottom + 21} fontSize="8" textAnchor="end" fill="var(--text-secondary)">turn Δ on the sphere</text>
        <text x={left + 4} y={top + 6} fontSize="8" fill="var(--text-secondary)">D/A error</text>
        <path d={d} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth={1.6} />
        <line x1={sx(0)} y1={sy(0) - 1} x2={sx(90)} y2={sy(0) - 1} stroke="var(--text-secondary)" strokeDasharray="3 2" />
        <text x={sx(90)} y={sy(0) - 4} fontSize="7" textAnchor="end" fill="var(--text-secondary)">H/V error 0</text>
        <circle cx={sx(turn)} cy={sy(e.DA)} r={3} fill="var(--ch-accent, var(--accent))" />
      </svg>
      <p className="fig-dm-readout">
        <span>H/V error: <b>{num(100 * e.HV, 2)}%</b></span>
        <span>D/A error: <b>{num(100 * e.DA, 2)}%</b></span>
      </p>
    </div>
  )
}
