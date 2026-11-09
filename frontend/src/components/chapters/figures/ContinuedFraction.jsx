import { useState } from 'react'
import {
  TARGETS, coprimes, distribution, expectedPeaks, modpow, multiplicativeOrder, periodFromOutcome,
} from './shor.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the classical step that turns an integer into a period.
 *
 * The register reports some k. What the algorithm wants is r, and the only
 * relationship between them is that k over 2^n is close to s over r for some
 * unknown s. Continued fractions find the fraction with the smallest
 * denominator near a given number, and that denominator is the candidate.
 *
 * Every row of the table is a convergent, and the test applied to each one is
 * the same test the algorithm applies: raise a to that denominator and see
 * whether it comes back as 1. Nothing here is a heuristic and nothing is
 * approximate, which is worth saying out loud because the quantum measurement
 * that produced k was neither exact nor certain.
 *
 * The outcomes are selectable, and the failures are reachable on purpose. k =
 * 0 is a legal measurement outcome with real probability and it carries no
 * information at all. An outcome whose s shares a factor with r returns r
 * divided by that factor, which passes no check and is discarded. Both are
 * ordinary and both cost one more shot.
 */
export default function ContinuedFraction() {
  const [N, setN] = useState(21)
  const [a, setA] = useState(2)
  const [k, setK] = useState(85)
  const n = 9

  const bases = coprimes(N)
  const base = bases.includes(a) ? a : bases[0]
  const size = 2 ** n
  const order = multiplicativeOrder(base, N)
  const probs = distribution(N, base, n)
  const peaks = expectedPeaks(n, order)
  const outcome = Math.min(k, size - 1)

  const { r, convergents: rows, from } = periodFromOutcome(outcome, n, base, N)
  const correct = r === order

  return (
    <div className="fig12-panel fig-shor-fractions">
      <div className="fig12-chips" role="group" aria-label="Number and base">
        {TARGETS.slice(0, 3).map((value) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${value === N ? ' is-active' : ''}`}
            onClick={() => {
              setN(value)
              setA(coprimes(value)[0])
              setK(expectedPeaks(n, multiplicativeOrder(coprimes(value)[0], value))[1] ?? 0)
            }}
          >
            N = {value}
          </button>
        ))}
        {bases.slice(0, 5).map((value) => (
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

      <p className="fig12-label">Outcomes the register actually produces, most likely first</p>
      <div className="fig12-chips" role="group" aria-label="Measurement outcome">
        {peaks.slice(0, 8).map((value) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${value === outcome ? ' is-active' : ''}`}
            onClick={() => setK(value)}
          >
            k = {value}<em>{(probs[value] * 100).toFixed(0)}%</em>
          </button>
        ))}
      </div>

      <label className="fig12-slider">
        <span>Or any outcome: k = <b>{outcome}</b>, so k over 2<sup>n</sup> is <b>{(outcome / size).toFixed(5)}</b></span>
        <input
          type="range"
          min="0"
          max={size - 1}
          value={outcome}
          onChange={(e) => setK(Number(e.target.value))}
          aria-valuetext={`k ${outcome}, k over 2 to the n ${(outcome / size).toFixed(5)}`}
        />
      </label>

      <table className="fig12-table fig-shor-frac-table">
        <thead>
          <tr>
            <th scope="col">Convergent</th>
            <th scope="col">Value</th>
            <th scope="col">Denominator q</th>
            <th scope="col">a<sup>q</sup> mod N</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const usable = row.q >= 1 && row.q < N
            const test = usable ? modpow(base, row.q, N) : null
            const chosen = from && row.q === from.q && row.p === from.p
            return (
              <tr key={i} className={chosen ? 'is-current' : ''}>
                <th scope="row">{row.p} / {row.q}</th>
                <td>{row.q ? (row.p / row.q).toFixed(5) : 'undefined'}</td>
                <td className={usable ? '' : 'is-neg'}>{usable ? row.q : `${row.q}, too big`}</td>
                <td className={test === 1 ? 'is-key' : ''}>{usable ? test : 'not tested'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <dl className="fig12-readout">
        <div>
          <dt>Measured k</dt>
          <dd>{outcome}</dd>
        </div>
        <div>
          <dt>Period returned</dt>
          <dd className={correct ? 'is-key' : 'is-bad'}>{r ?? 'none'}</dd>
        </div>
        <div>
          <dt>True order</dt>
          <dd>{order}</dd>
        </div>
        <div>
          <dt>Probability of this outcome</dt>
          <dd>{(probs[outcome] * 100).toFixed(2)} percent</dd>
        </div>
      </dl>
      <SettledReadout text={`Measured k ${outcome}. Period returned ${r ?? 'none'}, true order ${order}. ${correct ? 'Correct' : 'Not the order'}`} />

      <p className={`fig12-verdict${correct ? ' is-on' : ' is-warn'}`}>
        {correct && `The expansion of ${outcome} over ${size} reaches ${from.p} over ${from.q}, and a to the power ${from.q} = 1, so r = ${r}. The check is exact even though the measurement was not.`}
        {!correct && r !== null && `The expansion returns ${r}, which passes the test but is not the full order ${order}. It is a divisor of it, which happens when the unknown numerator shares a factor with r. The run still fails and the next shot costs a few seconds.`}
        {!correct && r === null && `No convergent denominator below ${N} satisfies a to the power q = 1, so this outcome carries no period. k = 0 is the clearest case: it is a legal outcome, it is as likely as any peak, and it says nothing.`}
      </p>

      <p className="fig12-note">
        This is why the counting register is made twice as long as the number.
        Once 2<sup>n</sup> is above N squared, no two fractions with denominators below N
        can both sit within half a register step of the measured value, so the
        answer the expansion returns is the only one it could have returned.
      </p>
    </div>
  )
}
