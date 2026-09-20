import { useState } from 'react'
import RichMathText from '../RichMathText.jsx'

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
 */
export default function PredictPrompt({ predict }) {
  const [picked, setPicked] = useState(null)
  const [revealed, setRevealed] = useState(false)

  if (!predict?.question || !Array.isArray(predict.options) || predict.options.length < 2) return null

  const right = revealed && picked === predict.answer

  return (
    <div className="predict-prompt">
      <p className="predict-prompt-cap">Before you touch a control, predict:</p>
      <RichMathText as="p" className="predict-prompt-q" value={predict.question} />
      <div className="predict-prompt-options">
        {predict.options.map(option => {
          const cls = ['predict-prompt-option']
          if (revealed && option === predict.answer) cls.push('is-correct')
          else if (revealed && option === picked) cls.push('is-wrong')
          else if (option === picked) cls.push('is-selected')
          return (
            <button
              key={option}
              type="button"
              className={cls.join(' ')}
              aria-pressed={option === picked}
              disabled={revealed}
              onClick={() => setPicked(option)}
            >
              <RichMathText as="span" value={option} />
            </button>
          )
        })}
      </div>
      {picked && !revealed && (
        <div className="predict-prompt-row">
          <span>Prediction noted. Run the steps, then check.</span>
          <button type="button" className="predict-prompt-check" onClick={() => setRevealed(true)}>
            Check my prediction
          </button>
        </div>
      )}
      {revealed && (
        <div className={`predict-prompt-verdict ${right ? 'is-correct' : 'is-wrong'}`}>
          <strong>{right ? 'You had it.' : 'Not what the lab shows.'}</strong>
          {predict.explanation && <RichMathText as="span" value={` ${predict.explanation}`} />}
        </div>
      )}
    </div>
  )
}
