import { useState } from 'react'
import PsMap from './PsMap.jsx'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { fmt, presetGrid } from './psShared.js'

/**
 * Fig. W beside Q. The same state drawn two ways. Q is W smoothed by a
 * Gaussian of the vacuum's width, so every negative region and every fine
 * fringe is blurred away: Q is never negative, and it hides what W shows.
 */
const OPTIONS = [
  { value: 'fock1', label: 'Fock |1⟩' },
  { value: 'cat', label: 'Cat' },
  { value: 'squeezed', label: 'Squeezed' },
]

export default function PsWignerQ() {
  const [key, setKey] = useState('fock1')
  const gw = presetGrid(key, 'W')
  const gq = presetGrid(key, 'Q')
  const minW = Math.min(...gw.values.flat())
  const minQ = Math.max(0, Math.min(...gq.values.flat()))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="State" options={OPTIONS} value={key} onChange={setKey} />
      </div>
      <div className="fig-dm-row" style={{ justifyContent: 'center' }}>
        <PsMap g={gw} rem={11} title="Wigner W" label={`Wigner function of the ${key} state; its lowest value is ${fmt(minW)}.`} />
        <PsMap g={gq} rem={11} title="Husimi Q" label={`Husimi Q function of the ${key} state; its lowest value is ${fmt(minQ)}.`} />
      </div>
      <p className="fig-dm-readout">
        <span>Lowest W: <b>{fmt(minW)}</b></span>
        <span>Lowest Q: <b>{fmt(minQ)}</b></span>
      </p>
      <SettledReadout text={`${key}: lowest W ${fmt(minW)}, lowest Q ${fmt(minQ)}.`} />
    </div>
  )
}
