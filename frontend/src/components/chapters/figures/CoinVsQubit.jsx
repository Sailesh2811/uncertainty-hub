import { useState } from 'react'

/**
 * Fig. — the experiment that tells superposition apart from ignorance.
 *
 * Part 10 asserts that "we do not know which value it has" is a different
 * claim from superposition, and until this figure that assertion was the one
 * thing in the chapter a reader had to take on trust: every measurement figure
 * before it shows a fifty-fifty histogram, and a hidden coin gives a
 * fifty-fifty histogram too. Printing the two side by side and stopping there
 * would have argued the opposite of what the part says.
 *
 * So the figure runs the discriminating experiment instead. Both lanes are
 * genuinely indistinguishable for the first two stages — that is not a
 * weakness of the demonstration, it is the reason the misconception is
 * reasonable. The third stage recombines the two routes before looking, and
 * only the qubit has anything left to recombine: |+> under a second Hadamard
 * returns to |0> every single time, while a coin that is already heads or
 * already tails is shuffled by the same operation back to fifty-fifty.
 *
 * The numbers are exact rather than sampled. A sampled version would put
 * counting noise on the one bar whose whole job is to read 100%, and "97%"
 * invites exactly the hedge the figure exists to remove.
 */

const STAGES = [
  {
    id: 'prepared',
    label: 'Prepare',
    caption: 'One coin flipped and covered. One qubit put into |+⟩.',
  },
  {
    id: 'measure',
    label: 'Look now',
    caption: 'Both are read out immediately, many times over.',
  },
  {
    id: 'recombine',
    label: 'Recombine, then look',
    caption: 'The two routes are brought back together first, then read out.',
  },
]

const LANES = [
  {
    id: 'coin',
    title: 'A covered coin',
    sub: 'Ignorance',
    state: ['heads or tails, you just don’t know which', 'one definite face, unread', 'shuffled: still one definite face'],
    p0: [0.5, 0.5, 0.5],
    note: [
      'It already has a value. Yours is the only thing missing.',
      'Half heads, half tails, as expected.',
      'Shuffling a coin that has a face gives you a coin that has a face. Nothing lines up, because there was only ever one route.',
    ],
  },
  {
    id: 'qubit',
    title: 'A qubit in |+⟩',
    sub: 'Superposition',
    state: ['(|0⟩ + |1⟩)/√2, both amplitudes present', 'collapses to 0 or 1 on each shot', 'the two amplitudes interfere back to |0⟩'],
    p0: [0.5, 0.5, 1],
    note: [
      'It has no value yet. Two amplitudes is what it has.',
      'Half zeros, half ones, the same histogram as the coin.',
      'The |1⟩ routes cancel and the |0⟩ routes reinforce. Every shot returns 0.',
    ],
  },
]

export default function CoinVsQubit() {
  const [stage, setStage] = useState(0)
  const decided = stage === 2

  return (
    <div className="fig-cvq">
      <div className="fig-cvq-steps">
        {STAGES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`fig-cvq-step${i === stage ? ' is-on' : ''}`}
            aria-pressed={i === stage}
            onClick={() => setStage(i)}
          >
            <span className="fig-cvq-step-num">{i + 1}</span>
            {s.label}
          </button>
        ))}
      </div>

      <p className="fig-cvq-caption">{STAGES[stage].caption}</p>

      <div className="fig-cvq-lanes">
        {LANES.map((lane) => {
          const p0 = lane.p0[stage]
          const p1 = 1 - p0
          return (
            <div
              key={lane.id}
              className={`fig-cvq-lane is-${lane.id}${decided ? ' is-split' : ''}`}
            >
              <div className="fig-cvq-lane-head">
                <b>{lane.title}</b>
                <span>{lane.sub}</span>
              </div>

              <p className="fig-cvq-state">{lane.state[stage]}</p>

              <div className="fig-cvq-bars">
                <div className="fig-cvq-bar">
                  <span className="fig-cvq-bar-key">0</span>
                  <div className="fig-cvq-bar-track">
                    <div
                      className="fig-cvq-bar-fill is-zero"
                      style={{ width: `${p0 * 100}%` }}
                    />
                  </div>
                  <span className="fig-cvq-bar-val">{Math.round(p0 * 100)}%</span>
                </div>
                <div className="fig-cvq-bar">
                  <span className="fig-cvq-bar-key">1</span>
                  <div className="fig-cvq-bar-track">
                    <div
                      className="fig-cvq-bar-fill is-one"
                      style={{ width: `${p1 * 100}%` }}
                    />
                  </div>
                  <span className="fig-cvq-bar-val">{Math.round(p1 * 100)}%</span>
                </div>
              </div>

              <p className="fig-cvq-note">{lane.note[stage]}</p>
            </div>
          )
        })}
      </div>

      <p className={`fig-cvq-verdict${decided ? ' is-split' : ''}`}>
        {decided
          ? 'Different. The coin was carrying a value; the qubit was carrying two amplitudes, and only amplitudes can cancel.'
          : 'Identical so far, which is exactly why the mistake is easy to make. Try stage 3.'}
      </p>

      <p className="fig-cvq-foot">
        Every measurement figure in this chapter shows a fifty-fifty histogram,
        and so would a hidden coin. Measurement alone cannot tell the two apart.
        The experiment that can is the one that <b>declines to measure first</b>{' '}
        and lets the routes meet instead.
      </p>
    </div>
  )
}
