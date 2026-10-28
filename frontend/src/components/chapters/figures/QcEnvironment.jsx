import { useState } from 'react'
import {
  KETS, densityOf, withEnvironment, partialTrace, krausFromUnitary, dampingUnitary, dephasingUnitary,
  purity, blochOf,
} from '../../../lib/quantum/densityMatrix.js'
import { prettyKet, fmtVec } from './quantumChannels.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a channel is a unitary on the qubit and its environment, followed by
 * ignoring the environment.
 *
 * The environment is one extra qubit E that starts in |0⟩. Two interactions:
 *
 *  - Leak: the qubit hands its excitation to E, |1⟩|0⟩ → cos θ|1⟩|0⟩ −
 *    sin θ|0⟩|1⟩ (the sign dampingUnitary uses, so K₁ = −√p|0⟩⟨1|).
 *    Tracing E away is amplitude damping with p = sin²θ.
 *  - Look: E turns by θ only when the qubit is |1⟩, so E partly records the
 *    Z value. Tracing E away multiplies the coherence by cos θ, a phase flip
 *    with p = (1 − cos θ)/2. At θ = 90° the interaction is a CNOT.
 *
 * The pair stays pure (purity 1) for every θ; the qubit alone does not. The
 * two Kraus operators are read straight off the unitary, K_k = ⟨k|U|0⟩.
 */

const INPUTS = ['|1>', '|+>', '|+i>']
const MODES = [
  { id: 'leak', label: 'Leak: hand over energy' },
  { id: 'look', label: 'Look: record the Z value' },
]

export default function QcEnvironment() {
  const [mode, setMode] = useState('leak')
  const [deg, setDeg] = useState(37)
  const [input, setInput] = useState('|+>')
  const theta = (deg * Math.PI) / 180
  const U = mode === 'leak' ? dampingUnitary(theta) : dephasingUnitary(theta)
  const pair = withEnvironment(densityOf(KETS[input]), U)
  const sys = partialTrace(pair, 'A')
  const env = partialTrace(pair, 'B')
  const Ks = krausFromUnitary(U)
  const p = mode === 'leak' ? Math.sin(theta) ** 2 : (1 - Math.cos(theta)) / 2
  const channelName = mode === 'leak' ? 'amplitude damping' : 'a phase flip'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Interaction">
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={mode === m.id} className={`fig-dm-chip${mode === m.id ? ' is-on' : ''}`} onClick={() => setMode(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Interaction θ</span>
          <input type="range" min="0" max="90" step="1" value={deg} onChange={(e) => setDeg(Number(e.target.value))}
            aria-label="Interaction angle theta" aria-valuetext={`theta ${deg} degrees`} />
          <b>{deg}°</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Input state">
          {INPUTS.map((k) => (
            <button key={k} type="button" aria-pressed={input === k} className={`fig-dm-chip${input === k ? ' is-on' : ''}`} onClick={() => setInput(k)}>
              qubit in: {prettyKet(k)}
            </button>
          ))}
        </div>
      </div>

      <div className="fig-dm-pair">
        <DensityGrid rho={pair} title="Qubit and environment after U" compact labels={['|0,0⟩', '|0,1⟩', '|1,0⟩', '|1,1⟩']} />
        <div className="fig-dm-pair-halves">
          <DensityGrid rho={sys} title="The qubit alone (trace over E)" />
          <DensityGrid rho={env} title="The environment alone" />
        </div>
      </div>

      <div className="fig-dm-outer">
        <DensityGrid rho={Ks[0]} title="K₀ = ⟨0|U|0⟩" compact />
        <DensityGrid rho={Ks[1]} title="K₁ = ⟨1|U|0⟩" compact />
      </div>

      <p className="fig-dm-readout">
        <span>Same as {channelName} with p = <b>{p.toFixed(3)}</b></span>
        <span>Purity of the pair: <b>{purity(pair).toFixed(3)}</b></span>
        <span>Purity of the qubit: <b>{purity(sys).toFixed(3)}</b></span>
      </p>
      <SettledReadout
        text={`${mode === 'leak' ? 'Leak' : 'Look'} at theta ${deg} degrees on ${prettyKet(input)}: the qubit alone has Bloch vector ${fmtVec(blochOf(sys))} and purity ${purity(sys).toFixed(3)}, the same as ${channelName} with p ${p.toFixed(3)}. The pair keeps purity ${purity(pair).toFixed(3)}.`}
      />
    </div>
  )
}
