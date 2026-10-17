import { useState } from 'react'
import { useReducedMotion, useVisibleClock } from '../useChapterMotion.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — why amplitudes are not probabilities.
 *
 * This is the load-bearing figure of the whole chapter. Probabilities are
 * non-negative and can only ever pile up; amplitudes carry a sign, so two of
 * them can arrive at the same place and *cancel*. Everything a quantum
 * computer does that a classical one cannot is downstream of that one
 * sentence, and a reader who has watched two waves annihilate has a physical
 * memory to hang it on.
 *
 * Drag the phase and the sum goes from twice as loud to silent. The bottom
 * strip does the arithmetic both ways side by side — adding the amplitudes
 * then squaring, versus squaring first then adding — so the reader can see
 * that the second one has no way to produce the zero.
 */

const WIDTH = 620
const HEIGHT = 68
const LANE_GAP = 16
const SAMPLES = 124

function wavePath(amplitude, phase, t, yMid) {
  let d = ''
  for (let i = 0; i <= SAMPLES; i += 1) {
    const x = (i / SAMPLES) * WIDTH
    const theta = (i / SAMPLES) * Math.PI * 4 - t * 2 + phase
    const y = yMid - Math.sin(theta) * amplitude
    d += `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)} `
  }
  return d
}

export default function Interference() {
  const [phaseDeg, setPhaseDeg] = useState(180)
  const reduced = useReducedMotion()
  const [ref, t] = useVisibleClock({ paused: reduced })

  const phase = (phaseDeg * Math.PI) / 180
  const amp = 26

  // The two paths, and their exact sum. Summing the *drawn* function rather
  // than drawing a separately derived one matters: a sum curve that is not
  // literally the sum of the two above it would be a lie in a figure whose
  // entire job is that the sum is real.
  const combined = 2 * amp * Math.cos(phase / 2)
  const signedAmp = Math.abs(combined)

  const pct = (v) => `${Math.round(v * 100)}%`
  const quantum = (combined / (2 * amp)) ** 2
  const classical = 0.5

  return (
    <div className="fig-int" ref={ref}>
      <label className="fig-int-slider">
        <span>
          Offset between the two waves <b>{phaseDeg}°</b>
        </span>
        <input
          type="range"
          min="0"
          max="360"
          step="1"
          value={phaseDeg}
          onChange={(e) => setPhaseDeg(Number(e.target.value))}
          aria-label="Offset between the two waves in degrees"
          aria-valuetext={`${phaseDeg} degrees`}
        />
      </label>

      <svg
        className="fig-int-waves"
        viewBox={`0 0 ${WIDTH} ${HEIGHT * 3 + LANE_GAP}`}
        role="img"
        aria-label={`Two waves ${phaseDeg} degrees apart, summing to ${pct(quantum)} of maximum intensity`}
      >
        <g className="fig-int-lane">
          <line className="fig-int-zero" x1="0" y1={HEIGHT / 2} x2={WIDTH} y2={HEIGHT / 2} />
          <path className="fig-int-wave is-a" d={wavePath(amp, 0, reduced ? 0 : t, HEIGHT / 2)} />
          <text className="fig-int-lane-label" x="6" y="16">path A</text>
        </g>

        <g className="fig-int-lane" transform={`translate(0 ${HEIGHT})`}>
          <line className="fig-int-zero" x1="0" y1={HEIGHT / 2} x2={WIDTH} y2={HEIGHT / 2} />
          <path className="fig-int-wave is-b" d={wavePath(amp, phase, reduced ? 0 : t, HEIGHT / 2)} />
          <text className="fig-int-lane-label" x="6" y="16">path B</text>
        </g>

        <g className="fig-int-lane is-sum" transform={`translate(0 ${HEIGHT * 2 + LANE_GAP})`}>
          <line className="fig-int-zero" x1="0" y1={HEIGHT / 2} x2={WIDTH} y2={HEIGHT / 2} />
          <path
            className="fig-int-wave is-sum"
            d={wavePath(combined, phase / 2, reduced ? 0 : t, HEIGHT / 2)}
          />
          <text className="fig-int-lane-label" x="6" y="16">A + B</text>
          {signedAmp < 1.5 && (
            <text className="fig-int-null" x={WIDTH / 2} y={HEIGHT / 2 - 12}>
              nothing arrives
            </text>
          )}
        </g>
      </svg>

      <SettledReadout text={`Offset ${phaseDeg} degrees: amplitudes add, then square gives ${pct(quantum)}; squaring first gives ${pct(classical)}.`} />

      <div className="fig-int-ledger">
        <div className="fig-int-col">
          <p className="fig-int-col-label">Amplitudes add, then square</p>
          <p className="fig-int-sum">
            (A + B)² → <b>{pct(quantum)}</b>
          </p>
          <span className="fig-int-meter">
            <span style={{ width: pct(quantum) }} />
          </span>
          <p className="fig-int-col-note">
            Runs from four times one path down to exactly nothing.
          </p>
        </div>
        <div className="fig-int-col is-classical">
          <p className="fig-int-col-label">Square first, then add</p>
          <p className="fig-int-sum">
            A² + B² → <b>{pct(classical)}</b>
          </p>
          <span className="fig-int-meter">
            <span style={{ width: pct(classical) }} />
          </span>
          <p className="fig-int-col-note">
            Never moves. Two positive numbers cannot cancel, whatever you do to
            the phase.
          </p>
        </div>
      </div>
    </div>
  )
}
