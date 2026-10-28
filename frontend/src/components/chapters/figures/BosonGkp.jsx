import { useMemo, useState } from 'react'
import { psiGkp, wigner, deltaFromDb, SQRT_PI } from '../../../lib/quantum/bosonic.js'
import BosonWignerMap from './BosonWignerMap.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. 6: an approximate GKP state. In position, logical |0⟩ has peaks at
 * even multiples of √π and logical |1⟩ at odd multiples; each peak is a
 * squeezed Gaussian of width Δ under an envelope of width 1/Δ. The Wigner
 * function shows the grid in both quadratures, with negative patches between
 * peaks. Ticks under the x axis mark multiples of √π.
 */

const MARKS = [-2, -1, 0, 1, 2].map((k) => k * SQRT_PI)

export default function BosonGkp() {
  const [mu, setMu] = useState(0)
  const [db, setDb] = useState(10)
  const delta = deltaFromDb(db)
  const grid = useMemo(() => wigner(psiGkp(mu, delta), { L: 5, n: 20 }), [mu, delta])
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Logical state">
          {[0, 1].map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${mu === v ? ' is-on' : ''}`} aria-pressed={mu === v} onClick={() => setMu(v)}>logical |{v}⟩</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>squeezing dB</span>
          <input type="range" min="4" max="16" step="1" value={db} onChange={(e) => setDb(Number(e.target.value))}
            aria-label="Squeezing in decibels" aria-valuetext={`${db} dB`} />
          <b>{db}</b>
        </label>
      </div>
      <BosonWignerMap grid={grid} marks={MARKS}
        label={`Wigner function of approximate GKP logical ${mu} at ${db} decibels: peak width ${(delta / Math.SQRT2).toFixed(3)}.`} />
      <p className="fig-dm-readout">
        <span>Δ = <b>{delta.toFixed(3)}</b></span>
        <span>peak width Δ/√2 = <b>{(delta / Math.SQRT2).toFixed(3)}</b></span>
        <span>peaks at x = <b>{mu ? 'odd' : 'even'}</b> multiples of √π = 1.772</span>
      </p>
      <SettledReadout text={`GKP logical ${mu}, ${db} decibels: delta ${delta.toFixed(3)}.`} />
    </div>
  )
}
