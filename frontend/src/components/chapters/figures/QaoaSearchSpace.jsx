import { useState } from 'react'
import { growthTable } from './qaoa.js'

/**
 * Fig. — the search space against the answer.
 *
 * A reader arrives knowing Max-Cut is "hard" and not knowing what that costs
 * in numbers. It costs one thing: checking a candidate answer is instant, but
 * there are 2^n of them, and no shortcut is known that checks fewer than an
 * exponential number in the worst case. The slider makes that a number rather
 * than a word, the same move Ground State Cost makes for VQE's matrix.
 *
 * The second row is what makes the gap worth pointing at. The best cut itself
 * is not an exponential quantity: on a ring it is n or n - 1, a number that
 * barely moves as n climbs into the millions. The problem is not that a good
 * answer is complicated. It is that checking you have found it, by trying
 * everything else, is.
 */

const TABLE = growthTable(20)

const LANDMARKS = [
  { upTo: 20, what: 'A laptop checks every bitstring without noticing.' },
  { upTo: 30, what: 'A workstation, in minutes rather than an instant.' },
  { upTo: 40, what: 'A large cluster, for a single graph.' },
  { upTo: 50, what: 'Past every machine that has ever been built.' },
  { upTo: 999, what: 'Past every machine that could be built out of the matter available.' },
]

export default function QaoaSearchSpace() {
  const [n, setN] = useState(6)
  const row = TABLE.find((r) => r.n === n) ?? TABLE[0]
  const landmark = LANDMARKS.find((l) => n <= l.upTo)

  return (
    <div className="fig12-panel fig-qaoa-growth">
      <label className="fig12-slider">
        <span>Graph size n = <b>{n}</b> nodes</span>
        <input
          type="range"
          min={TABLE[0].n}
          max={TABLE[TABLE.length - 1].n}
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          aria-valuetext={`n ${n} nodes, ${row.space.toLocaleString('en-US')} candidate bitstrings`}
        />
      </label>

      <dl className="fig12-readout">
        <div>
          <dt>Candidate bitstrings to check exhaustively</dt>
          <dd className={n >= 40 ? 'is-bad' : 'is-key'}>2<sup>{n}</sup> = {row.space.toLocaleString('en-US')}</dd>
        </div>
        <div>
          <dt>Best cut on this ring</dt>
          <dd>{row.best} of {n} edges</dd>
        </div>
        <div>
          <dt>Adding one more node</dt>
          <dd>doubles the search, adds at most one to the answer</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${n >= 40 ? ' is-warn' : ' is-on'}`}>{landmark.what}</p>

      <p className="fig12-note">
        The row above is a fact about counting bitstrings, and it holds for
        every graph, not only a ring. What differs from graph to graph is how
        good a cut you can find without checking all of them, and that is
        exactly the question the rest of this chapter is about.
      </p>
    </div>
  )
}
