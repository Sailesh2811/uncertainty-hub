import { useState } from 'react'
import { ketFromAngles, mixEnsemble, vonNeumann, shannon } from '../../../lib/quantum/densityMatrix.js'
import BlochDisc from './BlochDisc.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the entropy of a recipe and the entropy of its ρ.
 *
 * The recipe prepares |0⟩ with probability w and a second pure state, an
 * angle Δ away on the Bloch sphere, with probability 1 − w. The recipe's own
 * uncertainty is the Shannon entropy H(w). The state's entropy S(ρ) is never
 * larger, and it equals H(w) only when the two states are orthogonal
 * (Δ = 180°). The closer the two states, the less the mixture can hold.
 */

const rad = (d) => (d * Math.PI) / 180

export default function EntRecipe() {
  const [delta, setDelta] = useState(90)
  const [w, setW] = useState(0.5)
  const a = ketFromAngles(0, 0)
  const b = ketFromAngles(rad(delta), 0)
  const rho = mixEnsemble([{ p: w, psi: a }, { p: 1 - w, psi: b }])
  const S = vonNeumann(rho)
  const Hw = shannon([w, 1 - w])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Angle Δ</span>
          <input type="range" min="0" max="180" step="1" value={delta} onChange={(e) => setDelta(Number(e.target.value))}
            aria-label="Angle between the two states" aria-valuetext={`${delta} degrees`} />
          <b>{delta}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>Weight w</span>
          <input type="range" min="0" max="1" step="0.01" value={w} onChange={(e) => setW(Number(e.target.value))}
            aria-label="Weight of the first state" aria-valuetext={w.toFixed(2)} />
          <b>{w.toFixed(2)}</b>
        </label>
      </div>

      <div className="fig-dm-outer">
        <BlochDisc small label="The two states of the recipe on the Bloch circle"
          points={[
            { r: { x: 0, y: 0, z: 1 }, label: '|0⟩', hollow: true },
            { r: { x: Math.sin(rad(delta)), y: 0, z: Math.cos(rad(delta)) }, label: 'second', hollow: true },
            { r: { x: (1 - w) * Math.sin(rad(delta)), y: 0, z: w + (1 - w) * Math.cos(rad(delta)) }, label: 'ρ' },
          ]} />
        <div className="fig-dm-eigs" style={{ minWidth: '14rem' }}>
          {[{ k: 'Recipe H(w)', v: Hw }, { k: 'State S(ρ)', v: S }].map(({ k, v }) => (
            <div key={k} className="fig-dm-eig">
              <span className="fig-dm-eig-key">{k}</span>
              <span className="fig-dm-bar"><span style={{ width: `${v * 100}%` }} /></span>
              <b>{v.toFixed(3)}</b>
            </div>
          ))}
        </div>
      </div>

      <p className="fig-dm-readout">
        <span>Recipe: <b>{Hw.toFixed(3)} bits</b></span>
        <span>State: <b>{S.toFixed(3)} bits</b></span>
        <span>Lost to overlap: <b>{(Hw - S).toFixed(3)} bits</b></span>
      </p>
      <SettledReadout text={`States ${delta} degrees apart, weight ${w.toFixed(2)}: the recipe has ${Hw.toFixed(3)} bits, the state ${S.toFixed(3)} bits.`} />
    </div>
  )
}
