import { useState } from 'react'
import { coherentDist, thermalDist, varianceThermal } from '../../../lib/sensing/lightStates.js'
import OsSlider from './OsSlider.jsx'
import SlBars from './SlBars.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './slShared.js'

/**
 * Fig. - thermal light against coherent light with the same mean.
 *
 * Filled bars: thermal, p(n) = n̄ⁿ/(1 + n̄)^(n + 1), largest at n = 0 for any
 * n̄. Cyan outlines: a coherent state with |α|² = n̄. Same mean, very
 * different spread: variance n̄ + n̄² against n̄.
 */
export default function SlThermal() {
  const [nbar, setNbar] = useState(4)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="n̄" value={nbar} min={0.5} max={10} step={0.5} onChange={setNbar} aria="Mean photon number" show={(v) => v.toFixed(1)} />
      </div>
      <SlBars dist={thermalDist(nbar, 30)} compare={coherentDist(Math.sqrt(nbar), 30)} nShow={30}
        label={`Thermal light with mean ${nbar.toFixed(1)}, filled, against coherent light with the same mean, outlined.`} />
      <p className="fig-dm-readout">
        <span>Thermal variance: <b>{fmt(varianceThermal(nbar))}</b></span>
        <span>Coherent variance: <b>{fmt(nbar)}</b></span>
        <span>Thermal p(0): <b>{fmt(1 / (1 + nbar), 3)}</b></span>
      </p>
      <SettledReadout text={`Mean ${nbar.toFixed(1)}: thermal variance ${fmt(varianceThermal(nbar))}, coherent variance ${fmt(nbar)}.`} />
    </div>
  )
}
