import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. — three polarizers, and the one you can buy for a few pounds.
 *
 * Two filters at right angles pass nothing. Slide a third one in *between*
 * them and light comes back. Nothing about a filter-as-sieve picture survives
 * that: adding an obstacle cannot let more through, if what the obstacle does
 * is remove photons that were already the wrong sort.
 *
 * What is actually happening is measurement. A photon leaving the first filter
 * is not "mostly horizontal" — it is horizontal, definitely, with no memory of
 * whatever it was before. Ask it a new question at 45° and it answers, and
 * afterwards it is definitely 45°, again with no memory. The middle filter
 * does not select; it re-prepares. This is the single cheapest demonstration
 * that measurement changes the thing measured, which is why the chapter spends
 * a figure on it rather than an analogy.
 *
 * The numbers are Malus's law, cos²Δ, applied filter to filter — and cos² is
 * the Born rule wearing an optics hat, which is worth noticing.
 */

export default function Polarizers() {
  const [middleOn, setMiddleOn] = useState(true)
  const [middleAngle, setMiddleAngle] = useState(45)

  // Unpolarized light loses half at the first filter whatever its angle; after
  // that each stage is cos² of the angle it turns through.
  const stages = middleOn
    ? [0, middleAngle, 90]
    : [0, 90]

  let intensity = 0.5
  const steps = [{ label: 'after filter 1', value: intensity }]
  for (let i = 1; i < stages.length; i += 1) {
    const delta = ((stages[i] - stages[i - 1]) * Math.PI) / 180
    intensity *= Math.cos(delta) ** 2
    steps.push({ label: `after filter ${i + 1}`, value: intensity })
  }

  const pct = (v) => `${(v * 100).toFixed(1)}%`

  return (
    <div className="fig-pol">
      <div className="fig-pol-controls">
        <button
          type="button"
          className={`fig-pol-toggle${middleOn ? ' is-on' : ''}`}
          onClick={() => setMiddleOn((v) => !v)}
          aria-pressed={middleOn}
        >
          {middleOn ? 'Remove the middle filter' : 'Insert a middle filter'}
        </button>
        <label className={`fig-pol-slider${middleOn ? '' : ' is-disabled'}`}>
          <span>
            Middle filter angle <b>{middleAngle}°</b>
          </span>
          <input
            type="range"
            min="0"
            max="90"
            step="1"
            value={middleAngle}
            onChange={(e) => setMiddleAngle(Number(e.target.value))}
            disabled={!middleOn}
            aria-label="Angle of the middle polarizer in degrees"
            aria-valuetext={`${middleAngle} degrees`}
          />
        </label>
      </div>

      <svg
        className="fig-pol-bench"
        viewBox="0 0 480 190"
        role="img"
        aria-label={`Light through ${middleOn ? 'three' : 'two'} polarizers; ${pct(intensity)} gets through`}
      >
        {/* The beam, drawn thinner at each stage — its width is the intensity,
            so the figure is a chart as well as a diagram. */}
        {(() => {
          const xs = middleOn ? [40, 150, 260, 370] : [40, 190, 370]
          const widths = [1, ...steps.map((s) => s.value)]
          return xs.slice(0, -1).map((x, i) => {
            const w = Math.max(1.5, widths[i] * 34)
            return (
              <rect
                key={x}
                className={`fig-pol-beam${widths[i] < 0.005 ? ' is-dark' : ''}`}
                x={x}
                y={95 - w / 2}
                width={xs[i + 1] - x}
                height={w}
                rx={w / 2}
              />
            )
          })
        })()}

        {(middleOn ? [0, middleAngle, 90] : [0, 90]).map((angle, i) => {
          const xs = middleOn ? [150, 260, 370] : [190, 370]
          const cx = xs[i]
          const rad = (angle * Math.PI) / 180
          // Drawn as the slot the filter passes: a horizontal filter shows a
          // horizontal slit, which is the mental model that makes the third
          // filter surprising in the first place.
          const dx = 22 * Math.cos(rad)
          const dy = -22 * Math.sin(rad)
          return (
            <g key={`${i}-${angle}`}>
              <rect className="fig-pol-plate" x={cx - 26} y={40} width="52" height="110" rx="4" />
              <line
                className="fig-pol-slot"
                x1={cx - dx}
                y1={95 - dy}
                x2={cx + dx}
                y2={95 + dy}
              />
              <text className="fig-pol-plate-label" x={cx} y={168}>{angle}°</text>
            </g>
          )
        })}

        <text className="fig-pol-in" x="10" y="66">light in</text>
        <text className={`fig-pol-out${intensity < 0.005 ? ' is-none' : ''}`} x="404" y="88">
          {intensity < 0.005 ? 'nothing' : pct(intensity)}
        </text>
      </svg>

      <ol className="fig-pol-ledger">
        {steps.map((step) => (
          <li key={step.label}>
            <span className="fig-pol-ledger-key">{step.label}</span>
            <span className="fig-pol-ledger-bar">
              <span style={{ width: `${step.value * 100}%` }} />
            </span>
            <span className="fig-pol-ledger-val">{pct(step.value)}</span>
          </li>
        ))}
      </ol>
      <SettledReadout
        text={`${middleOn ? `Middle filter at ${middleAngle} degrees` : 'No middle filter'}: ${pct(intensity)} of the light gets through.`}
      />

      <p className="fig-pol-foot">
        {middleOn && middleAngle > 2 && middleAngle < 88 ? (
          <>
            Three filters, and <b>{pct(intensity)}</b> gets through. Take the
            middle one away and it drops to nothing. Adding an obstacle let more
            light past, which no sieve can do and every measurement can.
          </>
        ) : (
          <>
            Crossed filters pass <b>nothing</b>. Light leaving the first filter
            is horizontal, with no vertical component for the last one to pass.
            Put a filter in between and watch what happens.
          </>
        )}
      </p>
    </div>
  )
}
