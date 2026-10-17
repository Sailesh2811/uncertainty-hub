import { useState } from 'react'
import { classicalAverage, classicalWorst, optimalIterations } from './grover.js'

/**
 * Fig. — the problem, played by hand before anything quantum is mentioned.
 *
 * The reader has to feel two things before the algorithm can mean anything.
 * The first is that the only thing available is a checker: you hand it a
 * candidate and it says yes or no, and nothing about a no tells you where to
 * look next. The second is that this is not the same problem as looking a name
 * up in a sorted list, which is where most readers' intuition about "search"
 * comes from and which is solved in log N.
 *
 * So the figure is a game. Click candidates, watch the query count rise, and
 * notice there is no strategy: the order you click in cannot beat any other
 * order, because the checker leaks nothing. The readout puts the average and
 * worst case next to Grover's count for the same N, which is the entire claim
 * of the chapter reduced to two numbers.
 */
export default function SearchCost() {
  const [n, setN] = useState(4)
  const [target, setTarget] = useState(9)
  const [asked, setAsked] = useState([])

  const N = 2 ** n
  const found = asked.includes(target)

  const reset = (nextN) => {
    setAsked([])
    setTarget(Math.floor(Math.random() * 2 ** nextN))
  }

  const ask = (i) => {
    if (found || asked.includes(i)) return
    setAsked((prev) => [...prev, i])
  }

  return (
    <div className="fig12-panel fig-grv-hunt">
      <label className="fig12-slider">
        <span>Candidates N = <b>{N}</b></span>
        <input
          type="range"
          min="3"
          max="5"
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value)
            setN(next)
            reset(next)
          }}
          aria-valuetext={`N ${N} candidates`}
        />
      </label>

      <div className="fig-grv-grid" role="group" aria-label="Candidates to check">
        {Array.from({ length: N }, (_, i) => {
          const done = asked.includes(i)
          const hit = done && i === target
          return (
            <button
              key={i}
              type="button"
              className={`fig-grv-cell${hit ? ' is-hit' : done ? ' is-miss' : ''}`}
              onClick={() => ask(i)}
              disabled={found}
            >
              {done ? (hit ? 'yes' : 'no') : i}
            </button>
          )
        })}
      </div>

      <div className="fig12-chips">
        <button type="button" className="fig12-btn" onClick={() => reset(n)}>
          New hidden answer
        </button>
        <span className="fig12-label is-inline" aria-live="polite">
          Queries used <b>{asked.length}</b>
          {found ? `, and the answer was ${target}` : ''}
        </span>
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Worst case, classically</dt>
          <dd>{classicalWorst(N)} queries</dd>
        </div>
        <div>
          <dt>Average, classically</dt>
          <dd>{classicalAverage(N).toFixed(1)} queries</dd>
        </div>
        <div>
          <dt>Grover, same N</dt>
          <dd className="is-key">{optimalIterations(n)} queries</dd>
        </div>
        <div>
          <dt>Ratio</dt>
          <dd>{(classicalAverage(N) / optimalIterations(n)).toFixed(1)} times fewer</dd>
        </div>
      </dl>

      <p className="fig12-verdict">
        {found
          ? `Found in ${asked.length} ${asked.length === 1 ? 'query' : 'queries'}. That was luck, not method. Run it again and the count changes, because nothing you learned along the way told you where to go next.`
          : 'Every no you get back rules out exactly one candidate and says nothing about the rest. There is no clever order to click in.'}
      </p>

      <p className="fig12-note">
        This is unstructured search. The checker is the only thing you have, and
        it answers one candidate at a time. Sorted lists and indexes are a
        different problem, solved in about log N, and nothing in this chapter
        improves on them.
      </p>
    </div>
  )
}
