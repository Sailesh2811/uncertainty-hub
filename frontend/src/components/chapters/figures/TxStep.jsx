import { useState } from 'react'
import { stepResponse, liPower, turnOnDelay, measuredDelay, measuredRinging, relaxation } from '../../../lib/comm/transmitters.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - A current step, solved from the rate equations.
 *
 * The drive jumps from a bias current to 30 mA at t = 0. From zero bias the
 * light waits about 1.4 ns while the carriers build up to threshold, then
 * overshoots to six times its final power and rings. From a bias just under
 * the final current it rings gently at the small-signal frequency 3.98 GHz.
 */

const W = 280
const H = 160
const BIASES = [0, 10, 28]
const I = 0.03

export default function TxStep() {
  const [bias, setBias] = useState(0)
  const run = stepResponse(bias / 1e3, I)
  const Pf = liPower(I) * 1e3
  const top = Math.max(8, Math.ceil(Math.max(...run.map((p) => p.P * 1e3)) / 4) * 4)
  const s = scales({ W, H, padL: 26, padR: 8, padT: 10, padB: 26, x0: 0, x1: 3, y0: 0, y1: top })
  const d = run.map((p, i) => `${i ? 'L' : 'M'}${s.sx(p.t * 1e9).toFixed(1)} ${s.sy(Math.min(top, p.P * 1e3)).toFixed(1)}`).join('')
  const delay = measuredDelay(run, I)
  const ring = measuredRinging(run)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Bias before the step" options={BIASES.map((b) => ({ value: b, label: `${b} mA` }))} value={bias} onChange={setBias} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Step from ${bias} to 30 milliamps: output rings at ${ring ? num(ring.f / 1e9, 2) : 'no'} gigahertz and settles at ${num(Pf, 2)} milliwatts.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[0, top / 2, top]} xLabel="time (ns)" yLabel="power (mW)" />
        <line x1={s.left} y1={s.sy(Pf)} x2={s.right} y2={s.sy(Pf)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
      </svg>
      <p className="fig-dm-readout">
        <span>Half power at: <b>{delay ? `${num(delay * 1e9, 2)} ns` : 'already lasing'}</b></span>
        <span>Threshold reached by formula: <b>{num(turnOnDelay(bias / 1e3, I) * 1e9, 2)} ns</b></span>
        <span>Ringing: <b>{ring ? `${num(ring.f / 1e9, 2)} GHz` : '·'}</b></span>
        <span>Small-signal fR: <b>{num(relaxation(I).fR / 1e9, 2)} GHz</b></span>
      </p>
    </div>
  )
}
