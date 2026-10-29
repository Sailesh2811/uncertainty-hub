import { useState } from 'react'
import { coherentDist, relativeNoise } from '../../../lib/sensing/lightStates.js'
import OsSlider from './OsSlider.jsx'
import SlBars from './SlBars.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './slShared.js'

/**
 * Fig. - a coherent state's photon numbers: Poisson with mean and variance
 * |α|². The relative noise Δn/n̄ = 1/|α| is the shot noise of a laser.
 */
export default function SlPoisson() {
  const [a, setA] = useState(2)
  const m = a * a
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="|α|" value={a} min={0.5} max={5} step={0.5} onChange={setA} aria="Size of alpha" show={(v) => v.toFixed(1)} />
      </div>
      <SlBars dist={coherentDist(a, 40)} nShow={40} label={`Coherent state with size ${a.toFixed(1)}: Poisson with mean ${fmt(m)}.`} />
      <p className="fig-dm-readout">
        <span>Mean n: <b>{fmt(m)}</b></span>
        <span>Variance: <b>{fmt(m)}</b></span>
        <span>Δn: <b>{fmt(a)}</b></span>
        <span>Δn/n̄: <b>{fmt(relativeNoise(m, m))}</b></span>
      </p>
      <SettledReadout text={`Size ${a.toFixed(1)}: mean ${fmt(m)}, relative noise ${fmt(relativeNoise(m, m))}.`} />
    </div>
  )
}
