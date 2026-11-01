import { useState } from 'react'

// A question with one right option. A wrong pick says so and lets the reader
// try again (a beginner learns more from a second go than from being shown
// the answer); the right pick locks the question, reveals why, and tells the
// step it is complete. Nothing is scored or stored.

export default function Choice({ question, options, answer, why, hint, onCorrect, done = false }) {
  const [picked, setPicked] = useState(done ? answer : null)
  const [wrong, setWrong] = useState(() => new Set())
  const solved = picked === answer

  function pick(i) {
    if (solved) return
    setPicked(i)
    if (i === answer) onCorrect?.()
    else setWrong((prev) => new Set(prev).add(i))
  }

  return (
    <fieldset className="qpc-choice">
      <legend className="qpc-choice-q">{question}</legend>
      <div className="qpc-choice-options">
        {options.map((opt, i) => {
          const state = solved && i === answer ? 'is-right' : wrong.has(i) ? 'is-wrong' : ''
          return (
            <button
              key={opt}
              type="button"
              className={`qpc-option ${state}`}
              aria-pressed={picked === i}
              disabled={solved && i !== answer}
              onClick={() => pick(i)}
            >
              <span className="qpc-option-letter" aria-hidden="true">{String.fromCharCode(65 + i)}</span>
              <span>{opt}</span>
              {state === 'is-right' && <span className="sr-only"> (correct)</span>}
              {state === 'is-wrong' && <span className="sr-only"> (not this one)</span>}
            </button>
          )
        })}
      </div>
      <div aria-live="polite">
        {solved && why && <p className="qpc-feedback is-right"><b>Right.</b> {why}</p>}
        {!solved && picked !== null && (
          <p className="qpc-feedback is-wrong"><b>Not quite.</b> {hint ?? 'Have another go.'}</p>
        )}
      </div>
    </fieldset>
  )
}
