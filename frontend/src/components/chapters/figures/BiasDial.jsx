import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the dial between the two outcomes, with the squaring made visible.
 *
 * The single most reliable beginner error in this lesson is reading an
 * amplitude as a probability. Telling them to square it does not fix it,
 * because in the only example anyone ever sees, the even superposition, the
 * amplitude 0.71 and the probability 0.50 are both "about a half" and the
 * mistake costs nothing.
 *
 * So the figure is a continuous dial, and it shows the two numbers in the same
 * row at every setting. At the default the gap is loud: an amplitude of 0.89
 * next to a probability of 0.80, which no amount of squinting turns into the
 * same quantity. The shot strip underneath is what settles it, because a
 * reader who believed the amplitude was the probability predicted 89 ones in a
 * hundred and got 20.
 */

/* A named landmark every few degrees, so the slider has somewhere to aim. */
const STOPS = [
  { deg: 0, label: '|0⟩' },
  { deg: 53.13, label: '√0.8 on |0⟩' },
  { deg: 90, label: '|+⟩' },
  { deg: 126.87, label: '√0.8 on |1⟩' },
  { deg: 180, label: '|1⟩' },
]

/** A tiny seeded generator, so a run of shots is stable until it is re-rolled. */
function run(p1, seed) {
  let x = seed || 1
  const out = []
  for (let i = 0; i < 100; i += 1) {
    x = (x * 1664525 + 1013904223) % 4294967296
    out.push(x / 4294967296 < p1 ? 1 : 0)
  }
  return out
}

export default function BiasDial() {
  const [deg, setDeg] = useState(53.13)
  const [seed, setSeed] = useState(7)

  const theta = (deg * Math.PI) / 180
  const alpha = Math.cos(theta / 2)
  const beta = Math.sin(theta / 2)
  const p0 = alpha * alpha
  const p1 = beta * beta

  const shots = run(p1, seed)
  const ones = shots.filter((s) => s === 1).length

  return (
    <div className="fig3-panel fig-bias">
      <label className="fig3-slider">
        <span>
          Tilt θ <b>{Math.round(deg)}°</b>
        </span>
        <input
          type="range"
          min="0"
          max="180"
          step="0.01"
          value={deg}
          onChange={(e) => setDeg(Number(e.target.value))}
          aria-valuetext={`theta ${Math.round(deg)} degrees`}
        />
      </label>

      <div className="fig3-stops">
        {STOPS.map((s) => (
          <button
            key={s.deg}
            type="button"
            className={`fig3-chip${Math.abs(s.deg - deg) < 0.5 ? ' is-active' : ''}`}
            onClick={() => setDeg(s.deg)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <table className="fig3-table fig-bias-table">
        <thead>
          <tr>
            <th scope="col">Outcome</th>
            <th scope="col">Amplitude</th>
            <th scope="col">Squared</th>
            <th scope="col">Probability</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">0</th>
            <td>{alpha.toFixed(3)}</td>
            <td>{alpha.toFixed(3)}² </td>
            <td className="is-key">{p0.toFixed(3)}</td>
          </tr>
          <tr>
            <th scope="row">1</th>
            <td>{beta.toFixed(3)}</td>
            <td>{beta.toFixed(3)}² </td>
            <td className="is-key">{p1.toFixed(3)}</td>
          </tr>
        </tbody>
      </table>
      <SettledReadout text={`P(0) ${p0.toFixed(3)}, P(1) ${p1.toFixed(3)}. ${100 - ones} zeros and ${ones} ones in 100 shots`} />

      <div className="fig3-bars">
        {[p0, p1].map((p, i) => (
          <div className="fig3-bar-row" key={i}>
            <span className="fig3-bar-key">{i}</span>
            <span className="fig3-bar-track">
              <span className="fig3-bar-fill" style={{ width: `${p * 100}%` }} />
            </span>
            <span className="fig3-bar-val">{p.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <div className="fig-bias-shots">
        <div className="fig-bias-grid" aria-label={`One hundred shots, ${ones} of them 1`}>
          {shots.map((s, i) => (
            <span key={i} className={`fig-bias-dot${s ? ' is-one' : ''}`} />
          ))}
        </div>
        <div className="fig-bias-shot-side">
          <p className="fig-bias-count">
            <b>{100 - ones}</b> zeros, <b>{ones}</b> ones
          </p>
          <p className="fig3-note">Expected {Math.round(p1 * 100)} ones in 100.</p>
          <button type="button" className="fig3-btn" onClick={() => setSeed((v) => v + 1)}>
            Roll again
          </button>
        </div>
      </div>

      <p className="fig3-verdict">
        {Math.abs(deg - 90) < 0.5
          ? 'The even case. The two amplitudes are equal, so the odds are 50/50 by symmetry, and reading 0.707 as a chance happens not to mislead you here. Move the slider and the gap opens.'
          : `The amplitude on 1 is ${beta.toFixed(3)} and the probability of 1 is ${p1.toFixed(3)}. They are different numbers, and the shot strip agrees with the second one.`}
      </p>
    </div>
  )
}
