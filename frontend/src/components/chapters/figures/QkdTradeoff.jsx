import { useState } from 'react'
import { optimalGuess, axisAttack, INFO_CROSSING } from '../../../lib/quantum/qkdAttacks.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - information against disturbance.
 *
 * The curve is the most any attack on single qubits can learn, as the chance
 * of guessing a sifted bit, at disturbance D (Fuchs, Gisin, Griffiths, Niu and
 * Peres, 1997): 1/2 + √(D(1 − D)). Drag Eve's measurement axis θ, from Z
 * (0°) through the intermediate axis (45°) to X (90°): her point moves up and
 * down at D = 25% and never sideways, since every axis in this plane leaves
 * the same error. The dashed line is P = 1 − D; where it meets the curve,
 * Eve knows as much as Bob.
 */

const W = 300
const H = 190
const PAD = 34
const sx = (d) => PAD + ((W - 2 * PAD) * d) / 0.5
const sy = (p) => H - PAD - ((H - 2 * PAD) * (p - 0.5)) / 0.5

export default function QkdTradeoff() {
  const [deg, setDeg] = useState(0)
  const a = axisAttack((deg * Math.PI) / 180)
  const pts = []
  for (let i = 0; i <= 50; i++) pts.push(`${sx(i / 100)},${sy(optimalGuess(i / 100))}`)
  const cross = INFO_CROSSING

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Eve&apos;s axis θ</span>
          <input type="range" min="0" max="90" step="5" value={deg} onChange={(e) => setDeg(Number(e.target.value))}
            aria-label="Eve's measurement axis theta" aria-valuetext={`${deg} degrees`} />
          <b>{deg}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Guessing probability against disturbance. Eve measuring along ${deg} degrees guesses ${a.guess.toFixed(3)} at disturbance ${a.error.toFixed(3)}. The optimal curve gives ${optimalGuess(a.error).toFixed(3)} there.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[0, 0.1, 0.2, 0.3, 0.4, 0.5].map((t) => (
          <text key={t} x={sx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{`${Math.round(t * 100)}%`}</text>
        ))}
        {[0.5, 0.75, 1].map((t) => (
          <text key={t} x={PAD - 4} y={sy(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">disturbance D</text>
        <line x1={sx(0)} y1={sy(1)} x2={sx(0.5)} y2={sy(0.5)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={sx(0.42)} y={sy(0.58) + 14} fontSize="9" textAnchor="middle" fill="var(--text-muted)">1 − D</text>
        <polyline points={pts.join(' ')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(cross)} cy={sy(optimalGuess(cross))} r="3.5" fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" />
        <text x={sx(cross) + 6} y={sy(optimalGuess(cross)) + 14} fontSize="9" fill="var(--text-secondary)">14.6%</text>
        <line x1={sx(0.25)} y1={sy(0.75)} x2={sx(0.25)} y2={sy(optimalGuess(0.25))} stroke="var(--border)" />
        <circle cx={sx(0.25)} cy={sy(0.75)} r="3" fill="var(--text-muted)" />
        <circle cx={sx(a.error)} cy={sy(a.guess)} r="5" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Eve guesses <b>{a.guess.toFixed(3)}</b></span>
        <span>Error she leaves <b>{(100 * a.error).toFixed(1)}%</b></span>
        <span>Best possible at 25%: <b>{optimalGuess(0.25).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Axis ${deg} degrees: Eve guesses ${a.guess.toFixed(3)} and leaves ${(100 * a.error).toFixed(1)} percent errors.`} />
    </div>
  )
}
