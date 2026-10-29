import { useState } from 'react'
import { coherentCentre, numberStats, photonNumbers } from '../../../lib/qm/harmonicOscillator.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a coherent state |α⟩ in phase space, and its photon numbers.
 *
 * Left: the centre (⟨ξ⟩, ⟨p⟩) goes round a circle of radius √2|α|, like a
 * classical oscillator, carrying the ground state's round blob of
 * uncertainty with it. Right: p(n) = e^(−|α|²)|α|^(2n)/n!, a Poisson
 * distribution with mean and variance |α|².
 */

const W = 300
const H = 160
const PS = 64
const CX = 80
const CY = 80
const R = 14
const NMAX = 15
const f2 = (v) => (Math.abs(v) < 5e-3 ? '0.00' : `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`)
const svgStyle = { maxWidth: '24rem', display: 'block', margin: '0 auto', width: '100%' }

export default function HoCoherent() {
  const [size, setSize] = useState(2)
  const [deg, setDeg] = useState(0)
  const wt = (deg * Math.PI) / 180
  const c = coherentCentre(size, 0, wt)
  const ps = photonNumbers(size, NMAX)
  const stats = numberStats(photonNumbers(size, 80))
  const pmax = Math.max(0.4, ...ps)
  const bx = 160
  const bw = (W - bx - 10) / (NMAX + 1)
  const by = (p) => 140 - (120 * p) / pmax

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>|α|</span>
          <input type="range" min="0" max="3" step="0.5" value={size} onChange={(e) => setSize(Number(e.target.value))}
            aria-label="Size of alpha" aria-valuetext={size.toFixed(1)} />
          <b>{size.toFixed(1)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>ωt</span>
          <input type="range" min="0" max="360" step="15" value={deg} onChange={(e) => setDeg(Number(e.target.value))}
            aria-label="Time omega t in degrees" aria-valuetext={`${deg} degrees`} />
          <b>{deg}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label={`Coherent state with size ${size}: centre at x ${c.x.toFixed(2)}, p ${c.p.toFixed(2)}; mean photon number ${stats.mean.toFixed(2)}.`}>
        <line x1={CX - PS} y1={CY} x2={CX + PS} y2={CY} stroke="var(--border-strong)" />
        <line x1={CX} y1={CY - PS} x2={CX} y2={CY + PS} stroke="var(--border-strong)" />
        <text x={CX + PS} y={CY + 10} fontSize="8" textAnchor="end" fill="var(--text-secondary)">⟨ξ⟩</text>
        <text x={CX + 4} y={CY - PS + 8} fontSize="8" fill="var(--text-secondary)">⟨p⟩</text>
        <circle cx={CX} cy={CY} r={Math.SQRT2 * size * R} fill="none" stroke="var(--text-muted)" strokeDasharray="3 3" />
        <circle cx={CX + c.x * R} cy={CY - c.p * R} r={R / Math.SQRT2} fill="var(--signal)" opacity="0.35" stroke="var(--signal)" />
        <circle cx={CX + c.x * R} cy={CY - c.p * R} r="2" fill="var(--signal)" />

        <line x1={bx} y1={140} x2={W - 8} y2={140} stroke="var(--border-strong)" />
        {ps.map((p, k) => (
          <rect key={k} x={bx + k * bw + 1} y={by(p)} width={bw - 2} height={140 - by(p)} fill="var(--ch-accent)" opacity="0.85" />
        ))}
        {[0, 5, 10, 15].map((k) => (
          <text key={k} x={bx + k * bw + bw / 2} y={151} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{k}</text>
        ))}
        <text x={W - 8} y={160} fontSize="8" textAnchor="end" fill="var(--text-secondary)">n</text>
        <text x={bx} y={14} fontSize="8" fill="var(--text-secondary)">p(n)</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Centre: <b>({f2(c.x)}, {f2(c.p)})</b></span>
        <span>Mean n: <b>{stats.mean.toFixed(2)}</b></span>
        <span>Variance: <b>{stats.variance.toFixed(2)}</b></span>
        <span>p(0): <b>{ps[0].toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Size ${size}, omega t ${deg} degrees: mean photon number ${stats.mean.toFixed(2)}, p(0) ${ps[0].toFixed(3)}.`} />
    </div>
  )
}
