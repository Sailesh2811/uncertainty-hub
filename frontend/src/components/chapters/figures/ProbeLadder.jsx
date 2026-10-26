import { useState } from 'react'
import { ladderEstimate, seededRng } from '../../../lib/quantum/entangledProbes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a ladder of probe sizes 1, 2, 4, 8 pins down φ.
 *
 * Each stage reads a probe that gathers Mφ with the cos and the sin setting,
 * 24 shots each, and gets θ = Mφ mod 2π. That leaves M candidates for φ, 2π/M
 * apart; the previous stage's estimate picks one. Seeded, so the same seed
 * draws the same table.
 */

export default function ProbeLadder() {
  const [phi, setPhi] = useState(2.0)
  const [seed, setSeed] = useState(1)
  const stages = ladderEstimate(phi, { stages: 4, shots: 24, rng: seededRng(seed) })
  const last = stages[stages.length - 1]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>True phase φ</span>
          <input type="range" min="0" max="6.28" step="0.01" value={phi} onChange={(e) => setPhi(Number(e.target.value))}
            aria-label="True phase phi" aria-valuetext={`${phi.toFixed(2)} radians`} />
          <b>{phi.toFixed(2)}</b>
        </label>
        <div className="fig-dm-row">
          <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>New shots (seed {seed})</button>
        </div>
      </div>

      <table className="fig-bell-table">
        <thead>
          <tr>
            <th scope="col">Probe M</th>
            <th scope="col">θ = Mφ mod 2π</th>
            <th scope="col">Candidates</th>
            <th scope="col">Estimate</th>
            <th scope="col">Error</th>
          </tr>
        </thead>
        <tbody>
          {stages.map((s) => (
            <tr key={s.M}>
              <th scope="row">{s.M}</th>
              <td>{s.theta.toFixed(3)}</td>
              <td>{s.M}</td>
              <td>{s.estimate.toFixed(3)}</td>
              <td>{s.error.toFixed(3)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig-dm-readout">
        <span>Final estimate <b>{last.estimate.toFixed(3)}</b> against true {phi.toFixed(3)}</span>
        <span>Phase uses: <b>{last.uses}</b></span>
      </p>
      <SettledReadout text={`True phase ${phi.toFixed(2)}, seed ${seed}: the ladder ends at ${last.estimate.toFixed(3)}, error ${last.error.toFixed(3)}.`} />
    </div>
  )
}
