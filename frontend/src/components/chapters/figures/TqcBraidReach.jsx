import { useMemo } from 'react'
import {
  MAX_BRAID_SEARCH,
  approximationCurve,
  braidClosure,
  closestReach,
  randomTargets,
  T_GATE,
} from './topological.js'

/**
 * Fig. - the difference between a finite gate set and a dense one, measured
 * once by the same function on the same targets.
 *
 * Both curves answer one question: over every braid of length L, how close
 * does the best one get to a randomly chosen gate, averaged over twelve of
 * them. Ising flattens at braid length four and never moves again, because
 * by then it has reached all 24 gates it will ever reach. Fibonacci is still
 * falling when the search runs out of budget, and would keep falling.
 *
 * Twelve targets rather than one is deliberate. A dense set approaches any
 * one particular gate in fits and starts, so a single target produces long
 * flat stretches that look like the Ising curve and mean nothing at all.
 */

const W = 340
const H = 165
const PAD_L = 40
const PAD_R = 12
const PAD_T = 14
const PAD_B = 26

const xPix = (L) => PAD_L + ((L - 1) / (MAX_BRAID_SEARCH - 1)) * (W - PAD_L - PAD_R)
const yPix = (err) => PAD_T + (1 - err / 0.5) * (H - PAD_T - PAD_B)

export default function TqcBraidReach() {
  const { fib, ising, isingClosure, isingFloor } = useMemo(() => {
    const targets = randomTargets(12)
    const closure = braidClosure('ising', 10)
    return {
      fib: approximationCurve('fibonacci', MAX_BRAID_SEARCH, targets),
      ising: approximationCurve('ising', MAX_BRAID_SEARCH, targets),
      isingClosure: closure,
      isingFloor: closestReach(closure.gates, T_GATE),
    }
  }, [])

  const path = (curve) => curve.map((p) => `${xPix(p.length)},${yPix(p.error)}`).join(' ')
  const settled = isingClosure.growth.find((g) => g.distinct === isingClosure.gates.length)

  return (
    <div className="fig12-panel fig-tqc-reach">
      <svg
        className="fig-tqc-reach-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Best achievable approximation error against braid length, for Ising and Fibonacci anyons"
      >
        {[0, 0.1, 0.2, 0.3, 0.4, 0.5].map((tick) => (
          <g key={tick}>
            <line className="fig12-axis is-faint" x1={PAD_L} y1={yPix(tick)} x2={W - PAD_R} y2={yPix(tick)} />
            <text className="fig12-axis-label" x={PAD_L - 6} y={yPix(tick) + 3} textAnchor="end">{tick.toFixed(1)}</text>
          </g>
        ))}

        <polyline className="fig-tqc-reach-line is-ising" points={path(ising)} />
        <polyline className="fig-tqc-reach-line is-fib" points={path(fib)} />

        {ising.map((p) => (
          <circle key={`i${p.length}`} className="fig-tqc-reach-dot is-ising" cx={xPix(p.length)} cy={yPix(p.error)} r={2.4} />
        ))}
        {fib.map((p) => (
          <circle key={`f${p.length}`} className="fig-tqc-reach-dot is-fib" cx={xPix(p.length)} cy={yPix(p.error)} r={2.4} />
        ))}

        {fib.map((p) => (
          <text key={`x${p.length}`} className="fig12-axis-label" x={xPix(p.length)} y={H - 8} textAnchor="middle">
            {p.length}
          </text>
        ))}
        <text className="fig12-axis-label" x={W - PAD_R} y={H - 8} textAnchor="end">crossings</text>
      </svg>

      <p className="fig12-label">
        Braid length along the bottom. Average distance from the best
        available braid to a random target gate up the side.{' '}
        <b>Ising</b> is the flat line, <b>Fibonacci</b> the falling one.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Gates Ising braiding reaches</dt>
          <dd className="is-bad">{isingClosure.gates.length}, all by length {settled?.length}</dd>
        </div>
        <div>
          <dt>Ising error, length {MAX_BRAID_SEARCH}</dt>
          <dd className="is-bad">{ising.at(-1).error.toFixed(3)}</dd>
        </div>
        <div>
          <dt>Fibonacci error, length {MAX_BRAID_SEARCH}</dt>
          <dd className="is-key">{fib.at(-1).error.toFixed(3)}</dd>
        </div>
        <div>
          <dt>Closest Ising braid to T</dt>
          <dd className="is-bad">{isingFloor.toFixed(4)}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-warn">
        The Ising line stops improving at four crossings and stays there for
        good. That is not slow convergence, and no braid length fixes it:
        every braid of every length lands on one of exactly 24 gates, and a
        target outside that set of 24 stays exactly as far away as it started.
      </p>

      <p className="fig12-verdict is-on">
        The Fibonacci line is still falling where the search ends. Its braid
        group is dense in the space of one-qubit gates, so for any target and
        any accuracy there is a braid that gets there. Braiding Fibonacci
        anyons is a universal quantum computer on its own, with no other
        gate needed.
      </p>

      <p className="fig12-note">
        The Fibonacci curve falls slowly here because the search is brute
        force over every braid word, which is the worst way to find one. The
        Solovay-Kitaev algorithm finds a braid of length about log(1/error) to
        the power 3.97 for the same accuracy, and specialised compilers do
        better still. The slope is a property of the search; that the line
        falls at all is the property of the anyon.
      </p>
    </div>
  )
}
