import { useState } from 'react'

/**
 * Fig. — the chapter on one page, plus what each step is for.
 *
 * The summary table at the end of every chapter in this course is a reference
 * rather than a recap, so it is written to be read after the chapter and not
 * instead of it: each row names a step of the algorithm, says what it does to
 * the register, and says what breaks without it.
 *
 * That last column is the one worth having. A reader can follow the whole
 * derivation and still not know why the target starts in |−⟩, because a
 * derivation shows what happens and not what would happen otherwise. Deleting
 * one step at a time is the fastest way to make each step feel necessary, and
 * the lab at the foot of the lesson lets the reader actually try it.
 */

const STEPS = [
  {
    step: 'X then H on the target',
    does: 'Puts the target wire in |−⟩',
    without: 'The oracle writes its answer into the target as an ordinary bit, and the input register never picks up a sign. Measuring then gives one random x and one value of f, which is exactly what a classical query costs.',
  },
  {
    step: 'H on every input',
    does: 'Makes an equal sum over all 2^n inputs',
    without: 'The register holds one input, so the single oracle call evaluates f at one place. Everything after this step still runs, and the answer is a coin flip.',
  },
  {
    step: 'One oracle call',
    does: 'Writes (-1) to the power f(x) onto each term',
    without: 'Nothing about f enters the circuit at all, so the closing Hadamards simply undo the opening ones and the register reads all zeros. The algorithm reports constant for every function, including balanced ones.',
  },
  {
    step: 'H on every input again',
    does: 'Turns the sign pattern into different heights',
    without: 'The signs are still there and still correct, and they are unmeasurable: every outcome has the same probability whatever f was. This is the step that converts the information into something readable.',
  },
  {
    step: 'Measure the inputs',
    does: 'All zeros means constant, anything else means balanced',
    without: 'Nothing. There is no shot count to raise here, because the outcome is certain either way.',
  },
]

const FACTS = [
  { k: 'Queries, quantum', v: '1, at every n' },
  { k: 'Queries, classical exact', v: '2^(n-1) + 1 in the worst case, which is also the lower bound' },
  { k: 'Queries, classical randomized', v: 'About 30 for an error under one in a billion, at every n' },
  { k: 'Register at the end', v: 'All zeros for constant. For f(x) = a.x it reads a itself' },
  { k: 'Needs', v: 'The promise. Without it the verdict is a number between 0 and 1 dressed as a word' },
  { k: 'Descendants', v: 'Bernstein-Vazirani, then Simon, then Shor' },
]

export default function DeutschTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig9-panel fig-dj-table">
      <table className="fig9-table fig-dj-steps">
        <thead>
          <tr><th>Step</th><th>What it does</th></tr>
        </thead>
        <tbody>
          {STEPS.map((row, i) => (
            <tr
              key={row.step}
              className={i === open ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === open} onClick={() => setOpen(i === open ? null : i)}>{row.step}</button>
              </th>
              <td>{row.does}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig9-label">Select a row to see what goes wrong without it.</p>

      {open !== null && (
        <p className="fig9-verdict is-on">
          Without <b>{STEPS[open].step.toLowerCase()}</b>: {STEPS[open].without}
        </p>
      )}

      <dl className="fig9-readout fig-dj-facts">
        {FACTS.map((f) => (
          <div key={f.k}>
            <dt>{f.k}</dt>
            <dd>{f.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
