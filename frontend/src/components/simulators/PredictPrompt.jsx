import { useEffect, useId, useRef, useState } from 'react'
import RichMathText from '../RichMathText.jsx'
import './guided.css'

/**
 * Predict, then check.
 *
 * A guided experiment can carry a `predict` block: one question about what the
 * lab will show, a few options, the answer and a sentence of why. The reader
 * commits to an option before touching a control; the answer stays hidden
 * until they ask for it, after running the steps. Committing first is the
 * whole point: a prediction you did not write down is one you would have got
 * right anyway.
 *
 * Nothing is recorded. This is a thinking prompt, not a quiz; the knowledge
 * check at the foot of the lesson is where a score lives.
 *
 * One choice from a few is a radio group, so it is built from native radios
 * in a fieldset: arrow keys move between options, a screen reader hears
 * "1 of 3", and the question is the group's name. The status line below is a
 * polite live region, so "Prediction noted" and the verdict are announced
 * where they appear. After Check, the button that had focus goes away, so
 * focus moves to the verdict rather than falling back to the page.
 */
export default function PredictPrompt({ predict }) {
  const [picked, setPicked] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const name = useId()
  const verdictRef = useRef(null)

  useEffect(() => {
    if (revealed) verdictRef.current?.focus()
  }, [revealed])

  if (!predict?.question || !Array.isArray(predict.options) || predict.options.length < 2) return null

  const right = revealed && picked === predict.answer

  return (
    <fieldset className="prediction">
      <legend className="prediction-legend">
        <span className="prediction-cap">Predict before you touch a control</span>
        <RichMathText as="span" className="prediction-q" value={predict.question} />
      </legend>

      <div className="prediction-options">
        {predict.options.map((option) => {
          const isAnswer = revealed && option === predict.answer
          const isWrongPick = revealed && option === picked && !isAnswer
          const cls = ['prediction-option']
          if (isAnswer) cls.push('is-correct')
          else if (isWrongPick) cls.push('is-wrong')
          else if (option === picked) cls.push('is-selected')
          return (
            <label key={option} className={cls.join(' ')}>
              <input
                type="radio"
                name={name}
                value={option}
                checked={option === picked}
                disabled={revealed}
                onChange={() => setPicked(option)}
                // Options are plain text in the content, but an option that
                // is only notation ("|1⟩") renders as KaTeX alone, and Chrome
                // then computes no name at all. Name it from the string.
                aria-label={isAnswer ? `${option}, answer` : isWrongPick ? `${option}, your pick` : option}
              />
              <RichMathText as="span" className="prediction-option-text" value={option} />
              {/* Right and wrong are said in words as well as colour. */}
              {isAnswer && <span className="prediction-tag">Answer</span>}
              {isWrongPick && <span className="prediction-tag">Your pick</span>}
            </label>
          )
        })}
      </div>

      <div className="prediction-status" role="status">
        {picked && !revealed && <span>Prediction noted. Run the steps, then check.</span>}
        {revealed && (
          <p
            ref={verdictRef}
            tabIndex={-1}
            className={`prediction-verdict ${right ? 'is-correct' : 'is-wrong'}`}
          >
            <strong>{right ? 'You had it.' : 'Not what the lab shows.'}</strong>
            {predict.explanation && <RichMathText as="span" value={` ${predict.explanation}`} />}
          </p>
        )}
      </div>

      {picked && !revealed && (
        <button type="button" className="btn-secondary btn-sm prediction-check" onClick={() => setRevealed(true)}>
          Check my prediction
        </button>
      )}
    </fieldset>
  )
}
