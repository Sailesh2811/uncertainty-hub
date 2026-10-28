import { useState } from 'react'
import { krausOf, applyKraus, traceDistance, blochOf } from '../../../lib/quantum/densityMatrix.js'
import { QC_CHANNELS } from './quantumChannels.js'
import { blochOfState, rhoOfState } from './distanceMeasures.js'
import DistStatePicker from './DistStatePicker.jsx'
import BlochDisc from './BlochDisc.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a channel never brings two states further apart.
 *
 * Choose two states and a channel. The hollow dots are the states before,
 * the filled dots after, and the bars compare the trace distance before and
 * after. For every channel and every pair the second bar is no longer than
 * the first. Depolarizing multiplies the distance by exactly 1 − p.
 */

export default function DistContract() {
  const [a, setA] = useState({ theta: 0, len: 1 })
  const [b, setB] = useState({ theta: 180, len: 1 })
  const [channel, setChannel] = useState('depolarizing')
  const [p, setP] = useState(0.3)
  const rho = rhoOfState(a)
  const sigma = rhoOfState(b)
  const Ks = krausOf(channel, p)
  const rho2 = applyKraus(rho, Ks)
  const sigma2 = applyKraus(sigma, Ks)
  const before = traceDistance(rho, sigma)
  const after = traceDistance(rho2, sigma2)

  return (
    <div className="fig-dm-panel">
      <DistStatePicker name="ρ" value={a} onChange={setA} />
      <DistStatePicker name="σ" value={b} onChange={setB} />
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Channel">
          {QC_CHANNELS.map((c) => (
            <button key={c.id} type="button" aria-pressed={channel === c.id} className={`fig-dm-chip${channel === c.id ? ' is-on' : ''}`} onClick={() => setChannel(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Strength p</span>
          <input type="range" min="0" max="1" step="0.01" value={p} onChange={(e) => setP(Number(e.target.value))}
            aria-label="Channel strength p" aria-valuetext={`p ${p.toFixed(2)}`} />
          <b>{p.toFixed(2)}</b>
        </label>
      </div>

      <div className="fig-dm-outer">
        <BlochDisc small label="The two states before (hollow) and after (filled) the channel"
          points={[
            { r: blochOfState(a), hollow: true },
            { r: blochOfState(b), hollow: true },
            { r: blochOf(rho2), label: 'ρ' },
            { r: blochOf(sigma2), label: 'σ' },
          ]}
          segments={[[blochOf(rho2), blochOf(sigma2)]]} />
        <div className="fig-dm-eigs" style={{ minWidth: '14rem' }}>
          {[{ k: 'D before', v: before }, { k: 'D after', v: after }].map(({ k, v }) => (
            <div key={k} className="fig-dm-eig">
              <span className="fig-dm-eig-key">{k}</span>
              <span className="fig-dm-bar"><span style={{ width: `${v * 100}%` }} /></span>
              <b>{v.toFixed(3)}</b>
            </div>
          ))}
        </div>
      </div>

      <p className="fig-dm-readout">
        <span>Ratio after / before: <b>{before > 1e-9 ? (after / before).toFixed(3) : '·'}</b></span>
        <span>Best guess after: <b>{(0.5 * (1 + after)).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Trace distance ${before.toFixed(3)} before the channel and ${after.toFixed(3)} after.`} />
    </div>
  )
}
