import { useState } from 'react'
import { rabiP1, maxP1, generalizedRabiMHz } from '../../../lib/quantum/pulses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a detuned drive.
 *
 * Left: P1(t) at f = 25 MHz for the chosen detuning, with resonance dashed.
 * The oscillation is faster, at √(Ω² + Δ²), and never reaches 1: its top is
 * Ω²/(Ω² + Δ²). Right: P1 after the 20 ns π pulse against detuning, the
 * curve a frequency calibration sweeps to find the qubit.
 */

const W = 220
const H = 140
const PAD = 24
const F = 25
const TMAX = 60

export default function PulseDetuning() {
  const [det, setDet] = useState(10)
  const sx = (x) => PAD + ((W - 2 * PAD) * x) / TMAX
  const sy = (p) => H - PAD - (H - 2 * PAD) * p
  const curve = (d) => Array.from({ length: 121 }, (_, i) => { const x = (TMAX * i) / 120; return `${sx(x).toFixed(1)},${sy(rabiP1(F, d, x)).toFixed(1)}` }).join(' ')
  const fx = (d) => PAD + ((W - 2 * PAD) * (d + 60)) / 120
  const spec = Array.from({ length: 121 }, (_, i) => { const d = -60 + i; return `${fx(d).toFixed(1)},${sy(rabiP1(F, d, 20)).toFixed(1)}` }).join(' ')
  const top = maxP1(F, det)
  const gen = generalizedRabiMHz(F, det)
  const at20 = rabiP1(F, det, 20)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Detuning Δ/2π</span>
          <input type="range" min="0" max="50" step="1" value={det} onChange={(e) => setDet(Number(e.target.value))}
            aria-label="Detuning in megahertz" aria-valuetext={`${det} MHz`} />
          <b>{det} MHz</b>
        </label>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 280, width: '100%', display: 'block', margin: '0 auto', flex: '1 1 200px' }}
          aria-label={`P1 against time at 25 MHz drive and ${det} MHz detuning. The top is ${top.toFixed(3)}.`}>
          <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
          <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
          <text x={W / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">time t (ns), 0 to 60</text>
          <text x={PAD + 2} y={PAD - 8} fontSize="9" fill="var(--text-secondary)">P1 against time</text>
          <polyline points={curve(0)} fill="none" stroke="var(--border-strong)" strokeDasharray="4 3" />
          <line x1={PAD} y1={sy(top)} x2={W - PAD} y2={sy(top)} stroke="var(--signal)" strokeDasharray="2 3" />
          <polyline points={curve(det)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        </svg>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 280, width: '100%', display: 'block', margin: '0 auto', flex: '1 1 200px' }}
          aria-label={`P1 after a 20 ns pulse against detuning. At ${det} MHz it is ${at20.toFixed(3)}.`}>
          <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
          <line x1={fx(0)} y1={PAD} x2={fx(0)} y2={H - PAD} stroke="var(--border)" strokeDasharray="2 3" />
          {[-50, 0, 50].map((d) => <text key={d} x={fx(d)} y={H - PAD + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{d < 0 ? `−${-d}` : d}</text>)}
          <text x={W / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">detuning (MHz)</text>
          <text x={PAD + 2} y={PAD - 8} fontSize="9" fill="var(--text-secondary)">P1 after 20 ns</text>
          <polyline points={spec} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
          <circle cx={fx(det)} cy={sy(at20)} r="4" fill="var(--signal)" />
        </svg>
      </div>
      <p className="fig-dm-readout">
        <span>√(Ω² + Δ²)/2π = <b>{gen.toFixed(1)} MHz</b></span>
        <span>top Ω²/(Ω² + Δ²) = <b>{top.toFixed(3)}</b></span>
        <span>P1 at 20 ns = <b>{at20.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Detuning ${det} megahertz: generalised Rabi frequency ${gen.toFixed(1)} megahertz, largest P1 ${top.toFixed(3)}, P1 after 20 nanoseconds ${at20.toFixed(3)}.`} />
    </div>
  )
}
