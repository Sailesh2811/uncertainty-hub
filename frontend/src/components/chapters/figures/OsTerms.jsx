import { useState } from 'react'
import { lindbladParts, qubitModel, rhoOf, STARTS } from '../../../lib/qm/openSystems.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import DensityGrid from './DensityGrid.jsx'

/**
 * Fig. - the three terms of the Lindblad equation, as matrices.
 *
 * For the chosen ρ and rates, the jump term L ρ L†, the no-jump term
 * −½{L†L, ρ} and their sum dρ/dt (there is no H here). Rates are in 1/µs.
 */

const fmt = (v) => `${v < -5e-7 ? '−' : ''}${Math.abs(v).toFixed(4)}`

export default function OsTerms() {
  const [start, setStart] = useState('one')
  const [t1, setT1] = useState(50)
  const [tp, setTp] = useState(100)
  const parts = lindbladParts(rhoOf(STARTS[start].bloch), qubitModel({ T1: t1, Tphi: tp }))
  const d11 = parts.total[1][1][0]
  const d01 = parts.total[0][1][0]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Starting state">
          {['one', 'plus'].map((k) => (
            <button key={k} type="button" aria-pressed={start === k} className={`fig-dm-chip${start === k ? ' is-on' : ''}`} onClick={() => setStart(k)}>ρ = {STARTS[k].label}</button>
          ))}
        </div>
        <OsSlider label="T1 (µs)" value={t1} min={10} max={200} step={10} onChange={setT1} aria="T1 in microseconds" />
        <OsSlider label="Tφ (µs)" value={tp} min={20} max={400} step={20} onChange={setTp} aria="Pure dephasing time in microseconds" />
      </div>

      <div className="fig-dm-two">
        <DensityGrid rho={parts.jump} title="Jump: Σ L ρ L†" digits={4} compact />
        <DensityGrid rho={parts.noJump} title="No jump: −½ Σ {L†L, ρ}" digits={4} compact />
      </div>
      <DensityGrid rho={parts.total} title="dρ/dt, per µs" digits={4} compact />

      <p className="fig-dm-readout">
        <span>dρ11/dt: <b>{fmt(d11)}</b></span>
        <span>dρ01/dt: <b>{fmt(d01)}</b></span>
      </p>
      <SettledReadout text={`Start ${STARTS[start].label}: d rho 11 by dt ${fmt(d11)}, d rho 01 by dt ${fmt(d01)} per microsecond.`} />
    </div>
  )
}
