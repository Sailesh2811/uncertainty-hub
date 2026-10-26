import { useState } from 'react'
import { CS_HZ, SR_HZ, ramseyFringe, fringeWidth, errorSignal, sci } from '../../../lib/quantum/fieldSensors.js'
import { pathOf } from './fieldAxes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the clock lock.
 *
 * The Ramsey fringe P(δ) = ½(1 + cos 2πδT) against the oscillator's
 * detuning δ from the atoms. The clock probes on both sides of the central
 * fringe, at δ ± 1/(4T), where the slope is steepest. The difference of the
 * two probabilities is the error signal: zero on the atomic line, and its
 * sign says which way to steer. The fringe half width 1/(2T) is the same for
 * caesium and strontium; divided by ν it is not.
 */

const W = 300
const H = 160
const L = 30
const R = 12
const TOP = 14
const B = 30

const ATOMS = [
  { id: 'cs', label: 'Caesium 9.19 GHz', nu: CS_HZ },
  { id: 'sr', label: 'Strontium 429 THz', nu: SR_HZ },
]

export default function FieldClockLoop() {
  const [atom, setAtom] = useState('cs')
  const [T, setT] = useState(0.5)
  const [delta, setDelta] = useState(0.1)
  const nu = ATOMS.find((a) => a.id === atom).nu
  const span = 2 / T
  const sx = (d) => L + ((d + span) / (2 * span)) * (W - L - R)
  const sy = (p) => H - B - p * (H - B - TOP)
  const pts = Array.from({ length: 241 }, (_, i) => {
    const d = -span + (2 * span * i) / 240
    return [sx(d), sy(ramseyFringe(d, T))]
  })
  const q = 1 / (4 * T)
  const pLo = ramseyFringe(delta - q, T)
  const pHi = ramseyFringe(delta + q, T)
  const err = errorSignal(delta, T)
  const width = fringeWidth(T)
  const steer = Math.abs(err) < 1e-3 ? 'locked on the line' : err < 0 ? 'oscillator high: steer down' : 'oscillator low: steer up'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Clock atom">
          {ATOMS.map((a) => (
            <button key={a.id} type="button" className={`fig-dm-chip${atom === a.id ? ' is-on' : ''}`}
              aria-pressed={atom === a.id} onClick={() => setAtom(a.id)}>{a.label}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Ramsey T</span>
          <input type="range" min="0.05" max="1" step="0.05" value={T} onChange={(e) => { setT(Number(e.target.value)); setDelta(0) }}
            aria-label="Ramsey time T" aria-valuetext={`${T.toFixed(2)} s`} />
          <b>{T.toFixed(2)} s</b>
        </label>
        <label className="fig-dm-slider">
          <span>Detuning δ</span>
          <input type="range" min={-0.5 / T} max={0.5 / T} step={0.01 / T} value={delta} onChange={(e) => setDelta(Number(e.target.value))}
            aria-label="Oscillator detuning delta" aria-valuetext={`${delta.toFixed(2)} Hz`} />
          <b>{delta.toFixed(2)} Hz</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Ramsey fringe. Detuning ${delta.toFixed(2)} hertz, error signal ${err.toFixed(3)}, ${steer}.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border)" />
        <line x1={sx(0)} y1={TOP} x2={sx(0)} y2={H - B} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={sx(0)} y={H - B + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">atomic line</text>
        <text x={(L + W - R) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">oscillator detuning δ</text>
        <text x={L - 4} y={sy(1) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">1</text>
        <text x={L - 4} y={sy(0) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">0</text>
        <path d={pathOf(pts)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={sx(delta)} y1={TOP} x2={sx(delta)} y2={H - B} stroke="var(--signal)" strokeWidth="1.5" />
        <circle cx={sx(delta - q)} cy={sy(pLo)} r="4" fill="var(--signal)" />
        <circle cx={sx(delta + q)} cy={sy(pHi)} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>P left, right: <b>{pLo.toFixed(3)}, {pHi.toFixed(3)}</b></span>
        <span>Error: <b>{err.toFixed(3)}</b>, {steer}</span>
        <span>Half width 1/(2T): <b>{width.toFixed(2)} Hz</b></span>
        <span>As a fraction of ν: <b>{sci(width / nu)}</b></span>
      </p>
      <SettledReadout text={`Detuning ${delta.toFixed(2)} hertz: error ${err.toFixed(3)}, ${steer}. Fractional width ${sci(width / nu)}.`} />
    </div>
  )
}
