import { useState } from 'react'
import { ghzCircuitState, parityOfState, wrap } from '../../../lib/quantum/entangledProbes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one qubit gathers φ, a GHZ state of N qubits gathers Nφ.
 *
 * Two phasors. The left one is the relative phase of one qubit in
 * (|0⟩ + e^{iφ}|1⟩)/√2. The right one is the relative phase of
 * (|0…0⟩ + e^{iNφ}|1…1⟩)/√2, read off the statevector the circuit (H, a CNOT
 * fan-out, then diag(1, e^{iφ}) on every qubit) produces.
 */

const W = 300
const H = 150
const R = 50

function Phasor({ cx, angle, label, value }) {
  const x = cx + R * Math.cos(angle)
  const y = 72 - R * Math.sin(angle)
  return (
    <g>
      <circle cx={cx} cy={72} r={R} fill="none" stroke="var(--border-strong)" />
      <line x1={cx - R - 6} y1={72} x2={cx + R + 6} y2={72} stroke="var(--border)" />
      <line x1={cx} y1={72} x2={x} y2={y} stroke="var(--ch-accent)" strokeWidth="2.5" />
      <circle cx={x} cy={y} r="4" fill="var(--ch-accent)" />
      <text x={cx} y={140} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">{label}</text>
      <text x={cx} y={14} fontSize="10" textAnchor="middle" fill="var(--text-muted)">{value}</text>
    </g>
  )
}

export default function ProbeGhzPhase() {
  const [N, setN] = useState(4)
  const [phi, setPhi] = useState(0.2)
  const psi = ghzCircuitState(N, phi)
  const last = psi[psi.length - 1]
  const gathered = wrap(Math.atan2(last[1], last[0]))
  const parity = parityOfState(psi)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Qubits N</span>
          <input type="range" min="1" max="8" step="1" value={N} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Number of qubits N" aria-valuetext={String(N)} />
          <b>{N}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Phase per qubit φ</span>
          <input type="range" min="0" max="3.14" step="0.01" value={phi} onChange={(e) => setPhi(Number(e.target.value))}
            aria-label="Phase per qubit phi" aria-valuetext={`${phi.toFixed(2)} radians`} />
          <b>{phi.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '20rem', display: 'block', marginInline: 'auto' }}
        aria-label={`One qubit gathers ${phi.toFixed(2)} radians. The GHZ state of ${N} qubits gathers ${(N * phi).toFixed(2)} radians.`}>
        <Phasor cx={75} angle={phi} label="one qubit: φ" value={`φ = ${phi.toFixed(2)}`} />
        <Phasor cx={225} angle={gathered} label={`GHZ of ${N}: Nφ`} value={`Nφ = ${(N * phi).toFixed(2)}`} />
      </svg>

      <p className="fig-dm-readout">
        <span>GHZ relative phase: <b>{(N * phi).toFixed(2)} rad</b> (mod 2π: {gathered.toFixed(2)})</span>
        <span>Parity ⟨X…X⟩ = cos Nφ: <b>{parity.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`N ${N}, phase ${phi.toFixed(2)}: the GHZ state gathers ${(N * phi).toFixed(2)} radians and its parity is ${parity.toFixed(3)}.`} />
    </div>
  )
}
