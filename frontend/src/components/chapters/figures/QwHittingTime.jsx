import { HITTING_TIME_CURVE } from './quantumWalks.js'

/**
 * Fig. — how the hitting time actually scales with graph size.
 *
 * Both curves come straight from part 7's construction: `classicalSteps` is
 * n - 1, exact, for a simple random walk that jumps to a uniformly random
 * other vertex each step. `quantumTime` is measured from the same continuous
 * walk part 7 draws, at every n in the list, not fit to a formula
 * afterward. Plotted against n rather than against each other, the two
 * curves visibly bend apart: the quantum one grows far more slowly.
 */

const W = 300
const H = 150
const PAD = 28

export default function QwHittingTime() {
  const nMax = HITTING_TIME_CURVE[HITTING_TIME_CURVE.length - 1].n
  const maxVal = Math.max(...HITTING_TIME_CURVE.map((r) => r.classicalSteps))

  const xPix = (n) => PAD + (n / nMax) * (W - 2 * PAD)
  const yPix = (v) => PAD + (1 - v / maxVal) * (H - 2 * PAD)

  const qLine = HITTING_TIME_CURVE.map((r) => `${xPix(r.n).toFixed(1)},${yPix(r.quantumTime).toFixed(1)}`).join(' ')
  const cLine = HITTING_TIME_CURVE.map((r) => `${xPix(r.n).toFixed(1)},${yPix(r.classicalSteps).toFixed(1)}`).join(' ')

  const first = HITTING_TIME_CURVE[0]
  const last = HITTING_TIME_CURVE[HITTING_TIME_CURVE.length - 1]
  const classicalGrowth = last.classicalSteps / first.classicalSteps
  const quantumGrowth = last.quantumTime / first.quantumTime

  return (
    <div className="fig12-panel fig-qw-panel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Hitting time, quantum and classical, against graph size">
        <line className="fig12-axis is-faint" x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} />
        <line className="fig12-axis is-faint" x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} />
        <polyline className="fig-qw-classical-line" points={cLine} />
        <polyline className="fig-qw-quantum-line" points={qLine} />
        {HITTING_TIME_CURVE.map((r) => (
          <circle key={r.n} className="fig-qw-peak-dot" cx={xPix(r.n)} cy={yPix(r.quantumTime)} r="2.6" />
        ))}
        <text className="fig12-axis-label" x={W - PAD} y={yPix(last.classicalSteps) - 6} textAnchor="end">classical: n - 1</text>
        <text className="fig12-axis-label" x={W - PAD} y={yPix(last.quantumTime) + 12} textAnchor="end">quantum: measured</text>
      </svg>

      <dl className="fig12-readout">
        <div><dt>n = {HITTING_TIME_CURVE[0].n}</dt><dd>quantum {HITTING_TIME_CURVE[0].quantumTime.toFixed(2)}, classical {HITTING_TIME_CURVE[0].classicalSteps}</dd></div>
        <div><dt>n = {last.n}</dt><dd>quantum <b className="is-key">{last.quantumTime.toFixed(2)}</b>, classical {last.classicalSteps}</dd></div>
      </dl>

      <p className="fig12-note">
        At the smallest graph the two are close: a quadratic speedup needs
        room to show up. From n = {first.n} to n = {last.n}, the classical
        count grows by a factor of {classicalGrowth.toFixed(1)}, and the
        quantum time by only {quantumGrowth.toFixed(1)}, close to that
        factor's own square root, the signature of a quadratic gap rather
        than a linear one.
      </p>
    </div>
  )
}
