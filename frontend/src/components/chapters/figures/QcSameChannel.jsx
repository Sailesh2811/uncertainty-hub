import { useState } from 'react'
import {
  ketFromAngles, densityOf, krausOf, krausFromUnitary, dephasingUnitary, applyKraus, maxDiff,
} from '../../../lib/quantum/densityMatrix.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - two different Kraus sets can be one channel.
 *
 * Story 1: with probability p a Z error happens, otherwise nothing:
 * K = √(1 − p) I and √p Z. Story 2: the environment partly records the Z
 * value (the "look" interaction of the previous figure, at the angle whose
 * cosine is 1 − 2p): K = diag(1, 1 − 2p) and diag(0, 2√(p(1 − p))). The input
 * sliders reuse θ and φ as the input state's Bloch angles, as in the
 * density matrices chapter. The operators are different, yet for
 * every input the outputs are equal, so no experiment on the qubit can say
 * which story happened. At p = 1/2 story 2 is the pair of projectors
 * |0⟩⟨0| and |1⟩⟨1|: a random Z and a Z measurement nobody reads are the same
 * channel.
 */

const SUB = ['₀', '₁']

export default function QcSameChannel() {
  const [p, setP] = useState(0.5)
  const [theta, setTheta] = useState(90)
  const [phi, setPhi] = useState(0)
  const randomZ = krausOf('phase_flip', p)
  const look = krausFromUnitary(dephasingUnitary(Math.acos(1 - 2 * p)))
  const rho = densityOf(ketFromAngles((theta * Math.PI) / 180, (phi * Math.PI) / 180))
  const a = applyKraus(rho, randomZ)
  const b = applyKraus(rho, look)
  const gap = maxDiff(a, b)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Strength p</span>
          <input type="range" min="0" max="1" step="0.01" value={p} onChange={(e) => setP(Number(e.target.value))}
            aria-label="Channel strength p" aria-valuetext={`p ${p.toFixed(2)}`} />
          <b>{p.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Input θ</span>
          <input type="range" min="0" max="180" step="1" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Input polar angle theta" aria-valuetext={`theta ${theta} degrees`} />
          <b>{theta}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>Input φ</span>
          <input type="range" min="0" max="355" step="5" value={phi} onChange={(e) => setPhi(Number(e.target.value))}
            aria-label="Input azimuth phi" aria-valuetext={`phi ${phi} degrees`} />
          <b>{phi}°</b>
        </label>
      </div>

      <div className="fig-dm-two">
        <div className="fig-dm-card">
          <p className="fig-dm-card-title">Story 1: a Z error with probability p</p>
          <div className="fig-dm-outer">
            {randomZ.map((K, i) => <DensityGrid key={i} rho={K} title={`K${SUB[i]}`} compact />)}
          </div>
          <DensityGrid rho={a} title="Output ρ" />
        </div>
        <div className="fig-dm-card">
          <p className="fig-dm-card-title">Story 2: the environment partly records the Z value</p>
          <div className="fig-dm-outer">
            {look.map((K, i) => <DensityGrid key={i} rho={K} title={`K${SUB[i]}`} compact />)}
          </div>
          <DensityGrid rho={b} title="Output ρ" />
        </div>
      </div>

      <p className="fig-dm-readout">
        <span>Largest difference between the outputs: <b>{gap < 5e-13 ? '0' : gap.toExponential(1)}</b></span>
      </p>
      <SettledReadout
        text={`p ${p.toFixed(2)}, input theta ${theta}, phi ${phi} degrees: the two Kraus sets give the same output matrix.`}
      />
    </div>
  )
}
