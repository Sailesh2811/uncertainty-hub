import { useState } from 'react'
import {
  KETS, mixEnsemble, blochOf, probabilityOf, ketFromAngles, densityOf,
} from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the Born rule read off ρ.
 *
 * Pick a preparation and a measurement direction in the x-z plane. The
 * probability of the + outcome is ⟨φ|ρ|φ⟩, where |φ⟩ is the state pointing
 * along the chosen direction. The second readout computes the same number
 * the long way, as the weighted average of what each prepared state would
 * give. The two always agree, which is why ρ is enough to predict every
 * measurement.
 */

const PREPS = [
  { id: 'plus', label: '|+⟩ for sure', members: [{ p: 1, key: '|+>' }] },
  { id: 'mix', label: '|0⟩ (3/4) or |+⟩ (1/4)', members: [{ p: 0.75, key: '|0>' }, { p: 0.25, key: '|+>' }] },
  { id: 'centre', label: '|0⟩ or |1⟩, half each', members: [{ p: 0.5, key: '|0>' }, { p: 0.5, key: '|1>' }] },
]

const C = 110
const R = 84
const proj = (r) => ({ x: C + R * r.x, y: C - R * r.z })

/** The pure state along direction α, measured from +z toward +x. */
function axisKet(alphaDeg) {
  const a = ((alphaDeg % 360) + 360) % 360
  return a <= 180 ? ketFromAngles((a * Math.PI) / 180, 0) : ketFromAngles(((360 - a) * Math.PI) / 180, Math.PI)
}

export default function DmMeasure() {
  const [prepId, setPrepId] = useState('mix')
  const [alpha, setAlpha] = useState(45)
  const prep = PREPS.find((p) => p.id === prepId)
  const rho = mixEnsemble(prep.members.map((m) => ({ p: m.p, psi: KETS[m.key] })))
  const phi = axisKet(alpha)
  const fromRho = probabilityOf(rho, phi)
  const longWay = prep.members.reduce((s, m) => s + m.p * probabilityOf(densityOf(KETS[m.key]), phi), 0)
  const r = blochOf(rho)
  const a = (alpha * Math.PI) / 180
  const tip = { x: C + R * Math.sin(a), y: C - R * Math.cos(a) }
  const tail = { x: C - R * Math.sin(a), y: C + R * Math.cos(a) }
  const pr = proj(r)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Preparation">
          {PREPS.map((p) => (
            <button
              key={p.id} type="button" aria-pressed={p.id === prepId}
              className={`fig-dm-chip${p.id === prepId ? ' is-on' : ''}`}
              onClick={() => setPrepId(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Direction α</span>
          <input
            type="range" min="0" max="355" step="5" value={alpha}
            onChange={(e) => setAlpha(Number(e.target.value))}
            aria-label="Measurement direction alpha, from the z axis toward x"
            aria-valuetext={`alpha ${alpha} degrees`}
          />
          <b>{alpha}°</b>
        </label>
      </div>

      <svg className="fig-dm-disc" viewBox="0 0 220 220" role="img" aria-label="The x-z plane of the Bloch ball, the state, and the measurement direction">
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border)" />
        <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="var(--border)" />
        <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="var(--border)" />
        <text x={C} y="18" textAnchor="middle" fontSize="10" fill="var(--text-muted)">z</text>
        <text x="206" y={C + 4} fontSize="10" fill="var(--text-muted)">x</text>
        <line x1={tail.x} y1={tail.y} x2={tip.x} y2={tip.y} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <circle cx={tip.x} cy={tip.y} r="4" fill="var(--text-secondary)" />
        <text x={tip.x + (tip.x > C ? 6 : -6)} y={tip.y - 6} textAnchor={tip.x > C ? 'start' : 'end'} fontSize="10" fill="var(--text-secondary)">+</text>
        <line x1={C} y1={C} x2={pr.x} y2={pr.y} stroke="var(--ch-accent)" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx={pr.x} cy={pr.y} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>⟨φ|ρ|φ⟩ = <b>{fromRho.toFixed(3)}</b></span>
        <span>Average over the preparations = <b>{longWay.toFixed(3)}</b></span>
      </p>
      <SettledReadout
        text={`${prep.label}, direction ${alpha} degrees: probability of plus ${fromRho.toFixed(3)} from the matrix, ${longWay.toFixed(3)} from the preparations.`}
      />
    </div>
  )
}
