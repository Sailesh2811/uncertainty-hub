import { useState } from 'react'
import { jzDistribution } from '../../../lib/quantum/metrology.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the spread of the total generator.
 *
 * N qubits each turning by exp(−iφZ/2) together turn by exp(−iφJ_z) with
 * J_z = Σ Z_i/2, whose eigenvalues m run from −N/2 to N/2. F_Q = 4 Var(J_z)
 * for a pure state. The bars are the distribution of m that a measurement of
 * J_z would give: binomial with variance N/4 for |+⟩^N, two spikes at ±N/2
 * with variance N²/4 for the GHZ state.
 */

const W = 300
const H = 150
const PAD = 26
const STATES = [
  { id: 'product', label: '|+⟩ on every qubit' },
  { id: 'ghz', label: 'GHZ' },
]

export default function LimSpread() {
  const [N, setN] = useState(8)
  const [kind, setKind] = useState('product')
  const dist = jzDistribution(N, kind)
  const mean = dist.reduce((s, d) => s + d.p * d.m, 0)
  const v = dist.reduce((s, d) => s + d.p * (d.m - mean) ** 2, 0)
  const sx = (m) => PAD + (W - 2 * PAD) * ((m + N / 2) / Math.max(1, N))
  const sy = (p) => H - PAD - (H - 2 * PAD) * p
  const bw = Math.max(3, Math.min(18, (W - 2 * PAD) / (N + 1) - 2))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Probe state">
        {STATES.map((s) => (
          <button key={s.id} type="button" aria-pressed={kind === s.id} className={`fig-dm-chip${kind === s.id ? ' is-on' : ''}`} onClick={() => setKind(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Qubits N</span>
          <input type="range" min="1" max="16" step="1" value={N} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Qubits N" aria-valuetext={`${N} qubits`} />
          <b>{N}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" style={{ maxWidth: 360, display: 'block', margin: '0 auto' }}
        aria-label={`Distribution of Jz for ${N} qubits in the ${kind === 'ghz' ? 'GHZ' : 'product'} state. Variance ${v.toFixed(2)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        {dist.map((d) => (
          <rect key={d.m} x={sx(d.m) - bw / 2} y={sy(d.p)} width={bw} height={H - PAD - sy(d.p)} fill="var(--ch-accent)" opacity="0.8" />
        ))}
        <text x={sx(-N / 2)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">−N/2</text>
        <text x={sx(0)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">0</text>
        <text x={sx(N / 2)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">N/2</text>
        <text x={W / 2} y={H - 3} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">eigenvalue m of J<tspan baselineShift="sub" fontSize="8">z</tspan></text>
      </svg>

      <p className="fig-dm-readout">
        <span>Var(J<sub>z</sub>): <b>{v.toFixed(2)}</b></span>
        <span>F<sub>Q</sub> = 4 Var: <b>{(4 * v).toFixed(1)}</b></span>
        <span>δφ ≥ <b>{(1 / Math.sqrt(4 * v)).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${N} qubits, ${kind === 'ghz' ? 'GHZ' : 'product'} state: quantum Fisher information ${(4 * v).toFixed(1)}, error at least ${(1 / Math.sqrt(4 * v)).toFixed(3)} radians.`} />
    </div>
  )
}
