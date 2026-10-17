import { useState } from 'react'
import {
  TARGETS, coprimes, distribution, expectedPeaks, multiplicativeOrder, preTransform,
} from './shor.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the transform turning a spacing into a position.
 *
 * Both charts come from the same statevector, run by lib/quantum/shor.js. The
 * first is what the counting register would give if it were measured before
 * the transform, and it is exactly flat: every outcome equally likely, at
 * every N, for every base. The period is in the state and no measurement of
 * this register can see it.
 *
 * The second is the same register after the inverse quantum Fourier transform,
 * and the probability has collected onto multiples of 2^n over r. That is the
 * whole speedup on one screen. Nothing was measured more times, nothing was
 * searched, and the amount of quantum work between the two charts is n squared
 * gates.
 *
 * When r divides 2^n exactly the peaks are perfect spikes. When it does not,
 * which is the ordinary case, they smear across neighbouring outcomes and the
 * continued fraction step of part 07 becomes necessary rather than tidy. Both
 * cases are reachable here on purpose.
 */
export default function PeakSpacing() {
  const [N, setN] = useState(15)
  const [a, setA] = useState(7)
  const [n, setN_] = useState(7)
  const [after, setAfter] = useState(true)

  const bases = coprimes(N)
  const base = bases.includes(a) ? a : bases[0]
  const r = multiplicativeOrder(base, N)
  const size = 2 ** n
  const probs = after ? distribution(N, base, n) : preTransform(N, base, n)
  const peak = Math.max(...probs)
  const wanted = expectedPeaks(n, r)
  const clean = size % r === 0

  return (
    <div className="fig12-panel fig-shor-peaks">
      <div className="fig12-chips" role="group" aria-label="Number to factor">
        {TARGETS.slice(0, 3).map((value) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${value === N ? ' is-active' : ''}`}
            onClick={() => { setN(value); setA(coprimes(value)[0]) }}
          >
            N = {value}
          </button>
        ))}
        {bases.slice(0, 6).map((value) => (
          <button
            key={`a${value}`}
            type="button"
            className={`fig12-chip${value === base ? ' is-active' : ''}`}
            onClick={() => setA(value)}
          >
            a = {value}
          </button>
        ))}
      </div>

      <label className="fig12-slider">
        <span>Counting qubits n = <b>{n}</b>, so the register reports a number below <b>{size}</b></span>
        <input
          type="range"
          min="5"
          max="8"
          value={n}
          onChange={(e) => setN_(Number(e.target.value))}
          aria-valuetext={`n ${n} counting qubits, outcomes below ${size}`}
        />
      </label>

      <div className="fig12-chips" role="group" aria-label="Before or after the transform">
        <button
          type="button"
          className={`fig12-chip${!after ? ' is-active' : ''}`}
          onClick={() => setAfter(false)}
        >
          Before the transform
        </button>
        <button
          type="button"
          className={`fig12-chip${after ? ' is-active' : ''}`}
          onClick={() => setAfter(true)}
        >
          After the transform
        </button>
      </div>

      <div className="fig-shor-bars" role="img" aria-label="Probability of each counting register outcome">
        {probs.map((p, k) => (
          <span
            key={k}
            className={`fig-shor-bar${after && wanted.includes(k) ? ' is-peak' : ''}`}
            style={{ height: `${(p / Math.max(peak, 1e-12)) * 100}%` }}
          />
        ))}
      </div>
      <p className="fig12-label">
        {after
          ? `Outcome 0 on the left, ${size - 1} on the right. Height is probability.`
          : 'Every outcome has probability exactly 1 over ' + size + '. This chart is flat at every setting.'}
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>True period r</dt>
          <dd className="is-key">{r}</dd>
        </div>
        <div>
          <dt>Peaks belong at</dt>
          <dd>{wanted.slice(0, 6).join(', ')}{wanted.length > 6 ? ' ...' : ''}</dd>
        </div>
        <div>
          <dt>Spacing</dt>
          <dd>{(size / r).toFixed(2)}</dd>
        </div>
        <div>
          <dt>Largest single outcome</dt>
          <dd>{(peak * 100).toFixed(1)} percent</dd>
        </div>
      </dl>
      <SettledReadout
        text={`n ${n}: spacing ${(size / r).toFixed(2)}, largest single outcome ${(peak * 100).toFixed(1)} percent.`}
      />

      <p className={`fig12-verdict${after ? (clean ? ' is-on' : ' is-warn') : ' is-warn'}`}>
        {!after && 'Flat. The period is in the register and no measurement of it can see the period, because probability does not depend on the spacing at this point.'}
        {after && clean && `r = ${r} divides ${size} exactly, so every peak is a single spike and one measurement lands on a multiple of ${size / r}.`}
        {after && !clean && `r = ${r} does not divide ${size}, so each peak leaks into its neighbours. The measurement still lands near a multiple of ${(size / r).toFixed(2)}, and near is enough, which is what part 07 is about.`}
      </p>

      <p className="fig12-note">
        Drag the qubit count. More counting qubits do not raise the peaks, they
        narrow them relative to the register, which is what makes the fraction
        recoverable. The chart is the marginal of the real register, so the
        peaks are where the simulation put them rather than where the caption
        wanted them.
      </p>
    </div>
  )
}
