import { useState } from 'react'
import {
  KETS, densityOf, krausOf, applyKraus, completeness, blochOf, purity,
} from '../../../lib/quantum/densityMatrix.js'
import { QC_CHANNELS, channelLabel, prettyKet, fmtVec } from './quantumChannels.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a channel acts on ρ through its Kraus operators.
 *
 * Pick one of the four channels of the noise lesson and its strength p, and
 * an input state. The figure shows the channel's Kraus operators K, the input
 * ρ, the output Σ K ρ K†, and the completeness sum Σ K†K, which is I for every
 * channel and every p: that is what keeps the trace at 1.
 */

const INPUTS = ['|0>', '|1>', '|+>', '|+i>']
const SUB = ['₀', '₁', '₂', '₃']

export default function QcKraus() {
  const [channel, setChannel] = useState('phase_flip')
  const [p, setP] = useState(0.1)
  const [input, setInput] = useState('|+>')
  const Ks = krausOf(channel, p)
  const rho = densityOf(KETS[input])
  const out = applyKraus(rho, Ks)
  const r = blochOf(out)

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
        <div className="fig-dm-row" role="group" aria-label="Input state">
          {INPUTS.map((k) => (
            <button key={k} type="button" aria-pressed={input === k} className={`fig-dm-chip${input === k ? ' is-on' : ''}`} onClick={() => setInput(k)}>
              in: {prettyKet(k)}
            </button>
          ))}
        </div>
      </div>

      <div className="fig-dm-outer">
        {Ks.map((K, i) => (
          <DensityGrid key={i} rho={K} title={`K${SUB[i]}`} compact />
        ))}
      </div>

      <div className="fig-dm-outer">
        <DensityGrid rho={rho} title={`ρ in, the state ${prettyKet(input)}`} />
        <span className="fig-dm-op" aria-hidden="true">→</span>
        <DensityGrid rho={out} title="ρ out = Σ K ρ K†" />
        <DensityGrid rho={completeness(Ks)} title="Σ K†K" compact />
      </div>

      <p className="fig-dm-readout">
        <span>Bloch vector out: <b>{fmtVec(r)}</b></span>
        <span>Purity out: <b>{purity(out).toFixed(3)}</b></span>
        <span>Kraus operators: <b>{Ks.length}</b></span>
      </p>
      <SettledReadout
        text={`${channelLabel(channel)} at p ${p.toFixed(2)} on ${prettyKet(input)}: output Bloch vector ${fmtVec(r)}, purity ${purity(out).toFixed(3)}. The sum of K dagger K is the identity.`}
      />
    </div>
  )
}
