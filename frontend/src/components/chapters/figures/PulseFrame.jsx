import { useState } from 'react'
import { rabiP1, rabiAngleDeg } from '../../../lib/quantum/pulses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a resonant drive in the rotating frame.
 *
 * On resonance the rotating-frame Hamiltonian is (Ω/2)(cos φ X + sin φ Y), a
 * rotation about an axis in the equator at angle φ. Starting in |0⟩,
 * P1(t) = sin²(Ωt/2), with Ω = 2π f. The reader sets f and t, and picks the
 * phase φ, which moves the axis without changing P1.
 */

const W = 300
const H = 150
const PAD = 28
const TMAX = 60
const PHASES = [
  { id: 0, label: 'φ = 0°: X' },
  { id: 90, label: 'φ = 90°: Y' },
  { id: 180, label: 'φ = 180°: −X' },
]

export default function PulseFrame() {
  const [f, setF] = useState(25)
  const [t, setT] = useState(20)
  const [phi, setPhi] = useState(0)
  const sx = (x) => PAD + ((W - 2 * PAD) * x) / TMAX
  const sy = (p) => H - PAD - (H - 2 * PAD) * p
  const pts = Array.from({ length: 121 }, (_, i) => { const x = (TMAX * i) / 120; return `${sx(x).toFixed(1)},${sy(rabiP1(f, 0, x)).toFixed(1)}` }).join(' ')
  const p1 = rabiP1(f, 0, t)
  const angle = rabiAngleDeg(f, t)
  const r = (phi * Math.PI) / 180

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Rabi f = Ω/2π</span>
          <input type="range" min="5" max="50" step="1" value={f} onChange={(e) => setF(Number(e.target.value))}
            aria-label="Rabi frequency in megahertz" aria-valuetext={`${f} MHz`} />
          <b>{f} MHz</b>
        </label>
        <label className="fig-dm-slider">
          <span>Time t</span>
          <input type="range" min="0" max={TMAX} step="1" value={t} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Pulse time in nanoseconds" aria-valuetext={`${t} ns`} />
          <b>{t} ns</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Drive phase">
          {PHASES.map((p) => (
            <button key={p.id} type="button" className={`fig-dm-chip${phi === p.id ? ' is-on' : ''}`} aria-pressed={phi === p.id} onClick={() => setPhi(p.id)}>{p.label}</button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center', alignItems: 'center' }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 360, width: '100%', display: 'block', margin: '0 auto', flex: '1 1 240px' }}
          aria-label={`P1 against time for a ${f} MHz drive. At ${t} ns the rotation is ${angle.toFixed(0)} degrees and P1 is ${p1.toFixed(3)}.`}>
          <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
          <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
          {[0, 20, 40, 60].map((x) => <text key={x} x={sx(x)} y={H - PAD + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{x}</text>)}
          <text x={PAD - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
          <text x={PAD - 4} y={sy(0) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">0</text>
          <text x={W / 2} y={H - 3} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">time t (ns)</text>
          <text x={PAD + 4} y={PAD - 8} fontSize="10" fill="var(--text-secondary)">P1 = sin²(Ωt/2)</text>
          <polyline points={pts} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
          <line x1={sx(t)} y1={PAD} x2={sx(t)} y2={H - PAD} stroke="var(--border-strong)" strokeDasharray="3 3" />
          <circle cx={sx(t)} cy={sy(p1)} r="4.5" fill="var(--signal)" />
        </svg>
        <svg viewBox="0 0 110 110" role="img" style={{ maxWidth: 130, width: '100%', display: 'block', margin: '0 auto', flex: '0 0 auto' }}
          aria-label={`The rotation axis lies in the equator at ${phi} degrees.`}>
          <circle cx="55" cy="55" r="38" fill="none" stroke="var(--border-strong)" />
          <line x1="17" y1="55" x2="93" y2="55" stroke="var(--border)" />
          <line x1="55" y1="17" x2="55" y2="93" stroke="var(--border)" />
          <text x="97" y="58" fontSize="8" fill="var(--text-muted)">x</text>
          <text x="52" y="13" fontSize="8" fill="var(--text-muted)">y</text>
          <line x1="55" y1="55" x2={55 + 36 * Math.cos(r)} y2={55 - 36 * Math.sin(r)} stroke="var(--ch-accent)" strokeWidth="3" />
          <circle cx={55 + 36 * Math.cos(r)} cy={55 - 36 * Math.sin(r)} r="3.5" fill="var(--ch-accent)" />
          <text x="55" y="106" fontSize="8" textAnchor="middle" fill="var(--text-secondary)">axis, seen from |0⟩</text>
        </svg>
      </div>

      <p className="fig-dm-readout">
        <span>θ = Ωt: <b>{angle.toFixed(0)}°</b></span>
        <span>P1 = <b>{p1.toFixed(3)}</b></span>
        <span>π pulse at this f: <b>{(500 / f).toFixed(1)} ns</b></span>
      </p>
      <SettledReadout text={`Rabi frequency ${f} megahertz, time ${t} nanoseconds: rotation ${angle.toFixed(0)} degrees, P1 ${p1.toFixed(3)}, axis at ${phi} degrees.`} />
    </div>
  )
}
