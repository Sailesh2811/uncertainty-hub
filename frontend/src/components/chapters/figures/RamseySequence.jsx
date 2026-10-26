import { useState } from 'react'
import { blochAfterStep, ramseyP1 } from '../../../lib/quantum/ramsey.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the interferometer on the Bloch sphere, one step at a time.
 *
 * Start at |0⟩ (north pole). The first π/2 pulse, a quarter turn about y,
 * lays the arrow on +x. The wait turns it by φ about z. The second π/2, a
 * quarter turn about −y, tips the x part back to the pole: the arrow ends at
 * (0, sin φ, cos φ), and P(1) = (1 − z)/2 = (1 − cos φ)/2. In circuit form the
 * same three steps are H, Rz(φ), H.
 */

const S = 220
const C = S / 2
const R = 78
// Oblique projection: x points out of the page, drawn down and to the left.
const proj = ([x, y, z]) => [C + R * (0.95 * y - 0.42 * x), C - R * (z - 0.3 * x)]

const STEPS = [
  { label: 'Start', gate: '|0⟩', note: 'The arrow is at the north pole, |0⟩.' },
  { label: 'π/2', gate: 'H', note: 'A quarter turn about y lays the arrow on +x: the equal superposition.' },
  { label: 'Wait', gate: 'Rz(φ)', note: 'The detuning turns the arrow by φ around the equator.' },
  { label: 'π/2', gate: 'H', note: 'A quarter turn about −y tips x back to the pole. Only the y part, sin φ, stays on the equator.' },
]

const ring = (f) => Array.from({ length: 73 }, (_, i) => proj(f((i / 72) * 2 * Math.PI)).join(',')).join(' ')

export default function RamseySequence() {
  const [step, setStep] = useState(3)
  const [deg, setDeg] = useState(90)
  const phi = (deg * Math.PI) / 180
  const v = blochAfterStep(step, phi)
  const [tx, ty] = proj(v)
  const p1 = step === 3 ? ramseyP1(phi) : step === 0 ? 0 : 0.5
  const fmt = (x) => `${x < -5e-4 ? '−' : ''}${Math.abs(x).toFixed(2)}`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Step of the sequence">
        {STEPS.map((s, i) => (
          <button key={s.label + i} type="button" aria-pressed={step === i} className={`fig-dm-chip${step === i ? ' is-on' : ''}`} onClick={() => setStep(i)}>
            {i}. {s.label} <span style={{ opacity: 0.7 }}>({s.gate})</span>
          </button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Phase φ</span>
          <input type="range" min="0" max="360" step="5" value={deg} onChange={(e) => setDeg(Number(e.target.value))}
            aria-label="Phase phi in degrees" aria-valuetext={`${deg} degrees`} />
          <b>{deg}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${S} ${S}`} role="img" style={{ maxWidth: '15rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Bloch sphere after step ${step}: vector x ${fmt(v[0])}, y ${fmt(v[1])}, z ${fmt(v[2])}.`}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border-strong)" />
        <polyline points={ring((t) => [Math.cos(t), Math.sin(t), 0])} fill="none" stroke="var(--border)" strokeDasharray="3 3" />
        {[[[0, 0, -1], [0, 0, 1], '|0⟩'], [[-1, 0, 0], [1, 0, 0], 'x'], [[0, -1, 0], [0, 1, 0], 'y']].map(([a, b, l]) => {
          const [x1, y1] = proj(a)
          const [x2, y2] = proj(b)
          return (
            <g key={l}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--border)" />
              <text x={x2 + (l === 'x' ? -12 : 4)} y={y2 + (l === '|0⟩' ? -4 : 12)} fontSize="10" fill="var(--text-muted)">{l}</text>
            </g>
          )
        })}
        <text x={proj([0, 0, -1])[0] + 4} y={proj([0, 0, -1])[1] + 12} fontSize="10" fill="var(--text-muted)">|1⟩</text>
        <line x1={C} y1={C} x2={tx} y2={ty} stroke="var(--ch-accent)" strokeWidth="2.5" />
        <circle cx={tx} cy={ty} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>{STEPS[step].note}</span>
        <span>Bloch vector: <b>({fmt(v[0])}, {fmt(v[1])}, {fmt(v[2])})</b></span>
        <span>P(1) = (1 − z)/2: <b>{p1.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Step ${step}, phase ${deg} degrees: P of 1 is ${p1.toFixed(3)}.`} />
    </div>
  )
}
