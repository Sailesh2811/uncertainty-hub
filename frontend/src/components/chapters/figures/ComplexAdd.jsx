import { useState } from 'react'

/**
 * Fig. — adding two numbers that have a direction.
 *
 * This is the arrow version of the wave figure a few parts earlier, and the
 * repetition is the point: the waves gave the reader a physical memory of two
 * things cancelling, and this gives them the arithmetic that memory is
 * standing in for. Amplitudes are added tip-to-tail, and the length of what
 * you end up with is not the sum of the lengths — which is the entire reason a
 * quantum computer is not a very small classical one.
 *
 * Both arrows are unit length, so the resultant runs from 2 (aligned) through
 * √2 (at right angles) to 0 (opposed), and its square runs from 4 to 0.
 *
 * That square is deliberately *not* labelled a probability. Two unit
 * amplitudes are not a normalised state and their sum squares to more than
 * one, so calling it a probability would contradict the part immediately
 * before this one. What it is is a ratio — how much arrives compared with one
 * path on its own — which is the same quantity Fig. 4's ledger reports, and
 * the normalisation that turns it into a probability is a scaling this figure
 * deliberately leaves out so the ratios stay readable.
 */

const U = 62 // pixels per unit amplitude
const OX = 150
const OY = 132

function polar(angleDeg, r = 1) {
  const t = (angleDeg * Math.PI) / 180
  return { x: r * Math.cos(t), y: r * Math.sin(t) }
}

export default function ComplexAdd() {
  const [angle, setAngle] = useState(180)

  const a = polar(0)
  const b = polar(angle)
  const sum = { x: a.x + b.x, y: a.y + b.y }
  const length = Math.hypot(sum.x, sum.y)

  // Screen coordinates. The imaginary axis points up, so y is negated.
  const px = (v) => OX + v.x * U
  const py = (v) => OY - v.y * U

  const cancelled = length < 0.06

  return (
    <div className="fig-cx">
      <label className="fig-cx-slider">
        <span>
          Turn the second amplitude <b>{angle}°</b>
        </span>
        <input
          type="range"
          min="0"
          max="360"
          step="1"
          value={angle}
          onChange={(e) => setAngle(Number(e.target.value))}
          aria-label="Turn the second amplitude, angle"
          aria-valuetext={`${angle} degrees, sum has length ${length.toFixed(2)}`}
        />
      </label>

      <svg
        className="fig-cx-plane"
        viewBox="0 0 300 264"
        role="img"
        aria-label={`Two unit amplitudes ${angle} degrees apart; their sum has length ${length.toFixed(2)}`}
      >
        <line className="fig-cx-ax" x1={OX - 132} y1={OY} x2={OX + 132} y2={OY} />
        <line className="fig-cx-ax" x1={OX} y1={OY - 122} x2={OX} y2={OY + 122} />
        <text className="fig-cx-axlabel is-end" x={OX + 130} y={OY - 8}>real</text>
        <text className="fig-cx-axlabel is-v" x={OX + 5} y={OY - 126}>imaginary</text>

        {/* The unit circle both arrows are stuck on, and the circle of radius
            two the resultant can never leave. */}
        <circle className="fig-cx-ring" cx={OX} cy={OY} r={U} />
        <circle className="fig-cx-ring is-outer" cx={OX} cy={OY} r={2 * U} />

        {/* Tip-to-tail: the second arrow drawn again from the end of the
            first, which is what "adding" means for anything with direction. */}
        <line
          className="fig-cx-ghost"
          x1={px(a)}
          y1={py(a)}
          x2={px(sum)}
          y2={py(sum)}
        />

        <line className="fig-cx-arrow is-a" x1={OX} y1={OY} x2={px(a)} y2={py(a)} />
        <circle className="fig-cx-dot is-a" cx={px(a)} cy={py(a)} r="4.5" />

        <line className="fig-cx-arrow is-b" x1={OX} y1={OY} x2={px(b)} y2={py(b)} />
        <circle className="fig-cx-dot is-b" cx={px(b)} cy={py(b)} r="4.5" />

        {!cancelled && (
          <>
            <line className="fig-cx-arrow is-sum" x1={OX} y1={OY} x2={px(sum)} y2={py(sum)} />
            <circle className="fig-cx-dot is-sum" cx={px(sum)} cy={py(sum)} r="5.5" />
          </>
        )}
        {cancelled && (
          <text className="fig-cx-null" x={OX} y={OY - 14}>the sum is zero</text>
        )}
      </svg>

      <p className="fig-cx-legend">
        <span className="is-a">first amplitude</span>
        <span className="is-b">second amplitude</span>
        <span className="is-sum">their sum</span>
      </p>

      <dl className="fig-cx-readout">
        <div>
          <dt>Length of each</dt>
          <dd>1.00</dd>
        </div>
        <div>
          <dt>Length of the sum</dt>
          <dd>{length.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Squared</dt>
          <dd className="is-lead">
            {(length * length).toFixed(2)}
            <em>× one path alone</em>
          </dd>
        </div>
      </dl>

      <p className="fig-cx-foot">
        Two arrows of length 1 give a sum anywhere from <b>2</b> down to{' '}
        <b>0</b>, and squaring that runs from <b>4</b> down to <b>0</b>.
        Nothing about ordinary addition does that. These two are not a
        normalised state (a real one is scaled so its squares total one), so
        read the bottom number as a ratio against a single path, exactly as in
        Fig. 4.
      </p>
    </div>
  )
}
