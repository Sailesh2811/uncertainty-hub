import { useId, useMemo } from 'react'
import { Check, Circle } from 'lucide-react'
import { matchedConcepts } from '../../../lib/assessment/explainGrading.js'
import AssessmentText from '../AssessmentText.jsx'

/**
 * Free-text explanation. The checklist below the textarea updates live as the
 * student types — it names the ideas a good answer touches on, but never says
 * which is "the" answer, so it works as a self-check while writing rather
 * than a spoiler. The model answer only appears after submit, same as
 * item.explanation does for every other question type.
 */
export default function ExplainQuestion({ item, answer, onAnswer, submitted, labelledBy }) {
  const text = answer || ''
  const matched = useMemo(() => matchedConcepts(item, text), [item, text])
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0
  const id = useId()

  return (
    <div className="qr-explain-question">
      <p className="qr-instruction" id={`${id}-help`}>
        Write your answer in your own words. The checklist updates as you type. It names
        the ideas worth covering, not whether you are right.
      </p>
      <label className="qr-field-label" htmlFor={id}>Your answer</label>
      <textarea
        id={id}
        className="qr-explain-textarea"
        value={text}
        onChange={e => onAnswer(e.target.value)}
        rows={7}
        disabled={submitted}
        aria-describedby={[labelledBy, `${id}-help`].filter(Boolean).join(' ')}
      />
      <p className="qr-word-count">{wordCount} word{wordCount === 1 ? '' : 's'}</p>

      <div className="qr-concept-checklist">
        <p className="qr-concept-checklist-label" id={`${id}-ideas`}>Ideas a complete answer touches on</p>
        <ul aria-labelledby={`${id}-ideas`}>
          {item.concepts.map(concept => {
            const hit = matched.has(concept.id)
            return (
              <li key={concept.id} className={hit ? 'is-hit' : ''}>
                {hit ? <Check size={13} aria-hidden="true" /> : <Circle size={11} aria-hidden="true" />}
                <AssessmentText value={concept.label} />
                <span className="sr-only">{hit ? ' (covered)' : ' (not yet covered)'}</span>
              </li>
            )
          })}
        </ul>
      </div>

      {submitted && item.modelAnswer && (
        <div className="qr-model-answer">
          <p className="qr-model-answer-label">A model answer</p>
          <AssessmentText as="p" value={item.modelAnswer} />
        </div>
      )}
    </div>
  )
}
