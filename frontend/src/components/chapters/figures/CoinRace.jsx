import { useState } from 'react'
import { GATES, KET0, apply, pgate, probs } from './gateMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the same three steps, run on a coin and on a qubit.
 *
 * "Superposition is not classical randomness" is a claim, and a reader has no
 * way to test a claim. This is the experiment that settles it, and it is set
 * up so that the two lanes are as similar as they can possibly be made: same
 * three steps, same starting value, same readout. Step one spreads the thing
 * over both outcomes. Step two does something that no measurement taken at
 * that moment could detect. Step three spreads it again.
 *
 * The coin lane is fixed at a half no matter what the slider does, and that is
 * not a simplification. A classical mixture has no place to keep a phase,
 * because a probability is a single non negative number, so there is nothing
 * for step two to write on and nothing for step three to read back.
 *
 * The qubit lane sweeps the full range, and at phi = 0 and phi = 180 it is
 * certain. Certainty out of a process that contained a fifty fifty split is
 * the part that cannot be explained away as hidden information.
 */

const PRESETS = [
  { label: 'φ = 0', phi: 0 },
  { label: 'φ = 90°', phi: Math.PI / 2 },
  { label: 'φ = 180°', phi: Math.PI },
]

function Lane({ title, subtitle, steps, p0, p1, note, tone }) {
  return (
    <div className={`fig-race-lane${tone ? ` is-${tone}` : ''}`}>
      <p className="fig-race-lane-title">{title}</p>
      <p className="fig-race-lane-sub">{subtitle}</p>

      <ol className="fig-race-track">
        {steps.map((s, i) => (
          <li key={i} className="fig-race-node">{s}</li>
        ))}
      </ol>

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

      <p className="fig3-note">{note}</p>
    </div>
  )
}

export default function CoinRace() {
  const [deg, setDeg] = useState(0)
  const phi = (deg * Math.PI) / 180

  const psi = apply(GATES.H, apply(pgate(phi), apply(GATES.H, KET0)))
  const [q0, q1] = probs(psi)
  const certain = q0 > 0.999 || q1 > 0.999

  return (
    <div className="fig3-panel fig-race">
      <label className="fig3-slider">
        <span>
          Middle step, set to <b>{deg}°</b>
        </span>
        <input
          type="range"
          min="0"
          max="360"
          step="1"
          value={deg}
          onChange={(e) => setDeg(Number(e.target.value))}
          aria-valuetext={`phi ${deg} degrees`}
        />
      </label>

      <div className="fig3-stops">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className={`fig3-chip${Math.abs(Math.round((p.phi * 180) / Math.PI) - deg) < 2 ? ' is-active' : ''}`}
            onClick={() => setDeg(Math.round((p.phi * 180) / Math.PI))}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="fig-race-lanes">
        <Lane
          title="A fair coin"
          subtitle="Shaken, marked, shaken again"
          steps={['heads up', 'shake', `turn it ${deg}°`, 'shake']}
          p0={0.5}
          p1={0.5}
          note="Turning a coin in its cup changes nothing about the odds, and neither does anything else you could do to it in the middle step. Both bars are stuck at 0.50 for every setting of the slider."
          tone="classical"
        />

        <Lane
          title="A qubit"
          subtitle="H, then a phase, then H"
          steps={['|0⟩', 'H', `P(${deg}°)`, 'H']}
          p0={q0}
          p1={q1}
          note={
            certain
              ? `Certain. Every shot reads ${q0 > 0.5 ? '0' : '1'}, out of a process whose middle stage was an even split.`
              : `P(0) = cos²(φ/2) = ${q0.toFixed(2)}. The slider moves it continuously, and the coin lane has not moved at all.`
          }
          tone="quantum"
        />
      </div>
      <SettledReadout text={`Coin P(0) 0.50, P(1) 0.50. Qubit P(0) ${q0.toFixed(2)}, P(1) ${q1.toFixed(2)}`} />

      <p className={`fig3-verdict${certain ? ' is-on' : ''}`}>
        {certain
          ? 'This setting is the whole argument. Two processes, identical in every visible respect at the halfway point, and only one of them can end in certainty.'
          : 'Sweep the slider and watch the two rows of bars. One of them responds and one of them cannot.'}
      </p>
    </div>
  )
}
