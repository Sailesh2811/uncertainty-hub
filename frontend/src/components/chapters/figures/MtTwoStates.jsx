import { useState } from 'react'
import { deg, overlapOf, helstromSuccess, zGuessSuccess, unambiguous } from '../../../lib/sensing/measurementTheory.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { svgStyle } from './deShared.js'

/**
 * Fig. - two states that overlap cannot be told apart for sure.
 *
 * Left: |ψ1⟩ = |0⟩ and |ψ2⟩ at Bloch angle θ, drawn on the x-z circle of the
 * Bloch sphere. Right: three ways to guess, as bars of success probability:
 * a fixed Z measurement, Helstrom's best guess ½(1 + √(1 − s²)), and the
 * never-wrong measurement, whose success is 1 − s and whose remainder is
 * "don't know".
 */

const S = 130
const R = 50
const C = S / 2
const W = 190
const H = 130
const BAR = 30
const pct = (v) => v.toFixed(3)

export default function MtTwoStates() {
  const [d, setD] = useState(90)
  const th = deg(d)
  const s = overlapOf(th)
  const rows = [
    { label: 'Z guess', v: zGuessSuccess(th) },
    { label: 'Best guess', v: helstromSuccess(s) },
    { label: 'Never wrong', v: unambiguous(s).success },
  ]
  const sy = (v) => H - 22 - (H - 40) * v

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="angle θ (°)" value={d} min={0} max={180} step={5} onChange={setD} aria="Bloch angle theta between the two states in degrees" show={(v) => `${v}°`} />
      </div>

      <div className="fig-dm-two">
        <svg viewBox={`0 0 ${S} ${S}`} style={svgStyle(9)} role="img"
          aria-label={`Two states ${d} degrees apart on the Bloch circle. Their overlap is ${pct(s)}.`}>
          <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border-strong)" />
          <text x={C} y={C - R - 5} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|0⟩</text>
          <text x={C} y={C + R + 12} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">|1⟩</text>
          <line x1={C} y1={C} x2={C} y2={C - R} stroke="var(--ch-accent)" strokeWidth="2" />
          <line x1={C} y1={C} x2={C + R * Math.sin(th)} y2={C - R * Math.cos(th)} stroke="var(--signal)" strokeWidth="2" />
          <text x={C + (R + 9) * Math.sin(th)} y={C - (R + 9) * Math.cos(th) + 3} fontSize="9" textAnchor="middle" fill="var(--signal)">ψ2</text>
        </svg>

        <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(12)} role="img"
          aria-label={rows.map((r) => `${r.label} ${pct(r.v)}`).join(', ')}>
          <line x1={10} y1={sy(0)} x2={W - 10} y2={sy(0)} stroke="var(--border-strong)" />
          <line x1={10} y1={sy(1)} x2={W - 10} y2={sy(1)} stroke="var(--border)" strokeDasharray="2 3" />
          <line x1={10} y1={sy(0.5)} x2={W - 10} y2={sy(0.5)} stroke="var(--border)" strokeDasharray="2 3" />
          {rows.map((r, i) => {
            const x = 22 + i * (BAR + 28)
            return (
              <g key={r.label}>
                <rect x={x} y={sy(r.v)} width={BAR} height={sy(0) - sy(r.v)} fill={i === 1 ? 'var(--signal)' : 'var(--ch-accent)'} opacity="0.85" />
                <text x={x + BAR / 2} y={sy(r.v) - 4} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{pct(r.v)}</text>
                <text x={x + BAR / 2} y={H - 8} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{r.label}</text>
              </g>
            )
          })}
        </svg>
      </div>

      <p className="fig-dm-readout">
        <span>Overlap |⟨ψ1|ψ2⟩|: <b>{pct(s)}</b></span>
        <span>Best guess: <b>{pct(helstromSuccess(s))}</b></span>
        <span>Never wrong, but unsure: <b>{pct(unambiguous(s).inconclusive)}</b></span>
      </p>
      <SettledReadout text={`States ${d} degrees apart: overlap ${pct(s)}, best guess ${pct(helstromSuccess(s))}, Z guess ${pct(zGuessSuccess(th))}.`} />
    </div>
  )
}
