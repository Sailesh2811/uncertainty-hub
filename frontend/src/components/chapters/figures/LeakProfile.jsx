import { useState } from 'react'
import {
  successProbability, bracketProbability, qubitsFor,
  NEAREST_BOUND, BRACKET_BOUND,
} from './qpe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the guarantee, drawn rather than quoted.
 *
 * The previous figure let the reader find bad cases by dragging. This one
 * sweeps every case at once, so the worst one can be seen rather than hunted
 * for.
 *
 * The horizontal axis is where phi sits inside one cell of the grid: 0 means
 * it is exactly on a tick, 0.5 means it is exactly halfway between two. Two
 * curves are plotted. The lower one is the chance of reading the single
 * nearest value, which bottoms out just above 4 over pi squared, about 40
 * percent, at the halfway point. The upper one is the chance of reading either of the two
 * values that bracket phi, which never falls below 8 over pi squared, about 81
 * percent.
 *
 * The second curve is the one the standard guarantee is about, and the
 * difference between the two is worth a sentence in the prose: at the halfway
 * point there is no single right answer to read, because both neighbours are
 * equally good estimates of phi, and an algorithm that returns either of them
 * has done its job.
 *
 * The panel underneath is the practical consequence. Extra counting qubits
 * beyond the precision you want do not buy precision, they buy confidence, and
 * the count needed for a given confidence is a small fixed number.
 */
const CELLS = 121

export default function LeakProfile() {
  const [n, setN] = useState(4)
  const [eps, setEps] = useState(0.05)

  const size = 2 ** n
  const points = Array.from({ length: CELLS }, (_, i) => {
    const offset = i / (CELLS - 1)
    const phi = (1 + offset) / size
    return {
      offset,
      nearest: successProbability(phi, n),
      bracket: bracketProbability(phi, n),
    }
  })

  const worstNearest = Math.min(...points.map((p) => p.nearest))
  const worstBracket = Math.min(...points.map((p) => p.bracket))

  const path = (key) => points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${(6 + p.offset * 288).toFixed(1)},${(96 - p[key] * 86).toFixed(1)}`)
    .join(' ')

  const bits = 4
  const needed = qubitsFor(bits, eps)

  return (
    <div className="fig11-panel">
      <label className="fig11-slider">
        <span>Counting qubits n = <b>{n}</b></span>
        <input
          type="range"
          min="2"
          max="6"
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          aria-valuetext={`n ${n} counting qubits`}
        />
      </label>

      <svg viewBox="0 0 300 110" className="fig-qpe-plot" role="img" aria-label="Success probability across one grid cell">
        <line className="fig11-axis" x1="6" y1="96" x2="294" y2="96" />
        <line className="fig11-axis is-faint" x1="6" y1="10" x2="294" y2="10" />

        <line
          className="fig11-axis is-bound"
          x1="6"
          y1={96 - BRACKET_BOUND * 86}
          x2="294"
          y2={96 - BRACKET_BOUND * 86}
        />
        <line
          className="fig11-axis is-bound"
          x1="6"
          y1={96 - NEAREST_BOUND * 86}
          x2="294"
          y2={96 - NEAREST_BOUND * 86}
        />

        <path className="fig-qpe-line is-bracket" d={path('bracket')} />
        <path className="fig-qpe-line is-nearest" d={path('nearest')} />

        <text className="fig11-axis-label is-bound" x="8" y={96 - BRACKET_BOUND * 86 - 3}>
          8 / pi squared = {(BRACKET_BOUND * 100).toFixed(1)}%
        </text>
        <text className="fig11-axis-label is-bound" x="8" y={96 - NEAREST_BOUND * 86 - 3}>
          4 / pi squared = {(NEAREST_BOUND * 100).toFixed(1)}%
        </text>
        <text className="fig11-axis-label" x="6" y="107">on a tick</text>
        <text className="fig11-axis-label" x="242" y="107">next tick</text>
      </svg>
      <p className="fig11-label">
        Chance of a good reading as phi moves across one cell of the grid. Upper
        line: either neighbour. Lower line: the single nearest value.
      </p>

      <dl className="fig11-readout">
        <div>
          <dt>Worst case, nearest value</dt>
          <dd className="is-bad">{(worstNearest * 100).toFixed(1)}%</dd>
        </div>
        <div>
          <dt>Worst case, either neighbour</dt>
          <dd className="is-key">{(worstBracket * 100).toFixed(1)}%</dd>
        </div>
        <div>
          <dt>Where the worst case is</dt>
          <dd>Exactly halfway between two ticks</dd>
        </div>
        <div>
          <dt>Does n change the worst case</dt>
          <dd>No. Both floors hold for every n</dd>
        </div>
      </dl>

      <p className="fig11-verdict is-on">
        The upper curve never dips below 81 percent, whatever n is and wherever
        phi falls. That is the guarantee: the register lands on one of the two
        grid values either side of phi with at least that probability, so it is
        never out by more than one place in the last digit.
      </p>

      <label className="fig11-slider">
        <span>
          Failure probability allowed: <b>{(eps * 100).toFixed(0)}%</b>
        </span>
        <input
          type="range"
          min="1"
          max="30"
          value={eps * 100}
          onChange={(e) => setEps(Number(e.target.value) / 100)}
          aria-valuetext={`${(eps * 100).toFixed(0)} percent failure allowed`}
        />
      </label>
      <SettledReadout text={`${(eps * 100).toFixed(0)} percent failure allowed: use ${needed} counting qubits for ${bits} good bits.`} />

      <p className="fig11-note">
        To get <b>{bits}</b> good bits of phi with failure probability at most{' '}
        <b>{(eps * 100).toFixed(0)}%</b>, use <b>{needed}</b> counting qubits. That is{' '}
        {needed - bits} more than the precision itself asks for. The extra
        qubits are not extra digits, they narrow the peak so that more of the
        probability sits on the digits you are keeping.
      </p>

      <p className="fig11-note">
        The cheaper alternative is to run the circuit a few times and take the
        outcome that turns up most often. Both work. Which is better depends on
        whether qubits or repetitions are the scarcer thing on the machine in
        front of you, and on hardware today that is usually qubits.
      </p>
    </div>
  )
}
