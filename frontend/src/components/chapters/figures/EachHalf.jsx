import { useState } from 'react'
import { c } from './gateMath.js'
import { reducedBloch, blochLength, concurrence, probs4, KETS } from './twoQubitMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — turn the entanglement up and watch both arrows shrink to nothing.
 *
 * This is the figure that earns the chapter's strangest sentence: you can know
 * everything about the pair and nothing about either half. Saying it is cheap.
 * Watching two Bloch arrows shorten as the dial turns, and reach zero exactly
 * when the pair becomes maximally entangled, is not.
 *
 * The dial produces a family that runs continuously from a product state to a
 * Bell state, so the reader sees that entanglement is a quantity rather than a
 * switch. cos and sin of the same angle keep the state normalised at every
 * setting.
 *
 * A zero length arrow is drawn as a dot at the centre and labelled, because
 * the centre of the Bloch sphere is a place a beginner has never been told
 * about. Every state in chapters 1 to 4 was on the surface.
 */

const SIZE = 150
const O = SIZE / 2
const R = 52

/* cos(t)|00> + sin(t)|11>: a product state at both ends of the dial and a Bell
   state in the middle, with everything in between legal and normalised. */
function family(deg) {
  const t = (deg * Math.PI) / 180
  return [c(Math.cos(t)), c(0), c(0), c(Math.sin(t))]
}

function Sphere({ label, r, len }) {
  const tip = { x: O + r.x * R, y: O - r.z * R }
  const flat = len < 0.02

  return (
    <div className="fig-half-sphere">
      <p className="fig5-label">Qubit {label} on its own</p>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`Qubit ${label}, arrow length ${len.toFixed(2)}`}>
        <circle className="fig5-ring" cx={O} cy={O} r={R} />
        <line className="fig5-axis is-faint" x1={O - R - 6} y1={O} x2={O + R + 6} y2={O} />
        <line className="fig5-axis is-faint" x1={O} y1={O - R - 6} x2={O} y2={O + R + 6} />
        <text className="fig5-axis-label" x={O} y={O - R - 10} textAnchor="middle">|0⟩</text>
        <text className="fig5-axis-label" x={O} y={O + R + 16} textAnchor="middle">|1⟩</text>
        {!flat && <line className="fig-half-arrow" x1={O} y1={O} x2={tip.x} y2={tip.y} />}
        <circle className={`fig-half-tip${flat ? ' is-flat' : ''}`} cx={tip.x} cy={tip.y} r={flat ? 5 : 4} />
      </svg>
      <p className={`fig-half-len${flat ? ' is-flat' : ''}`}>
        length <b>{len.toFixed(2)}</b>
        {flat && <em>the centre, not a point on the surface</em>}
      </p>
    </div>
  )
}

export default function EachHalf() {
  const [deg, setDeg] = useState(45)
  const psi = family(deg)
  const cn = concurrence(psi)
  const p = probs4(psi)
  const rA = reducedBloch(psi, 'A')
  const rB = reducedBloch(psi, 'B')
  const lA = blochLength(psi, 'A')
  const lB = blochLength(psi, 'B')
  const maximal = cn > 0.99

  return (
    <div className="fig5-panel fig-half">
      <label className="fig5-slider">
        <span>Dial, at <b>{deg}°</b></span>
        <input type="range" min="0" max="90" step="1" value={deg} onChange={(e) => setDeg(Number(e.target.value))} aria-valuetext={`${deg} degrees`} />
      </label>

      <div className="fig5-chips">
        {[0, 22, 45, 68, 90].map((d) => (
          <button
            key={d}
            type="button"
            className={`fig5-chip${deg === d ? ' is-active' : ''}`}
            onClick={() => setDeg(d)}
          >
            {d === 0 ? '|00⟩' : d === 90 ? '|11⟩' : d === 45 ? 'Φ+' : `${d}°`}
          </button>
        ))}
      </div>

      <p className="fig-half-state">
        {KETS.map((k, i) => (Math.abs(psi[i].re) > 0.005 ? `${psi[i].re.toFixed(2)} ${k}` : null))
          .filter(Boolean)
          .join('  +  ')}
      </p>

      <div className="fig5-meter">
        <span className="fig5-meter-label">Entangled</span>
        <span className="fig5-meter-track">
          <span className="fig5-meter-fill" style={{ width: `${cn * 100}%` }} />
        </span>
        <span className="fig5-meter-val">{cn.toFixed(2)}</span>
      </div>

      <div className="fig-half-spheres">
        <Sphere label="A" r={rA} len={lA} />
        <Sphere label="B" r={rB} len={lB} />
      </div>
      <SettledReadout text={`Entangled ${cn.toFixed(2)}. Length of A ${lA.toFixed(2)}, length of B ${lB.toFixed(2)}`} />

      <dl className="fig5-readout">
        <div>
          <dt>The pair is described by</dt>
          <dd>4 amplitudes, exactly known</dd>
        </div>
        <div>
          <dt>Chance A alone reads 0</dt>
          <dd>{(p[0] + p[1]).toFixed(2)}</dd>
        </div>
        <div>
          <dt>Chance B alone reads 0</dt>
          <dd>{(p[0] + p[2]).toFixed(2)}</dd>
        </div>
      </dl>

      <p className={`fig5-verdict${maximal ? ' is-on' : ''}`}>
        {maximal
          ? 'Both arrows have vanished. The pair is described exactly by four amplitudes, and neither qubit has a state of its own to draw. Everything you know is about the relationship.'
          : deg === 0 || deg === 90
            ? 'A product state. Both arrows are full length, both qubits have their own state, and the meter reads zero.'
            : 'Partly entangled. The arrows are shorter than 1 and longer than 0, and the pair is somewhere between two qubits and one object.'}
      </p>
    </div>
  )
}
