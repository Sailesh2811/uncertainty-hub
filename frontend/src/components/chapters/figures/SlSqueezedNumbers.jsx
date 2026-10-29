import { useState } from 'react'
import { g2SqueezedVacuum, rFromDb, squeezedMean, squeezedVacuumDist } from '../../../lib/sensing/lightStates.js'
import OsSlider from './OsSlider.jsx'
import SlBars from './SlBars.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './slShared.js'

/**
 * Fig. - the photon numbers of a squeezed vacuum: only even n, because
 * squeezing creates photons in pairs. Mean sinh²r, g2(0) = 3 + 1/n̄.
 */
export default function SlSqueezedNumbers() {
  const [db, setDb] = useState(6)
  const r = rFromDb(db)
  const d = squeezedVacuumDist(r, 20)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Squeezing" value={db} min={1} max={12} step={1} onChange={setDb} aria="Squeezing in decibels" show={(v) => `${v} dB`} />
      </div>
      <SlBars dist={d} nShow={20} label={`Squeezed vacuum at ${db} decibels: only even photon numbers, p(0) ${fmt(d[0], 3)}.`} />
      <p className="fig-dm-readout">
        <span>r: <b>{fmt(r, 3)}</b></span>
        <span>Mean n: <b>{fmt(squeezedMean(r), 3)}</b></span>
        <span>p(0): <b>{fmt(d[0], 3)}</b></span>
        <span>p(2): <b>{fmt(d[2], 3)}</b></span>
        <span>g2(0): <b>{fmt(g2SqueezedVacuum(r))}</b></span>
      </p>
      <SettledReadout text={`${db} decibels: r ${fmt(r, 3)}, mean ${fmt(squeezedMean(r), 3)}, p(0) ${fmt(d[0], 3)}.`} />
    </div>
  )
}
