import { useState } from 'react'
import {
  KETS, densityOf, krausOf, applyKraus, fidelityToPure, averageGateFidelity, OCTAHEDRON,
} from '../../../lib/quantum/densityMatrix.js'
import { QC_CHANNELS, channelLabel, prettyKet } from './quantumChannels.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the average gate fidelity of a noisy "do nothing" gate.
 *
 * Choose a channel and its strength. Each bar is ⟨ψ|E(|ψ⟩⟨ψ|)|ψ⟩, how well one
 * input survives, for the six states ±x, ±y, ±z. Their mean is the average
 * over every pure input, exactly, because the quantity is quadratic in the
 * state. Depolarizing treats all six alike, 1 − p/2 each; a phase flip spares
 * |0⟩ and |1⟩ and hits the other four.
 */

export default function DistGateFidelity() {
  const [channel, setChannel] = useState('depolarizing')
  const [p, setP] = useState(0.1)
  const Ks = krausOf(channel, p)
  const each = OCTAHEDRON.map((k) => ({ k, f: fidelityToPure(applyKraus(densityOf(KETS[k]), Ks), KETS[k]) }))
  const avg = averageGateFidelity(Ks)

  return (
    <div className="fig-dm-panel">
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

      <div className="fig-dm-eigs">
        {each.map(({ k, f }) => (
          <div key={k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">input {prettyKet(k)}</span>
            <span className="fig-dm-bar"><span style={{ width: `${f * 100}%` }} /></span>
            <b>{f.toFixed(3)}</b>
          </div>
        ))}
      </div>

      <p className="fig-dm-readout">
        <span>Average gate fidelity: <b>{avg.toFixed(3)}</b></span>
        <span>Infidelity 1 − F: <b>{(1 - avg).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${channelLabel(channel)} at ${p.toFixed(2)}: average gate fidelity ${avg.toFixed(3)}.`} />
    </div>
  )
}
