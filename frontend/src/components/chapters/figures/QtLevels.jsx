import { useState } from 'react'
import { qubitEnergies, groundWeightOn1 } from '../../../lib/programming/qutipChecks.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle, signed } from './deShared.js'

/**
 * Fig. - the two eigenenergies of H = (Δ/2)σz + (Ω/2)σx against Δ.
 *
 * Ω is fixed at 4. The two curves are ∓½√(Δ² + Ω²), what H.eigenenergies()
 * returns. The dashed lines are ±Δ/2, the levels with no drive: the drive
 * pushes them apart into an avoided crossing whose smallest gap is Ω, at
 * Δ = 0. The marker is the chosen Δ; the readout is the gap and the weight
 * of |1⟩ in the ground state, which the chapter's program also prints.
 */

const W = 280
const H = 170
const OMEGA = 4
const s = scales({ W, H, x0: -8, x1: 8, y0: -5, y1: 5, padL: 26 })

export default function QtLevels() {
  const [delta, setDelta] = useState(3)
  const [lo, hi] = qubitEnergies(delta, OMEGA)
  const w1 = groundWeightOn1(delta, OMEGA)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Δ" value={delta} min={-8} max={8} step={1} onChange={setDelta} aria="Detuning delta" show={(v) => signed(v)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`With delta ${delta} and omega 4 the energies are ${lo.toFixed(2)} and ${hi.toFixed(2)}, a gap of ${(hi - lo).toFixed(2)}.`}>
        <Axes s={s} xTicks={[-8, -4, 0, 4, 8]} yTicks={[-4, 0, 4]} xLabel="Δ" yLabel="energy" fmtX={(v) => signed(v)} fmtY={(v) => signed(v)} y0Line={0} />
        <path d={path((d) => d / 2, -8, 8, s.sx, s.sy, 2)} fill="none" stroke="var(--border-strong)" strokeDasharray="3 3" />
        <path d={path((d) => -d / 2, -8, 8, s.sx, s.sy, 2)} fill="none" stroke="var(--border-strong)" strokeDasharray="3 3" />
        <path d={path((d) => qubitEnergies(d, OMEGA)[1], -8, 8, s.sx, s.sy, 120)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path((d) => qubitEnergies(d, OMEGA)[0], -8, 8, s.sx, s.sy, 120)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(delta)} y1={s.sy(lo)} x2={s.sx(delta)} y2={s.sy(hi)} stroke="var(--signal)" strokeWidth="2" />
        <circle cx={s.sx(delta)} cy={s.sy(lo)} r="3" fill="var(--signal)" />
        <circle cx={s.sx(delta)} cy={s.sy(hi)} r="3" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Energies: <b>{signed(lo, 2)}, {signed(hi, 2)}</b></span>
        <span>Gap √(Δ² + Ω²): <b>{(hi - lo).toFixed(2)}</b></span>
        <span>|1⟩ weight in ground: <b>{w1.toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`Delta ${delta}: gap ${(hi - lo).toFixed(2)}, ground state ${w1.toFixed(2)} in |1⟩.`} />
    </div>
  )
}
