import { useState } from 'react'
import { tomographyRun } from '../../../lib/lab/photons.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num } from './pbxShared.js'

/**
 * Fig. - The reconstructed two-photon state.
 *
 * The real part of the 4 × 4 density matrix in the basis HH, HV, VH, VV,
 * from seeded counts on a source of visibility 0.95 (9 settings, a chosen
 * number of coincidences each). Squares are drawn with area proportional to
 * the size of each entry; outlined squares are negative. |Φ+⟩ shows as four
 * equal corners. The readout gives the fidelity with |Φ+⟩ and the smallest
 * eigenvalue, which linear inversion can push below zero.
 */

const LABELS = ['HH', 'HV', 'VH', 'VV']
const ESTIMATORS = [
  { value: 'linear', label: 'Linear inversion' },
  { value: 'closest', label: 'Closest state' },
  { value: 'mle', label: 'Maximum likelihood' },
]
const SHOTS = [50, 200, 1000]

const W = 230
const H = 200
const left = 34
const top = 30
const cell = 44

export default function PbxTomo() {
  const [est, setEst] = useState('linear')
  const [shots, setShots] = useState(200)
  const run = tomographyRun({ V: 0.95, shots })
  const r = run[est]
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Estimator" options={ESTIMATORS} value={est} onChange={setEst} />
        <Chips label="Coincidences per setting" options={SHOTS.map((v) => ({ value: v, label: `${v}` }))} value={shots} onChange={setShots} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(16)} role="img"
        aria-label={`${ESTIMATORS.find((e) => e.value === est).label} from ${shots} coincidences per setting: fidelity ${num(r.fidelity, 4)} with Phi plus, smallest eigenvalue ${num(r.minEigen, 4)}.`}>
        {LABELS.map((l, i) => (
          <g key={l}>
            <text x={left + cell * i + cell / 2} y={top - 6} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{l}</text>
            <text x={left - 5} y={top + cell * i + cell / 2 + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{l}</text>
          </g>
        ))}
        {r.rho.map((row, i) => row.map((z, j) => {
          const v = z[0]
          const s = Math.min(1, Math.sqrt(Math.abs(v) / 0.5)) * (cell - 6)
          const cx = left + cell * j + cell / 2
          const cy = top + cell * i + cell / 2
          return (
            <g key={`${i}${j}`}>
              <rect x={left + cell * j} y={top + cell * i} width={cell} height={cell} fill="none" stroke="var(--border)" />
              <rect x={cx - s / 2} y={cy - s / 2} width={s} height={s}
                fill={v >= 0 ? 'var(--ch-accent, var(--accent))' : 'none'} stroke={v >= 0 ? 'none' : 'var(--text-primary)'} />
            </g>
          )
        }))}
        <text x={left} y={H - 4} fontSize="7" fill="var(--text-muted)">real part of ρ; outlined squares are negative</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Fidelity with |Φ+⟩: <b>{num(r.fidelity, 4)}</b></span>
        <span>Smallest eigenvalue: <b>{num(r.minEigen, 4)}</b></span>
        <span>Source: <b>{num(run.truth.fidelity, 4)}</b></span>
      </p>
    </div>
  )
}
