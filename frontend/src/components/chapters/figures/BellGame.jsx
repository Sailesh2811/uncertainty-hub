import { useState } from 'react'
import { BELL, axis, jointProbs, rng, draw } from './twoQubitMath.js'

/**
 * Fig. — the game that no list written in advance can win often enough.
 *
 * This is the chapter's strongest claim and the only one that cannot be argued
 * away: entangled correlations are not explained by the two qubits having
 * agreed on their answers beforehand. Stated as Bell's theorem it needs
 * inequalities. Stated as a game it needs a scoreboard, and a beginner can
 * follow a scoreboard.
 *
 * The rules are the whole content. Alice and Bob are separated and cannot
 * communicate. Each is handed a random bit. Each must answer with a bit. They
 * win the round when their two answers differ exactly in the case where both
 * questions were 1.
 *
 * The ceiling for any pre agreed strategy is 75%, and that is not a limit of
 * cleverness: with no communication, each player's answer can depend only on
 * their own question, so there are just sixteen strategies in total and the
 * best of them wins three cases out of four. Sharing a Bell pair and measuring
 * at the right angles wins about 85% of rounds. The gap is the experiment that
 * has been run in labs since the 1970s.
 */

const D = Math.PI / 180

/* Alice's angle depends only on her own question, Bob's only on his. That
   independence is what makes this a fair test rather than a trick. */
const ALICE = [axis(0), axis(90 * D)]
const BOB = [axis(45 * D), axis(-45 * D)]

const STRATEGIES = [
  {
    id: 'classical',
    label: 'Answer 0, always',
    note: 'The best a pre agreed rule can do. It wins every round except the one where both questions are 1.',
    ceiling: 0.75,
  },
  {
    id: 'quantum',
    label: 'Share a Bell pair',
    note: 'Each player measures their half at an angle chosen by their own question. No message passes between them.',
    ceiling: 0.8536,
  },
]

const PER_CASE = 100
const ROUNDS = PER_CASE * 4

/**
 * Each of the four question pairs is played the same number of times, rather
 * than the pair being drawn at random each round.
 *
 * That matters more than it looks. Dealing the questions randomly makes the
 * classical score land near 75% but not on it, and a run that came out at
 * 75.5% would show a figure claiming the classical bound had been beaten, by
 * sampling noise, in the one place where the exact number is the entire point.
 * Fixing the counts makes the classical strategy read exactly 75.0% every
 * time, which is what the theory says, and leaves the quantum lane as the only
 * thing on screen that moves.
 */
function play(strategy, seed) {
  const next = rng(seed)
  const tally = [0, 0, 0, 0]
  const wins = [0, 0, 0, 0]

  for (let x = 0; x < 2; x += 1) {
    for (let y = 0; y < 2; y += 1) {
      const cell = (x << 1) | y
      for (let r = 0; r < PER_CASE; r += 1) {
        tally[cell] += 1
        let a
        let b
        if (strategy === 'classical') {
          a = 0
          b = 0
        } else {
          const idx = draw(jointProbs(BELL['Φ+'], ALICE[x], BOB[y]), next)
          a = (idx >> 1) & 1
          b = idx & 1
        }
        if ((a ^ b) === (x & y)) wins[cell] += 1
      }
    }
  }

  return { tally, wins, total: wins.reduce((s, w) => s + w, 0) / ROUNDS }
}

const CASES = ['x=0, y=0', 'x=0, y=1', 'x=1, y=0', 'x=1, y=1']

export default function BellGame() {
  const [strategy, setStrategy] = useState('classical')
  const [seed, setSeed] = useState(37)

  const s = STRATEGIES.find((v) => v.id === strategy)
  const result = play(strategy, seed)
  // A margin, so a lucky quantum run near the bound cannot flip the wording
  // and an unlucky one cannot hide a genuine violation.
  const beat = result.total > 0.78

  return (
    <div className="fig5-panel fig-game">
      <div className="fig-game-rules">
        <p className="fig5-label">The rules</p>
        <ol className="fig-game-list">
          <li>Alice and Bob are separated and cannot communicate.</li>
          <li>Each is handed a random bit: x for Alice, y for Bob.</li>
          <li>Each answers with one bit: a from Alice, b from Bob.</li>
          <li>They win the round when a and b differ exactly when x and y are both 1.</li>
        </ol>
      </div>

      <div className="fig5-chips" role="group" aria-label="Strategy">
        {STRATEGIES.map((v) => (
          <button
            key={v.id}
            type="button"
            className={`fig5-chip${v.id === strategy ? ' is-active' : ''}`}
            onClick={() => setStrategy(v.id)}
          >
            {v.label}
          </button>
        ))}
        <button type="button" className="fig5-btn" onClick={() => setSeed((v) => v + 1)}>
          Play {ROUNDS} more
        </button>
      </div>

      <div className="fig-game-scale">
        <span className="fig-game-bound is-classical" style={{ left: '75%' }}>
          <em>75%, the best a pre agreed rule can do</em>
        </span>
        <span className="fig-game-bound is-quantum" style={{ left: '85.36%' }}>
          <em>85.4%</em>
        </span>
        <span className="fig-game-track">
          <span className="fig-game-fill" style={{ width: `${result.total * 100}%` }} />
        </span>
        <span className="fig-game-score">{(result.total * 100).toFixed(1)}%</span>
      </div>

      <table className="fig5-table fig-game-table">
        <thead>
          <tr>
            <th scope="col">Questions</th>
            <th scope="col">They must</th>
            <th scope="col">Rounds</th>
            <th scope="col">Won</th>
          </tr>
        </thead>
        <tbody>
          {CASES.map((label, i) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{i === 3 ? 'differ' : 'agree'}</td>
              <td>{result.tally[i]}</td>
              <td className="is-key">
                {result.tally[i] ? `${((result.wins[i] / result.tally[i]) * 100).toFixed(0)}%` : 'none yet'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig5-note">{s.note}</p>

      <p className={`fig5-verdict${beat ? ' is-on' : ''}`}>
        {beat
          ? 'Above 75%. No set of answers written down in advance can do this, however clever, because with no communication each answer depends only on that player\'s own question. The pair is not carrying a prepared list.'
          : 'Three cases out of four, which is the ceiling for every strategy that fixes the answers in advance. Now switch to the Bell pair.'}
      </p>
    </div>
  )
}
