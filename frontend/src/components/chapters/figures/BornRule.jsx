import { useState } from 'react'

/**
 * Fig. — the Born rule as an area, not a formula.
 *
 * |α|² is taught as a rule to memorise and is really a statement about
 * geometry: the amplitudes are the sides of a right triangle whose hypotenuse
 * is fixed at one, so their squares are two areas that have no choice but to
 * add to one. Drawn as literal squares on the two legs, Pythagoras does the
 * explaining and the reader never has to take normalisation on faith.
 */
export default function BornRule() {
  const [theta, setTheta] = useState(106)

  const rad = (theta * Math.PI) / 180
  const a = Math.cos(rad / 2)
  const b = Math.sin(rad / 2)
  const p0 = a * a
  const p1 = b * b

  // One unit of amplitude is this many user units; the squares are drawn at
  // their true side length, so their areas really are in the ratio the numbers
  // claim. The origin sits far enough right and high enough that the largest
  // possible square on either leg still fits inside the box.
  const U = 110
  const ax = U * a
  const bx = U * b
  const ox = 132
  const oy = 148

  // Below about this side length the square is narrower than its own caption,
  // so the caption moves outside it rather than spilling over the edges. It
  // still has to be readable at θ = 5°, where one square is a sliver.
  const fits = (side) => side > 82

  return (
    <div className="fig-born">
      <label className="fig-born-slider">
        <span>
          Tilt the state <b>θ = {theta}°</b>
        </span>
        <input
          type="range"
          min="0"
          max="180"
          step="1"
          value={theta}
          onChange={(e) => setTheta(Number(e.target.value))}
          aria-label="Tilt the state, theta"
          aria-valuetext={`theta ${theta} degrees, alpha squared ${p0.toFixed(2)}, beta squared ${p1.toFixed(2)}`}
        />
      </label>

      <svg
        className="fig-born-svg"
        viewBox="0 0 420 292"
        role="img"
        aria-label={`Amplitudes ${a.toFixed(2)} and ${b.toFixed(2)}; the squares built on them have areas ${p0.toFixed(2)} and ${p1.toFixed(2)}`}
      >
        {/* The classical Pythagoras construction: each square is built on the
            outside of its own leg, so neither one covers the triangle and the
            two areas can be compared directly against each other. */}
        <rect
          className="fig-born-square is-zero"
          x={ox - ax}
          y={oy - ax}
          width={ax}
          height={ax}
        />
        <text
          className={`fig-born-area${fits(ax) ? '' : ' is-outside'}`}
          x={fits(ax) ? ox - ax / 2 : ox - ax - 10}
          y={fits(ax) ? oy - ax / 2 : oy - ax / 2}
        >
          |α|² = {p0.toFixed(2)}
        </text>

        <rect
          className="fig-born-square is-one"
          x={ox}
          y={oy}
          width={bx}
          height={bx}
        />
        <text
          className={`fig-born-area${fits(bx) ? '' : ' is-outside is-right'}`}
          x={fits(bx) ? ox + bx / 2 : ox + bx + 10}
          y={fits(bx) ? oy + bx / 2 : oy + bx / 2}
        >
          |β|² = {p1.toFixed(2)}
        </text>

        {/* The triangle: legs α and β, hypotenuse pinned at 1. */}
        <line className="fig-born-leg" x1={ox} y1={oy} x2={ox} y2={oy - ax} />
        <line className="fig-born-leg" x1={ox} y1={oy} x2={ox + bx} y2={oy} />
        <line className="fig-born-hyp" x1={ox} y1={oy - ax} x2={ox + bx} y2={oy} />
        <rect className="fig-born-right-angle" x={ox} y={oy - 13} width="13" height="13" />

        {/* Side labels sit inside the triangle with a halo, which is the only
            place on this construction that is never covered by a square. */}
        <text className="fig-born-side" x={ox + 8} y={oy - ax / 2}>α = {a.toFixed(2)}</text>
        <text className="fig-born-side is-h" x={ox + bx / 2} y={oy - 8}>β = {b.toFixed(2)}</text>
        <text className="fig-born-hyp-label" x={ox + bx / 2 + 16} y={oy - ax / 2 - 10}>
          length 1, always
        </text>
      </svg>

      <p className="fig-born-caption">
        The areas of the two squares add to the area of the square on the
        hypotenuse, which is 1, whatever the tilt. That is all normalisation
        is: <b>{p0.toFixed(2)} + {p1.toFixed(2)} = 1.00</b>
      </p>
    </div>
  )
}
