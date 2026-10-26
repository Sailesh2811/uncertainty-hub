import { useState } from 'react'
import { ramseyP1, fringeSlope } from '../../../lib/quantum/ramsey.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the fringe, against phase, wait or detuning.
 *
 * P(1) = (1 − C cos φ)/2 with φ = 2πδτ. Scanning τ at a fixed δ, or δ at a
 * fixed τ, traces the same curve with a different axis. The steepest points
 * are at φ = π/2 + kπ, where the slope is C/2. Contrast C below 1 squeezes the
 * curve towards ½.
 */

const W = 300
const H = 160
const PAD = 30
const MODES = [
  { id: 'phase', label: 'against φ', max: 4 * Math.PI, phi: (u) => u, unit: 'rad', fmt: (u) => `${u.toFixed(2)} rad`, ticks: [[0, '0'], [Math.PI, 'π'], [2 * Math.PI, '2π'], [3 * Math.PI, '3π'], [4 * Math.PI, '4π']] },
  { id: 'tau', label: 'against τ (δ = 250 kHz)', max: 8, phi: (u) => 2 * Math.PI * 250e3 * u * 1e-6, unit: 'µs', fmt: (u) => `${u.toFixed(2)} µs`, ticks: [[0, '0'], [2, '2 µs'], [4, '4 µs'], [6, '6 µs'], [8, '8 µs']] },
  { id: 'delta', label: 'against δ (τ = 2 µs)', max: 1000, phi: (u) => 2 * Math.PI * u * 1e3 * 2e-6, unit: 'kHz', fmt: (u) => `${u.toFixed(0)} kHz`, ticks: [[0, '0'], [250, '250'], [500, '500'], [750, '750'], [1000, '1000 kHz']] },
]

export default function RamseyFringe() {
  const [mode, setMode] = useState('phase')
  const [c, setC] = useState(1)
  const [frac, setFrac] = useState(0.125)
  const m = MODES.find((x) => x.id === mode)
  const sx = (u) => PAD + ((W - 2 * PAD) * u) / m.max
  const sy = (p) => H - PAD - (H - 2 * PAD) * p
  const pts = Array.from({ length: 241 }, (_, i) => {
    const u = (m.max * i) / 240
    return `${sx(u)},${sy(ramseyP1(m.phi(u), c))}`
  }).join(' ')
  const u = m.max * frac
  const phi = m.phi(u)
  const p = ramseyP1(phi, c)
  const slope = fringeSlope(phi, c)
  const steep = [0.5, 1.5, 2.5, 3.5].map((k) => k * Math.PI)
  const uOf = (ph) => (m.max * ph) / m.phi(m.max)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Horizontal axis">
        {MODES.map((x) => (
          <button key={x.id} type="button" aria-pressed={mode === x.id} className={`fig-dm-chip${mode === x.id ? ' is-on' : ''}`} onClick={() => setMode(x.id)}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Contrast C</span>
          <input type="range" min="0.1" max="1" step="0.05" value={c} onChange={(e) => setC(Number(e.target.value))}
            aria-label="Contrast C" aria-valuetext={c.toFixed(2)} />
          <b>{c.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Point</span>
          <input type="range" min="0" max="1" step="0.005" value={frac} onChange={(e) => setFrac(Number(e.target.value))}
            aria-label="Position along the fringe" aria-valuetext={m.fmt(u)} />
          <b>{m.fmt(u)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Fringe with contrast ${c.toFixed(2)}. At the marked point P of 1 is ${p.toFixed(3)} and the slope is ${slope.toFixed(3)} per radian.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={sy(0.5)} x2={W - PAD} y2={sy(0.5)} stroke="var(--border)" strokeDasharray="2 3" />
        {[0, 0.5, 1].map((t) => (
          <text key={t} x={PAD - 4} y={sy(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        {m.ticks.map(([t, l]) => (
          <text key={l} x={sx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{l}</text>
        ))}
        <text x={8} y={PAD - 8} fontSize="10" fill="var(--text-secondary)">P(1)</text>
        {steep.map((ph) => (
          <circle key={ph} cx={sx(uOf(ph))} cy={sy(0.5)} r="3" fill="none" stroke="var(--signal)" />
        ))}
        <polyline points={pts} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(u)} cy={sy(p)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>φ: <b>{phi.toFixed(3)} rad</b></span>
        <span>P(1): <b>{p.toFixed(3)}</b></span>
        <span>Slope dP/dφ: <b>{slope < -5e-4 ? '−' : ''}{Math.abs(slope).toFixed(3)}</b> (steepest C/2 = {(c / 2).toFixed(3)})</span>
      </p>
      <SettledReadout text={`Phase ${phi.toFixed(2)} radians: P of 1 is ${p.toFixed(3)}, slope ${slope.toFixed(3)}.`} />
    </div>
  )
}
