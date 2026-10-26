import { useState } from 'react'
import { ghzParity, fringePeriod, ghzDeltaPhi, productDeltaPhi } from '../../../lib/quantum/entangledProbes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the parity fringe of a GHZ probe repeats N times faster.
 *
 * Solid: ⟨P⟩ = cos(Nφ), the mean of the parity of X on all N qubits. Dashed:
 * cos φ, one qubit's Ramsey fringe. The steeper slope is the gain, δφ = 1/N
 * per shot at a midpoint; the N repeats are the cost, since φ is then known
 * only modulo 2π/N.
 */

const W = 300
const H = 150
const PAD = 26
const sx = (p) => PAD + (W - 2 * PAD) * (p / (2 * Math.PI))
const sy = (v) => H / 2 - 8 - (H / 2 - PAD) * v

function path(f) {
  const pts = []
  for (let i = 0; i <= 240; i += 1) {
    const p = (2 * Math.PI * i) / 240
    pts.push(`${i ? 'L' : 'M'}${sx(p).toFixed(1)},${sy(f(p)).toFixed(1)}`)
  }
  return pts.join(' ')
}

export default function ProbeParity() {
  const [N, setN] = useState(4)
  const period = fringePeriod(N)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Qubits N</span>
          <input type="range" min="1" max="8" step="1" value={N} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Number of qubits N" aria-valuetext={String(N)} />
          <b>{N}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Parity fringe cos of N phi for N ${N}: period ${period.toFixed(3)} radians, against one qubit's fringe cos phi.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border)" />
        <line x1={PAD} y1={sy(1)} x2={PAD} y2={sy(-1)} stroke="var(--border)" />
        <text x={PAD - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
        <text x={PAD - 4} y={sy(-1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">−1</text>
        <path d={path((p) => Math.cos(p))} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
        <path d={path((p) => ghzParity(N, p))} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={sx(0)} y1={sy(1) - 6} x2={sx(period)} y2={sy(1) - 6} stroke="var(--signal)" strokeWidth="2" />
        <text x={sx(period / 2)} y={sy(1) - 9} fontSize="9" textAnchor="middle" fill="var(--signal)">2π/N</text>
        {[0, Math.PI, 2 * Math.PI].map((p, i) => (
          <text key={p} x={sx(p)} y={H - 10} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{['0', 'π', '2π'][i]}</text>
        ))}
        <text x={W - PAD} y={H - 10} fontSize="10" textAnchor="end" fill="var(--text-secondary)">φ</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Fringe period 2π/N: <b>{period.toFixed(3)} rad</b></span>
        <span>Best δφ per shot: GHZ <b>{ghzDeltaPhi(N).toFixed(3)}</b>, N separate qubits <b>{productDeltaPhi(N).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`N ${N}: the fringe repeats every ${period.toFixed(3)} radians. Best error per shot ${ghzDeltaPhi(N).toFixed(3)} for GHZ, ${productDeltaPhi(N).toFixed(3)} for separate qubits.`} />
    </div>
  )
}
