import { useState } from 'react'
import { ising3Problem, spectrum, run } from '../../../lib/quantum/adiabatic.js'
import AdiaFrame from './AdiaFrame.jsx'
import { pathOf } from './adiaPath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - success against run time for the three-qubit Ising instance.
 *
 * The minimum gap along the path is 0.481, at s = 0.664. The standard
 * condition puts the time scale at max |⟨1|dH/ds|0⟩| / Δ_min² = 5.0. The
 * solid curve is the probability of ending in the ground state 010 with the
 * linear schedule s = t/T; the dashed curve is the gap-adapted schedule.
 */

const GAP_TIMES = [1, 2, 3, 5, 7, 10, 15, 20, 30, 40, 60]

// Everything the figure draws is fixed, so it is computed once per page load
// on first mount and shared by every later mount (the chapter remounts its
// figures on each page turn). The time scale is read off the same spectrum
// rather than through adiabaticTimeScale, which would rebuild it.
let cached = null
function gapData() {
  if (cached) return cached
  const problem = ising3Problem()
  const sp = spectrum(problem)
  cached = {
    sp,
    scale: Math.max(...sp.coupling) / (sp.minGap * sp.minGap),
    curves: {
      linear: GAP_TIMES.map((T) => [T, run(problem, T, 'linear', 201, sp).success]),
      adapted: GAP_TIMES.map((T) => [T, run(problem, T, 'adapted', 201, sp).success]),
    },
  }
  return cached
}

export default function AdiaGap() {
  const [{ sp, scale, curves }] = useState(gapData)
  const [i, setI] = useState(3)
  const T = GAP_TIMES[i]
  const pl = curves.linear[i][1]
  const pa = curves.adapted[i][1]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Run time T</span>
          <input type="range" min="0" max={GAP_TIMES.length - 1} step="1" value={i} onChange={(e) => setI(Number(e.target.value))}
            aria-label="Run time T" aria-valuetext={String(T)} />
          <b>{T}</b>
        </label>
      </div>

      <AdiaFrame x={[1, 60]} xlog y={[0, 1]} xticks={[1, 5, 10, 20, 60]} yticks={[0, 0.5, 1]} xlabel="run time T (log scale)" ylabel="success"
        label={`Success against run time. At T ${T}: ${pl.toFixed(3)} with the linear schedule, ${pa.toFixed(3)} with the adapted one.`}>
        {(sx, sy) => (
          <>
            <line x1={sx(scale)} y1={sy(0)} x2={sx(scale)} y2={sy(1)} stroke="var(--signal)" strokeDasharray="2 3" />
            <text x={sx(scale) + 3} y={sy(0.08)} fontSize="9" fill="var(--signal)">1/Δ² scale {scale.toFixed(1)}</text>
            <path d={pathOf(curves.linear, sx, sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
            <path d={pathOf(curves.adapted, sx, sy)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
            <circle cx={sx(T)} cy={sy(pl)} r="4" fill="var(--ch-accent)" />
            <circle cx={sx(T)} cy={sy(pa)} r="3" fill="var(--text-secondary)" />
          </>
        )}
      </AdiaFrame>

      <p className="fig-dm-readout">
        <span>Minimum gap: <b>{sp.minGap.toFixed(3)}</b></span>
        <span>Linear: <b>{pl.toFixed(3)}</b></span>
        <span>Adapted: <b>{pa.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Run time ${T}: success ${pl.toFixed(3)} linear, ${pa.toFixed(3)} adapted.`} />
    </div>
  )
}
