import { useMemo, useState } from 'react'
import { EDGE, afterCostOnly, labelOf } from './qaoa.js'

/**
 * Fig. — the cost layer, and the nothing it does to probability.
 *
 * This is the step readers most often skip past, because the circuit for it
 * looks like it should be doing the interesting work: it carries the whole
 * graph's structure. What it actually does to the state, alone, is rotate
 * four arrows of equal length by four different angles. Equal length means
 * equal probability, so a measurement taken right here cannot tell the cost
 * layer ran at all.
 *
 * The four arrows are this chapter's four basis states of the single edge,
 * plotted as points in the complex plane: real part on one axis, imaginary
 * part on the other, exactly the amplitudes `afterCostOnly` returns from the
 * project's own statevector engine. Dragging gamma spins them at different
 * speeds, because each one's phase depends on its own cut value, and the
 * probability readout underneath never moves.
 */

const R = 76
const CX = 90
const CY = 90

export default function QaoaPhaseKick() {
  const [gamma, setGamma] = useState(0.9)

  const states = useMemo(() => {
    const result = afterCostOnly(EDGE, gamma)
    return result.statevector.map((amp, i) => ({
      label: labelOf(i, EDGE.n),
      re: amp.re,
      im: amp.im,
      prob: amp.re * amp.re + amp.im * amp.im,
      angle: Math.atan2(amp.im, amp.re),
    }))
  }, [gamma])

  return (
    <div className="fig12-panel fig-qaoa-phase">
      <svg viewBox="0 0 180 180" role="img" aria-label="The four amplitudes of the single edge, as arrows in the complex plane, after the cost layer">
        <circle className="fig12-axis is-faint" cx={CX} cy={CY} r={R} fill="none" />
        <line className="fig12-axis is-faint" x1={CX - R} y1={CY} x2={CX + R} y2={CY} />
        <line className="fig12-axis is-faint" x1={CX} y1={CY - R} x2={CX} y2={CY + R} />
        <text className="fig12-axis-label" x={CX + R + 4} y={CY + 3}>Re</text>
        <text className="fig12-axis-label" x={CX - 8} y={CY - R - 4}>Im</text>

        {states.map((s) => (
          <g key={s.label} className={`fig-qaoa-arrow${s.label === '01' || s.label === '10' ? ' is-cut' : ''}`}>
            <line x1={CX} y1={CY} x2={CX + s.re * R * 2} y2={CY - s.im * R * 2} />
            <circle cx={CX + s.re * R * 2} cy={CY - s.im * R * 2} r="4" />
            <text
              className="fig-qaoa-arrow-label"
              x={CX + s.re * R * 2.35}
              y={CY - s.im * R * 2.35}
              textAnchor="middle"
            >
              {s.label}
            </text>
          </g>
        ))}
      </svg>

      <label className="fig12-slider">
        <span>gamma = <b>{gamma.toFixed(2)}</b> rad</span>
        <input
          type="range"
          min="0"
          max={(2 * Math.PI).toFixed(2)}
          step="0.01"
          value={gamma}
          onChange={(e) => setGamma(Number(e.target.value))}
          aria-valuetext={`gamma ${gamma.toFixed(2)} radians, ${states.map((s) => `P(${s.label}) ${(s.prob * 100).toFixed(1)} percent`).join(', ')}`}
        />
      </label>

      <dl className="fig12-readout">
        {states.map((s) => (
          <div key={s.label}>
            <dt>P({s.label})</dt>
            <dd className="is-key">{(s.prob * 100).toFixed(1)}%</dd>
          </div>
        ))}
      </dl>

      <p className="fig12-verdict is-on">
        Every probability sits at 25% no matter where gamma is set. The four
        points move around the circle, the circle itself never changes size,
        and a measurement here reads exactly the plain superposition.
      </p>

      <p className="fig12-note">
        The two cut states, 01 and 10, are marked so their phase can be
        watched separately from the two uncut states. They spin at a
        different rate, because their cut value differs, and that difference
        is the only thing the mixer has to work with next.
      </p>
    </div>
  )
}
