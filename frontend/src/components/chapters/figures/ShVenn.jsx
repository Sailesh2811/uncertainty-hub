import { useState } from 'react'
import { noisyCopy, infoSummary } from '../../../lib/info/shannon.js'
import { ShSlider } from './ShControls.jsx'
import ShInfoBars from './ShInfoBars.jsx'
import { bits } from './shShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - mutual information of a noisy copy.
 *
 * A fair bit X is copied to Y, but each copy is flipped with probability ε.
 * The cyan middle of the bar is I(X:Y) = 1 − h(ε): all of H(X) at ε = 0, none
 * of it at ε = ½, where Y is a fresh coin that knows nothing about X.
 */

export default function ShVenn() {
  const [eps, setEps] = useState(0.1)
  const sm = infoSummary(noisyCopy(eps))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <ShSlider label="Flip ε" value={eps} min={0} max={0.5} step={0.01} onChange={setEps} aria="Flip probability epsilon" />
      </div>
      <ShInfoBars summary={sm} />
      <p className="fig-dm-readout">
        <span>H(X): <b>{bits(sm.hx)}</b></span>
        <span>H(X | Y): <b>{bits(sm.hxGivenY)}</b></span>
        <span>I(X:Y): <b>{bits(sm.mutual)}</b></span>
      </p>
      <SettledReadout text={`Flip ${eps.toFixed(2)}: I(X:Y) is ${bits(sm.mutual)} bits.`} />
    </div>
  )
}
