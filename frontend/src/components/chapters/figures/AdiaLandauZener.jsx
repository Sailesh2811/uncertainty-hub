import { useMemo, useState } from 'react'
import { landauZener, landauZenerSimulated, LZ_COUPLING } from '../../../lib/quantum/adiabatic.js'
import AdiaFrame from './AdiaFrame.jsx'
import { pathOf } from './adiaPath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a two-level sweep (Landau-Zener).
 *
 * H = ε/2 Z + a X with a = 0.5 and ε = v t. The dashed lines are the
 * diabatic energies ±ε/2, the solid curves the instantaneous levels
 * ±√(ε²/4 + a²), which never come closer than 2a = 1. The slider sets the
 * sweep rate v. The readout compares the jump probability exp(−2π a²/v)
 * with an exact simulation of the same sweep.
 */

const a = LZ_COUPLING
const RATES = [0.25, 0.5, 1, 2, 4, 8]
const eps = Array.from({ length: 81 }, (_, i) => -6 + (12 * i) / 80)

export default function AdiaLandauZener() {
  const [i, setI] = useState(2)
  const v = RATES[i]
  const formula = landauZener(a, v)
  const sim = useMemo(() => landauZenerSimulated(a, v), [v])
  const up = eps.map((e) => [e, Math.sqrt((e * e) / 4 + a * a)])
  const dn = eps.map((e) => [e, -Math.sqrt((e * e) / 4 + a * a)])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Sweep rate v</span>
          <input type="range" min="0" max={RATES.length - 1} step="1" value={i} onChange={(e) => setI(Number(e.target.value))}
            aria-label="Sweep rate v" aria-valuetext={String(v)} />
          <b>{v}</b>
        </label>
      </div>

      <AdiaFrame x={[-6, 6]} y={[-3.2, 3.2]} xticks={[-6, -3, 0, 3, 6]} yticks={[-3, 0, 3]} xlabel="detuning ε = v t" ylabel="energy"
        label={`Two levels against detuning. The gap at the crossing is 1. At sweep rate ${v} the jump probability is ${formula.toFixed(3)}.`}>
        {(sx, sy) => (
          <>
            <path d={pathOf([[-6, -3], [6, 3]], sx, sy)} stroke="var(--border-strong)" strokeDasharray="4 3" fill="none" />
            <path d={pathOf([[-6, 3], [6, -3]], sx, sy)} stroke="var(--border-strong)" strokeDasharray="4 3" fill="none" />
            <path d={pathOf(up, sx, sy)} stroke="var(--text-secondary)" strokeWidth="1.5" fill="none" />
            <path d={pathOf(dn, sx, sy)} stroke="var(--ch-accent)" strokeWidth="2" fill="none" />
            <line x1={sx(0)} y1={sy(-a)} x2={sx(0)} y2={sy(a)} stroke="var(--signal)" strokeWidth="1.5" />
            <text x={sx(0) + 4} y={sy(0) + 3} fontSize="9" fill="var(--signal)">gap 2a = 1</text>
            <text x={sx(-5.6)} y={sy(-2.2)} fontSize="9" fill="var(--ch-accent)">ground</text>
          </>
        )}
      </AdiaFrame>

      <p className="fig-dm-readout">
        <span>Formula exp(−2πa²/v): <b>{formula.toFixed(3)}</b></span>
        <span>Simulated jump: <b>{sim.toFixed(3)}</b></span>
        <span>Stays in ground: <b>{(1 - sim).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Sweep rate ${v}: jump probability ${formula.toFixed(3)} by the formula, ${sim.toFixed(3)} simulated.`} />
    </div>
  )
}
