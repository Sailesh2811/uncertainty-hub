import { useState } from 'react'
import { shannon } from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - Shannon entropy counts the average number of yes or no questions.
 *
 * Four outcomes with weights you set (they are normalised). The bars are the
 * probabilities and the readout is H = −Σ p log₂ p in bits. A fair four-sided
 * die gives 2 bits, the most four outcomes can have; a certain outcome gives
 * 0; the preset (1/2, 1/4, 1/8, 1/8) gives 1.75 bits, the number of questions
 * the best question tree asks on average.
 */

const PRESETS = [
  { id: 'fair', label: 'Fair die', w: [1, 1, 1, 1] },
  { id: 'skew', label: '1/2, 1/4, 1/8, 1/8', w: [4, 2, 1, 1] },
  { id: 'sure', label: 'Certain', w: [1, 0, 0, 0] },
]

const NAMES = ['a', 'b', 'c', 'd']

export default function EntShannon() {
  const [w, setW] = useState([4, 2, 1, 1])
  const total = w.reduce((s, v) => s + v, 0) || 1
  const p = w.map((v) => v / total)
  const H = shannon(p)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Preset">
        {PRESETS.map((pr) => {
          const on = pr.w.every((v, i) => v === w[i])
          return (
            <button key={pr.id} type="button" aria-pressed={on} className={`fig-dm-chip${on ? ' is-on' : ''}`} onClick={() => setW(pr.w)}>
              {pr.label}
            </button>
          )
        })}
      </div>
      <div className="fig-dm-controls">
        {w.map((v, i) => (
          <label key={NAMES[i]} className="fig-dm-slider">
            <span>Weight of {NAMES[i]}</span>
            <input type="range" min="0" max="8" step="1" value={v}
              onChange={(e) => setW((prev) => prev.map((x, j) => (j === i ? Number(e.target.value) : x)))}
              aria-label={`Weight of outcome ${NAMES[i]}`} aria-valuetext={`${v}`} />
            <b>{v}</b>
          </label>
        ))}
      </div>

      <div className="fig-dm-eigs">
        {p.map((v, i) => (
          <div key={NAMES[i]} className="fig-dm-eig">
            <span className="fig-dm-eig-key">P({NAMES[i]})</span>
            <span className="fig-dm-bar"><span style={{ width: `${v * 100}%` }} /></span>
            <b>{v.toFixed(3)}</b>
          </div>
        ))}
      </div>

      <p className="fig-dm-readout">
        <span>H = −Σ p log₂ p: <b>{H.toFixed(3)} bits</b></span>
        <span>Most for four outcomes: <b>2 bits</b></span>
      </p>
      <SettledReadout text={`Probabilities ${p.map((v) => v.toFixed(3)).join(', ')}: Shannon entropy ${H.toFixed(3)} bits.`} />
    </div>
  )
}
