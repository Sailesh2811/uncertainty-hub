import { useState } from 'react'
import { DISTANCE_OPTIONS, patchStats } from './surfaceCode.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — dragging the patch bigger, and what that buys and costs.
 *
 * `patchStats(d)` is arithmetic, not a lookup: n = d^2 data qubits on a
 * rotated patch, d^2 - 1 ancillas, and the largest error weight the code is
 * guaranteed to correct is floor((d-1)/2), the same formula the QEC
 * chapter's part 08 stated for [[n,k,d]] codes in general. This figure is
 * where that formula stops being abstract and becomes a number a reader
 * chose themselves.
 */

export default function SurfaceDistance() {
  const [i, setI] = useState(0)
  const d = DISTANCE_OPTIONS[i]
  const stats = patchStats(d)
  const prev = i > 0 ? patchStats(DISTANCE_OPTIONS[i - 1]) : null

  return (
    <div className="fig12-panel fig-surf-distance">
      <label className="fig12-slider">
        <span>Distance d = <b>{d}</b></span>
        <input
          type="range"
          min={0}
          max={DISTANCE_OPTIONS.length - 1}
          value={i}
          onChange={(e) => setI(Number(e.target.value))}
          aria-valuetext={`d ${d}`}
        />
      </label>

      <div className="fig-surf-grid-preview" aria-hidden="true">
        {Array.from({ length: d }).map((_, row) => (
          <div key={row} className="fig-surf-grid-row">
            {Array.from({ length: d }).map((_, col) => (
              <span key={col} className="fig-surf-grid-dot" />
            ))}
          </div>
        ))}
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Data qubits, n = d^2</dt>
          <dd className="is-key">{stats.n}</dd>
        </div>
        <div>
          <dt>Ancillas, n - 1</dt>
          <dd>{stats.ancillas}</dd>
        </div>
        <div>
          <dt>Total physical qubits for one logical qubit</dt>
          <dd className="is-key">{stats.total}</dd>
        </div>
        <div>
          <dt>Errors guaranteed corrected, floor((d-1)/2)</dt>
          <dd className="is-key">{stats.corrects}</dd>
        </div>
      </dl>
      <SettledReadout text={`Distance ${d}: ${stats.total} physical qubits per logical qubit, ${stats.corrects} ${stats.corrects === 1 ? 'error' : 'errors'} guaranteed corrected.`} />

      {prev && (
        <p className="fig12-verdict is-on">
          Going from d = {prev.d} to d = {d} multiplies the qubit count by
          about {(stats.total / prev.total).toFixed(1)} and raises tolerated
          errors from {prev.corrects} to {stats.corrects}. Distance climbs by
          2 every step, and tolerated errors climbs with it, but never faster:
          it is the errors, not the qubits, that grow the slow way.
        </p>
      )}

      <p className="fig12-note">
        This is a genuine trade, not a free upgrade. A bigger patch survives
        more simultaneous errors only below the threshold error rate, which
        part 7 puts a number on. Above it, a bigger patch has more chances to
        fail and does worse than a smaller one, not better.
      </p>
    </div>
  )
}
