import { useState } from 'react'

/**
 * Fig. — the same register, read before and after the amplitudes are steered.
 *
 * This is the figure that answers "so what is superposition actually for". An
 * eight state register holds one marked answer. Measuring the even
 * superposition finds it one time in eight, which is exactly what guessing
 * costs, and no amount of insisting that all eight were "explored at once"
 * changes the counter.
 *
 * The second mode runs one round of the standard trick: flip the sign of the
 * marked amplitude, then reflect every amplitude about the average. Signs are
 * shown throughout, because the flip is invisible in the probabilities and the
 * reader has to see that the step which does the work is the one that changes
 * nothing measurable.
 *
 * The numbers are the real ones for a single Grover step on three qubits, so a
 * reader who meets that algorithm later will recognise this figure rather than
 * meeting the idea twice.
 */

const N = 8
const MARKED = 5
const SHOTS = 120

/** Sign flip on the marked entry, then reflection about the mean. */
function afterOneStep() {
  const flat = Array.from({ length: N }, () => 1 / Math.sqrt(N))
  const flipped = flat.map((a, i) => (i === MARKED ? -a : a))
  const mean = flipped.reduce((s, a) => s + a, 0) / N
  return flipped.map((a) => 2 * mean - a)
}

const FLAT = Array.from({ length: N }, () => 1 / Math.sqrt(N))
const STEERED = afterOneStep()

function shoot(amps, seed) {
  let x = seed || 1
  let hits = 0
  const probs = amps.map((a) => a * a)
  for (let s = 0; s < SHOTS; s += 1) {
    x = (x * 1664525 + 1013904223) % 4294967296
    let r = x / 4294967296
    let pick = N - 1
    for (let i = 0; i < N; i += 1) {
      r -= probs[i]
      if (r <= 0) { pick = i; break }
    }
    if (pick === MARKED) hits += 1
  }
  return hits
}

const bits = (i) => i.toString(2).padStart(3, '0')

export default function CancelFirst() {
  const [steered, setSteered] = useState(false)
  const [seed, setSeed] = useState(5)

  const amps = steered ? STEERED : FLAT
  const hits = shoot(amps, seed + (steered ? 101 : 0))
  const pMarked = amps[MARKED] ** 2

  return (
    <div className="fig3-panel fig-cancel">
      <div className="fig3-chips" role="group" aria-label="What to do before measuring">
        <button
          type="button"
          className={`fig3-chip${!steered ? ' is-active' : ''}`}
          onClick={() => setSteered(false)}
        >
          Measure the even superposition
        </button>
        <button
          type="button"
          className={`fig3-chip${steered ? ' is-active' : ''}`}
          onClick={() => setSteered(true)}
        >
          Steer the amplitudes first
        </button>
        <button type="button" className="fig3-btn" onClick={() => setSeed((v) => v + 1)}>
          Run {SHOTS} more
        </button>
      </div>

      <div className="fig-cancel-cols">
        {amps.map((a, i) => (
          <div key={i} className={`fig-cancel-col${i === MARKED ? ' is-marked' : ''}`}>
            <span className="fig-cancel-bar-box">
              <span
                className={`fig-cancel-bar${a < 0 ? ' is-neg' : ''}`}
                style={{ height: `${Math.abs(a) * 100}%` }}
              />
            </span>
            <span className="fig-cancel-amp">{a.toFixed(2)}</span>
            <span className="fig-cancel-label">{bits(i)}</span>
          </div>
        ))}
      </div>

      <dl className="fig3-readout">
        <div>
          <dt>Amplitude on the marked answer</dt>
          <dd>{amps[MARKED].toFixed(3)}</dd>
        </div>
        <div>
          <dt>Chance of finding it</dt>
          <dd className="is-key">{(pMarked * 100).toFixed(1)}%</dd>
        </div>
        <div>
          <dt>Found in {SHOTS} shots</dt>
          <dd>{hits}</dd>
        </div>
      </dl>

      <p className={`fig3-verdict${steered ? ' is-on' : ''}`}>
        {steered
          ? 'One round of steering: flip the sign on the marked answer, then reflect every amplitude about the average. The seven wrong answers shrank towards zero and the right one grew. Nothing was measured in between.'
          : 'Every bar the same height, so the marked answer turns up one time in eight. That is the cost of guessing, and the register held all eight amplitudes the whole time.'}
      </p>
    </div>
  )
}
