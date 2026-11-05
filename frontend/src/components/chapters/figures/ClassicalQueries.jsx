import { useState } from 'react'
import { classicalWorst, classicalBest } from './deutsch.js'

/**
 * Fig. — what a classical computer has to pay, and why it is a bound.
 *
 * The temptation here is to draw a curve that climbs and let the shape make
 * the argument. The shape is not the argument. The argument is one sentence:
 * you can see exactly half the inputs agree and still not know the answer,
 * because both a constant function and a balanced one can produce that. So
 * nothing is settled until one more than half have been checked.
 *
 * The figure therefore runs the queries rather than plotting them. The reader
 * checks inputs one at a time against a hidden function, watches the answers
 * come back identical, and sees the verdict stay undecided right up to the
 * moment it cannot. That is the only way the "+1" stops looking like an
 * off-by-one and starts looking like the whole cost.
 *
 * The best case is on screen the whole time because it is the honest half of
 * the story: most balanced functions give themselves away in two queries. It
 * is the worst case that is exponential, and the worst case is what a
 * deterministic algorithm has to survive.
 */
export default function ClassicalQueries() {
  const [n, setN] = useState(3)
  const [seen, setSeen] = useState(0)

  const size = 2 ** n
  const half = size / 2
  const worst = classicalWorst(n)

  // The unlucky run: the first half of the inputs all come back 0, which is
  // consistent with constant and with balanced right up to the last one.
  const decided = seen > half
  const answers = Array.from({ length: seen }, (_, i) => (i < half ? 0 : 1))

  return (
    <div className="fig9-panel fig-dj-classical">
      <label className="fig9-slider">
        <span>Input bits n = <b>{n}</b>, so <b>{size}</b> possible inputs</span>
        <input
          type="range"
          min="1"
          max="8"
          value={n}
          onChange={(e) => { setN(Number(e.target.value)); setSeen(0) }}
          aria-valuetext={`n ${n} input bits, ${size} inputs, classical worst case ${worst.toLocaleString()} queries`}
        />
      </label>

      <div className="fig9-chips">
        <button
          type="button"
          className="fig9-btn is-primary"
          onClick={() => setSeen((s) => Math.min(s + 1, worst))}
          disabled={seen >= worst}
        >
          Query one more input
        </button>
        <button
          type="button"
          className="fig9-btn"
          onClick={() => setSeen(Math.min(half, worst))}
          disabled={seen >= half}
        >
          Skip to halfway
        </button>
        <button type="button" className="fig9-btn" onClick={() => setSeen(0)} disabled={seen === 0}>
          Reset
        </button>
        <span className="fig9-counter">{seen} of {size} checked</span>
      </div>

      <ul className="fig-dj-answers">
        {answers.slice(-16).map((a, i) => (
          <li key={i} className={`fig-dj-answer${a ? ' is-one' : ''}`}>{a}</li>
        ))}
        {seen === 0 && <li className="fig-dj-answer is-empty">no answers yet</li>}
      </ul>
      {seen > 16 && <p className="fig9-label">Showing the last 16 answers.</p>}

      <p className={`fig9-verdict${decided ? ' is-on' : ''}`}>
        {seen === 0 && 'Nothing has been queried, so nothing is known.'}
        {seen > 0 && seen < half && `Every answer so far is 0. The function could still be constant, and it could still be balanced with all its ones hiding in the ${size - seen} inputs not yet checked.`}
        {seen === half && `Half the inputs are checked and all ${half} gave 0. This is the worst case, and it is still undecided: a constant 0 function looks exactly like this, and so does a balanced function whose ones are all in the other half.`}
        {decided && `The next answer was 1, so the function is balanced. It took ${seen} queries, which is one more than half.`}
      </p>

      <dl className="fig9-readout">
        <div>
          <dt>Classical, best case</dt>
          <dd>{classicalBest()} queries</dd>
        </div>
        <div>
          <dt>Classical, worst case</dt>
          <dd className="is-key">{worst.toLocaleString()} queries</dd>
        </div>
        <div>
          <dt>Quantum</dt>
          <dd className="is-key">1 query</dd>
        </div>
      </dl>

      <p className="fig9-note">
        The worst case is <b>2<sup>n−1</sup> + 1</b>, and it is a lower bound as well as
        an upper one. No cleverer choice of which inputs to check helps, because
        the difficulty is not which inputs you pick: it is that half the table
        genuinely does not determine the answer.
      </p>
    </div>
  )
}
