import { SPREAD_CURVE } from './quantumWalks.js'

/**
 * Fig. — standard deviation, quantum against classical, over step count.
 *
 * Both curves are read directly off the same distributions the earlier
 * figures drew, not off a formula stated and trusted. Classical std grows
 * with the square root of the step count. Quantum std grows linearly.
 * Linear against square root is the same order of gap Grover's algorithm
 * gets from an entirely different mechanism, amplitude amplification rather
 * than a coined shift.
 */

const W = 300
const H = 150
const PAD = 28

export default function QwSpreadScaling() {
  const stepsMax = SPREAD_CURVE[SPREAD_CURVE.length - 1].steps
  const maxStd = Math.max(...SPREAD_CURVE.map((r) => r.quantum))

  const xPix = (s) => PAD + (s / stepsMax) * (W - 2 * PAD)
  const yPix = (v) => PAD + (1 - v / maxStd) * (H - 2 * PAD)

  const qLine = SPREAD_CURVE.map((r) => `${xPix(r.steps).toFixed(1)},${yPix(r.quantum).toFixed(1)}`).join(' ')
  const cLine = SPREAD_CURVE.map((r) => `${xPix(r.steps).toFixed(1)},${yPix(r.classical).toFixed(1)}`).join(' ')

  const last = SPREAD_CURVE[SPREAD_CURVE.length - 1]
  const mid = SPREAD_CURVE[Math.floor(SPREAD_CURVE.length / 2) - 1]

  return (
    <div className="fig12-panel fig-qw-panel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Standard deviation of position, quantum and classical, against step count">
        <line className="fig12-axis is-faint" x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} />
        <line className="fig12-axis is-faint" x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} />
        <polyline className="fig-qw-classical-line" points={cLine} />
        <polyline className="fig-qw-quantum-line" points={qLine} />
        <text className="fig12-axis-label" x={W - PAD} y={yPix(last.quantum) - 6} textAnchor="end">quantum: linear</text>
        <text className="fig12-axis-label" x={W - PAD} y={yPix(last.classical) + 12} textAnchor="end">classical: sqrt</text>
      </svg>

      <dl className="fig12-readout">
        <div><dt>At step {mid.steps}</dt><dd>quantum <b className="is-key">{mid.quantum.toFixed(1)}</b>, classical {mid.classical.toFixed(1)}</dd></div>
        <div><dt>At step {last.steps}</dt><dd>quantum <b className="is-key">{last.quantum.toFixed(1)}</b>, classical {last.classical.toFixed(1)}</dd></div>
      </dl>

      <p className="fig12-note">
        Doubling the step count roughly doubles the quantum standard
        deviation and multiplies the classical one by about sqrt(2). Neither
        line is asserted: both are the same moment computed directly from the
        distributions part 1 and part 4 already drew.
      </p>
    </div>
  )
}
