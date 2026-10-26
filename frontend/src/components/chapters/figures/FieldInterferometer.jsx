import { useState } from 'react'
import { G0, MICROGAL, interferometerPhase, phasePerAccel, sci } from '../../../lib/quantum/fieldSensors.js'
import { pathOf } from './fieldAxes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the Kasevich-Chu interferometer in space and time.
 *
 * Height against time, drawn to show the shape and not to scale. A π/2
 * pulse at t = 0 gives one arm a two-photon kick; a π pulse at T swaps the
 * arms' momenta; a π/2 pulse at 2T recombines them. Both arms fall under
 * gravity. The readout is φ = k_eff g T² for rubidium (k_eff = 4π/780 nm).
 */

const W = 300
const H = 170
const L = 20
const R = 20
const TOP = 22
const B = 26

export default function FieldInterferometer() {
  const [T, setT] = useState(0.1)
  const phi = interferometerPhase(G0, T)
  const per = phasePerAccel(T)
  const tmax = 0.3
  // shape only: horizontal position grows with T, the kick separation is fixed on screen
  const sx = (t) => L + (t / (2 * tmax)) * (W - L - R)
  const fall = (t) => 0.35 * (t / tmax) ** 2 // a falling parabola, screen units of height
  const sy = (z) => TOP + (H - TOP - B) * (0.15 + z)
  const kick = 0.32 * (T / tmax) + 0.05
  const steps = 40
  const upper = []
  const lower = []
  for (let i = 0; i <= steps; i += 1) {
    const t = (2 * T * i) / steps
    const sep = t <= T ? kick * (t / T) : kick * ((2 * T - t) / T)
    upper.push([sx(t), sy(fall(t) - sep)])
    lower.push([sx(t), sy(fall(t))])
  }
  const pulses = [
    { t: 0, label: 'π/2' },
    { t: T, label: 'π' },
    { t: 2 * T, label: 'π/2' },
  ]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Pulse gap T</span>
          <input type="range" min="0.01" max="0.3" step="0.01" value={T} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Pulse separation T" aria-valuetext={`${T.toFixed(2)} s`} />
          <b>{T.toFixed(2)} s</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Two atom paths split at time zero, swapped at T and recombined at 2T, with T ${T.toFixed(2)} seconds. Phase ${sci(phi)} radians.`}>
        {pulses.map((p) => (
          <g key={p.t}>
            <line x1={sx(p.t)} y1={TOP - 6} x2={sx(p.t)} y2={H - B} stroke="var(--signal)" strokeDasharray="3 3" />
            <text x={sx(p.t)} y={TOP - 9} fontSize="9" textAnchor="middle" fill="var(--signal)">{p.label}</text>
          </g>
        ))}
        <path d={pathOf(upper)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={pathOf(lower)} fill="none" stroke="var(--text-secondary)" strokeWidth="2" />
        <text x={sx(0)} y={H - 8} fontSize="8" textAnchor="middle" fill="var(--text-muted)">0</text>
        <text x={sx(T)} y={H - 8} fontSize="8" textAnchor="middle" fill="var(--text-muted)">T</text>
        <text x={sx(2 * T)} y={H - 8} fontSize="8" textAnchor="middle" fill="var(--text-muted)">2T</text>
        <text x={W - R} y={H - 8} fontSize="8" textAnchor="end" fill="var(--text-muted)">time, not to scale</text>
      </svg>

      <p className="fig-dm-readout">
        <span>φ = k<sub>eff</sub> g T²: <b>{sci(phi)} rad</b></span>
        <span>Fringes: <b>{sci(phi / (2 * Math.PI))}</b></span>
        <span>Per m/s²: <b>{sci(per)} rad</b></span>
        <span>Per µGal: <b>{sci(per * MICROGAL)} rad</b></span>
      </p>
      <SettledReadout text={`T ${T.toFixed(2)} seconds: phase ${sci(phi)} radians, ${sci(per)} radians per metre per second squared.`} />
    </div>
  )
}
