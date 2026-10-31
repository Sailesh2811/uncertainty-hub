import { useState } from 'react'
import { eyeStream, eyeOpening } from '../../../lib/comm/receivers.js'
import { Chips } from './snShared.jsx'
import RxEyePlot from './RxEyePlot.jsx'
import { num } from './rxShared.js'

/**
 * Fig. - The eye diagram of 64 bits through a single-pole receiver with
 * noise σ = 0.05 (in units of the 1 level), seed 1. Narrow the receiver's
 * bandwidth and each bit has not finished rising or falling when the next
 * starts: inter-symbol interference closes the eye even before noise.
 */

const FCS = [0.25, 0.35, 0.7]

export default function RxEye() {
  const [fc, setFc] = useState(0.7)
  const stream = eyeStream({ bits: 64, spb: 16, fc, sigma: 0.05, seed: 1 })
  const o = eyeOpening(stream)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Receiver bandwidth" options={FCS.map((v) => ({ value: v, label: `${v} × B` }))} value={fc} onChange={setFc} />
      </div>
      <RxEyePlot stream={stream} label={`Eye diagram at a bandwidth of ${fc} times the bit rate; the noiseless opening is ${num(o.opening, 3)}.`} />
      <p className="fig-dm-readout">
        <span>Lowest 1 at the decision point: <b>{num(o.low1, 3)}</b></span>
        <span>Highest 0: <b>{num(o.high0, 3)}</b></span>
        <span>Eye opening without noise: <b>{num(o.opening, 3)}</b></span>
      </p>
    </div>
  )
}
