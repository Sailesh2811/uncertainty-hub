import { useState } from 'react'
import { fockDist, fockQuadVar, g2Fock } from '../../../lib/sensing/lightStates.js'
import OsSlider from './OsSlider.jsx'
import SlBars from './SlBars.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './slShared.js'

/**
 * Fig. - a Fock state |n⟩: exactly n photons, no average field.
 *
 * One bar at n, of height 1. The readout gives the photon-number variance 0,
 * the mean field ⟨x⟩ = 0, and the field noise Var(x) = n + ½, which grows
 * with n even though the mean stays at zero.
 */
export default function SlFock() {
  const [n, setN] = useState(1)
  const v = fockQuadVar(n)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="n" value={n} min={0} max={10} step={1} onChange={setN} aria="Photon number n" />
      </div>
      <SlBars dist={fockDist(n, 10)} nShow={10} label={`Fock state with ${n} photons: one bar at n equals ${n}.`} />
      <p className="fig-dm-readout">
        <span>Mean n: <b>{n}</b></span>
        <span>Variance: <b>0</b></span>
        <span>⟨x⟩: <b>0.00</b></span>
        <span>Var(x): <b>{fmt(v, 1)}</b></span>
      </p>
      <SettledReadout text={`Fock state with ${n} photons: field mean 0, field variance ${fmt(v, 1)}, g2 ${n ? fmt(g2Fock(n)) : 'not defined'}.`} />
    </div>
  )
}
