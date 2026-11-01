import { useState } from 'react'
import { entangleWithEnvironment, deg } from '../../../lib/qm/openSystems.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import DensityGrid from './DensityGrid.jsx'
import { svgStyle } from './deShared.js'

/**
 * Fig. - one environment qubit learns a little about the system.
 *
 * The system starts in |+⟩, the environment in |0⟩. The environment turns
 * by θ only when the system is |1⟩, so the pair becomes
 * (|0⟩|E0⟩ + |1⟩|E1⟩)/√2 with |E0⟩ = |0⟩, |E1⟩ = cos θ|0⟩ + sin θ|1⟩ and
 * ⟨E0|E1⟩ = cos θ. Left: the two environment states as arrows θ apart in
 * the plane of their (real) amplitudes. Right: the system's reduced ρ,
 * whose coherence is ½ cos θ. Purity (1 + cos²θ)/2.
 */

const W = 160
const H = 100
const L = 60
const OX = W / 2
const OY = 82
const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

export default function OsEnvironment() {
  const [d, setD] = useState(60)
  const e = entangleWithEnvironment(deg(d))
  const th = deg(d)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="turn θ (°)" value={d} min={0} max={180} step={5} onChange={setD} aria="Environment turn theta in degrees" show={(v) => `${v}°`} />
      </div>

      <div className="fig-dm-two">
        <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(11)} role="img"
          aria-label={`The two environment states, ${d} degrees apart. Their overlap is ${fmt(e.overlap)}.`}>
          <line x1={10} y1={OY} x2={W - 10} y2={OY} stroke="var(--border)" />
          <line x1={OX} y1={OY} x2={OX + L} y2={OY} stroke="var(--ch-accent)" strokeWidth="2" />
          <line x1={OX} y1={OY} x2={OX + L * Math.cos(th)} y2={OY - L * Math.sin(th)} stroke="var(--signal)" strokeWidth="2" />
          <text x={OX + L} y={OY + 12} fontSize="9" textAnchor="middle" fill="var(--ch-accent)">|E0⟩</text>
          <text x={OX + (L + 8) * Math.cos(th)} y={OY - (L + 8) * Math.sin(th)} fontSize="9" textAnchor="middle" fill="var(--signal)">|E1⟩</text>
        </svg>

        <DensityGrid rho={e.rho} title="System ρ" digits={3} compact />
      </div>

      <p className="fig-dm-readout">
        <span>⟨E0|E1⟩ = cos θ: <b>{fmt(e.overlap)}</b></span>
        <span>Coherence |ρ01|: <b>{fmt(e.coherence)}</b></span>
        <span>Purity: <b>{e.purity.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Turn ${d} degrees: coherence ${fmt(e.coherence)}, purity ${e.purity.toFixed(3)}.`} />
    </div>
  )
}
