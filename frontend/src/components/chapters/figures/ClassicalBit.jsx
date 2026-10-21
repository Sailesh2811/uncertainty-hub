import { useState } from 'react'

/**
 * Fig. — a classical bit, as a thing rather than as a symbol.
 *
 * The point this figure has to make is the one everybody skips: a bit is not
 * the number 0 or 1, it is a physical quantity that some engineer agreed to
 * *read* as 0 or 1. Here that is a voltage on a wire, with a threshold drawn
 * across it and a comfortable dead band either side. Everything that makes
 * classical computing easy is visible in that dead band — noise has to move
 * the line a long way before the reading changes, which is why you can copy a
 * bit forever without it degrading.
 *
 * Interactive rather than looping: flipping it yourself is the whole content.
 */
export default function ClassicalBit() {
  const [on, setOn] = useState(false)
  const level = on ? 3.3 : 0

  return (
    <div className="fig-bit">
      <button
        type="button"
        className={`fig-bit-switch${on ? ' is-on' : ''}`}
        onClick={() => setOn((v) => !v)}
        aria-pressed={on}
      >
        <span className="fig-bit-switch-track">
          <span className="fig-bit-switch-knob" />
        </span>
        <span className="fig-bit-switch-copy">
          <span className="fig-bit-switch-label">Flip the bit</span>
          <span className="fig-bit-switch-value">{on ? '1' : '0'}</span>
        </span>
      </button>

      <svg className="fig-bit-meter" viewBox="0 0 360 190" role="img" aria-label={`Line voltage ${level} volts, read as ${on ? 1 : 0}`}>
        {/* The two bands a reader is allowed to land in, and the forbidden
            gap between them. Drawn first so everything else sits over it. */}
        <rect className="fig-bit-band is-high" x="52" y="24" width="284" height="34" rx="3" />
        <rect className="fig-bit-band is-low" x="52" y="132" width="284" height="34" rx="3" />

        <line className="fig-bit-threshold" x1="52" y1="95" x2="336" y2="95" />
        <text className="fig-bit-tick" x="44" y="45">3.3 V</text>
        <text className="fig-bit-tick" x="44" y="99">1.65 V</text>
        <text className="fig-bit-tick" x="44" y="153">0.0 V</text>

        <text className="fig-bit-band-label" x="60" y="46">reads as 1</text>
        <text className="fig-bit-band-label" x="60" y="154">reads as 0</text>

        {/* The line itself. A single transition drawn as a step, because that
            is what the wire does — it does not pass through the middle in any
            way the reader is allowed to observe. */}
        <path
          className="fig-bit-trace"
          d={on ? 'M 152 149 L 180 149 L 200 41 L 328 41' : 'M 152 41 L 180 41 L 200 149 L 328 149'}
        />
        <circle className="fig-bit-head" cx="328" cy={on ? 41 : 149} r="5" />

        {/* Parked right of the transition (x 180 to 200) and below the
            threshold rule, both of which it used to be drawn straight
            through. Nothing else is drawn between the rule and the low band
            on this side, so the full label fits on one line. */}
        <g className="fig-bit-gap">
          <line x1="214" y1="60" x2="214" y2="130" />
          <text x="222" y="115">no legal value here</text>
        </g>
      </svg>
    </div>
  )
}
