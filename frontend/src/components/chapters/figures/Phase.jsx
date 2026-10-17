import { useState } from 'react'
import { useReducedMotion, useVisibleClock } from '../useChapterMotion.js'

/**
 * Fig. — global phase is invisible, relative phase is everything.
 *
 * Two dials side by side. On the left, both amplitudes are rotated together;
 * on the right, only the |1⟩ amplitude turns. The probabilities under each are
 * the same in both cases — which is the trap — but only the right-hand state
 * is a different state, and the little |+⟩ / |−⟩ readout is what gives it
 * away.
 *
 * The left panel is doing something unusual for a figure: demonstrating that
 * nothing happens. That is worth a panel, because "you can multiply the whole
 * state by any unit complex number and it is the same state" is otherwise a
 * throwaway line that readers file under "probably a technicality" and then
 * trip over for the next three lessons.
 */

function Dial({ title, note, angleA, angleB, tag }) {
  const cx = 70
  const cy = 70
  // Two lengths, not one. In the left-hand panel the two hands sit at the same
  // angle for every frame, so drawn at equal radius the second hides the first
  // and the panel appears to show a single hand — which is the opposite of the
  // point it exists to make.
  const RA = 46
  const RB = 31

  const tip = (angle, r) => ({
    x: cx + r * Math.cos(angle),
    y: cy - r * Math.sin(angle),
  })

  const a = tip(angleA, RA)
  const b = tip(angleB, RB)

  return (
    <div className="fig-phase-panel">
      <p className="fig-phase-title">{title}</p>
      <svg viewBox="0 0 140 140" role="img" aria-label={title}>
        <circle className="fig-phase-ring" cx={cx} cy={cy} r={RA} />
        <circle className="fig-phase-ring is-inner" cx={cx} cy={cy} r={RB} />
        <line className="fig-phase-ax" x1={cx - RA - 8} y1={cy} x2={cx + RA + 8} y2={cy} />
        <line className="fig-phase-ax" x1={cx} y1={cy - RA - 8} x2={cx} y2={cy + RA + 8} />

        <line className="fig-phase-hand is-a" x1={cx} y1={cy} x2={a.x} y2={a.y} />
        <circle className="fig-phase-dot is-a" cx={a.x} cy={a.y} r="4.5" />
        <line className="fig-phase-hand is-b" x1={cx} y1={cy} x2={b.x} y2={b.y} />
        <circle className="fig-phase-dot is-b" cx={b.x} cy={b.y} r="4.5" />
      </svg>
      <p className="fig-phase-legend">
        <span className="is-a">α, on |0⟩</span>
        <span className="is-b">β, on |1⟩</span>
      </p>
      <p className="fig-phase-tag">{tag}</p>
      <p className="fig-phase-note">{note}</p>
    </div>
  )
}

export default function Phase() {
  const [rel, setRel] = useState(180)
  const reduced = useReducedMotion()
  const [ref, t] = useVisibleClock({ paused: reduced })

  // The global phase turns on its own — it is the thing that does not matter,
  // so it is the thing the reader does not get a control for. Held at a tilt
  // when motion is reduced so the still frame still shows both hands off zero.
  const drift = reduced ? 0.9 : t * 0.9
  const relRad = (rel * Math.PI) / 180

  // The right-hand state, written out. At 0° it is |+⟩, at 180° it is |−⟩ —
  // two states that a probability-only reading cannot tell apart.
  const named = rel === 0 ? '|+⟩' : rel === 180 ? '|−⟩' : null

  return (
    <div className="fig-phase" ref={ref}>
      <div className="fig-phase-panels">
        <Dial
          title="Turning both together"
          tag="Global phase"
          note="Both hands move. Every measurable prediction is identical. This is the same state, written differently."
          angleA={drift}
          angleB={drift}
        />
        <Dial
          title="Turning only one"
          tag="Relative phase"
          note="The angle between the hands has changed. This is a different state, and a later gate can tell them apart."
          angleA={drift}
          angleB={drift + relRad}
        />
      </div>

      <label className="fig-phase-slider">
        <span>
          Angle between the two hands <b>{rel}°</b>
          {named && <em>, this is {named}</em>}
        </span>
        <input
          type="range"
          min="0"
          max="360"
          step="1"
          value={rel}
          onChange={(e) => setRel(Number(e.target.value))}
          aria-label="Relative phase in degrees"
          aria-valuetext={`${rel} degrees${rel === 0 ? ', the state ket plus' : rel === 180 ? ', the state ket minus' : ''}`}
        />
      </label>

      <p className="fig-phase-foot">
        Both panels give <b>P(0) = 0.50</b> and <b>P(1) = 0.50</b> at every
        setting. Probabilities alone cannot see the difference between them,
        which is exactly why a qubit is more than a biased coin.
      </p>
    </div>
  )
}
