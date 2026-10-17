import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the state vector, wired to what it predicts.
 *
 * One slider moves θ, and everything downstream of it moves at once: the two
 * amplitudes, the column vector, the two squared magnitudes, and the
 * probability bars. The single most common wrong belief about a qubit is that
 * the amplitude *is* the probability, and no sentence dislodges it as reliably
 * as watching α = 0.6 sit next to P(0) = 0.36 and refuse to match.
 *
 * Parameterised by an angle rather than by two free numbers so the state is
 * normalised by construction: cos² + sin² = 1 is doing the work that an
 * "auto-normalise" checkbox would otherwise have to do behind the reader's
 * back, and this way normalisation looks like what it is — a constraint, not
 * a housekeeping step.
 */

const PRESETS = [
  { label: '|0⟩', theta: 0 },
  { label: 'Even split', theta: 90 },
  { label: '|1⟩', theta: 180 },
]

export default function StateVector() {
  const [theta, setTheta] = useState(64)

  const rad = (theta * Math.PI) / 180
  const alpha = Math.cos(rad / 2)
  const beta = Math.sin(rad / 2)
  const p0 = alpha * alpha
  const p1 = beta * beta

  const fmt = (v) => v.toFixed(2)
  const pct = (v) => (v * 100).toFixed(1)

  return (
    <div className="fig-sv">
      <div className="fig-sv-controls">
        <label className="fig-sv-slider">
          <span className="fig-sv-slider-label">
            Tilt the state <b>θ = {theta}°</b>
          </span>
          <input
            type="range"
            min="0"
            max="180"
            step="1"
            value={theta}
            onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="State angle theta in degrees"
            aria-valuetext={`theta ${theta} degrees`}
          />
        </label>
        <div className="fig-sv-presets">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className={`fig-sv-preset${theta === p.theta ? ' is-active' : ''}`}
              aria-pressed={theta === p.theta}
              onClick={() => setTheta(p.theta)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="fig-sv-grid">
        {/* ── The state, written three ways that are the same thing ── */}
        <div className="fig-sv-cell">
          <p className="fig-sv-cell-label">The state</p>
          <p className="fig-sv-ket">
            |ψ⟩ = <b>{fmt(alpha)}</b> |0⟩ + <b>{fmt(beta)}</b> |1⟩
          </p>
          <div className="fig-sv-vector">
            <span className="fig-sv-bracket" aria-hidden="true" />
            <span className="fig-sv-nums">
              <span>{fmt(alpha)}</span>
              <span>{fmt(beta)}</span>
            </span>
            <span className="fig-sv-bracket is-right" aria-hidden="true" />
            <span className="fig-sv-vector-note">
              α<br />β
            </span>
          </div>
        </div>

        {/* ── The arrow. Two amplitudes are two coordinates; the constraint
               that they square to one is the circle they are stuck on. ── */}
        <div className="fig-sv-cell">
          <p className="fig-sv-cell-label">Two numbers are a direction</p>
          {/* Padded viewBox: the axis labels sit outside the unit circle and
              were being clipped by a box drawn tight to it. */}
          <svg viewBox="-10 -10 200 200" role="img" aria-label={`State arrow at ${theta} degrees`}>
            <circle className="fig-sv-unit" cx="90" cy="90" r="66" />
            <line className="fig-sv-ax" x1="90" y1="90" x2="90" y2="18" />
            <line className="fig-sv-ax" x1="90" y1="90" x2="162" y2="90" />
            <text className="fig-sv-axlabel" x="86" y="14">|0⟩</text>
            <text className="fig-sv-axlabel" x="166" y="94">|1⟩</text>

            {/* Components dropped onto both axes: the reader can see α and β
                as projections, which is what they are. */}
            <line className="fig-sv-drop" x1={90 + 66 * beta} y1={90 - 66 * alpha} x2="90" y2={90 - 66 * alpha} />
            <line className="fig-sv-drop" x1={90 + 66 * beta} y1={90 - 66 * alpha} x2={90 + 66 * beta} y2="90" />

            <line className="fig-sv-arrow" x1="90" y1="90" x2={90 + 66 * beta} y2={90 - 66 * alpha} />
            <circle className="fig-sv-tip" cx={90 + 66 * beta} cy={90 - 66 * alpha} r="4.5" />
          </svg>
          <p className="fig-sv-note">
            The arrow sits at θ/2, so |0⟩ and |1⟩ are a quarter turn apart.
            It can point anywhere on the circle but never leave it, and that is
            normalisation.
          </p>
        </div>

        {/* ── What you would actually see ── */}
        <div className="fig-sv-cell">
          <p className="fig-sv-cell-label">Predicted probabilities</p>
          <div className="fig-sv-bars">
            <div className="fig-sv-bar-row">
              <span className="fig-sv-bar-key">0</span>
              <span className="fig-sv-bar-track">
                <span className="fig-sv-bar-fill" style={{ width: `${p0 * 100}%` }} />
              </span>
              <span className="fig-sv-bar-val">{pct(p0)}%</span>
            </div>
            <div className="fig-sv-bar-row">
              <span className="fig-sv-bar-key">1</span>
              <span className="fig-sv-bar-track">
                <span className="fig-sv-bar-fill" style={{ width: `${p1 * 100}%` }} />
              </span>
              <span className="fig-sv-bar-val">{pct(p1)}%</span>
            </div>
          </div>
          <SettledReadout text={`alpha ${fmt(alpha)}, beta ${fmt(beta)}. P(0) ${fmt(p0)}, P(1) ${fmt(p1)}.`} />
          <p className="fig-sv-maths">
            P(0) = |{fmt(alpha)}|² = <b>{fmt(p0)}</b>
            <br />
            P(1) = |{fmt(beta)}|² = <b>{fmt(p1)}</b>
          </p>
          <p className="fig-sv-note">
            Watch the amplitude and its probability disagree. They are not the
            same number, and they match only when one is 0 and the other 1.
          </p>
        </div>
      </div>
    </div>
  )
}
