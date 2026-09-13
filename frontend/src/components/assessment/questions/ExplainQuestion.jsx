import { useMemo } from 'react'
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
export default function ExplainQuestion({ item, answer, onAnswer, submitted }) {
  const text = answer || ''
  const matched = useMemo(() => matchedConcepts(item, text), [item, text])
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0

  return (
    <div className="qr-explain-question">
      <p className="qr-instruction">
        Write your answer in your own words below. The checklist updates as you type — it names
        the ideas worth covering, not whether you're right.
      </p>
      <textarea
        className="qr-explain-textarea"
        value={text}
        onChange={e => onAnswer(e.target.value)}
        placeholder="Write your explanation in your own words…"
        rows={7}
        disabled={submitted}
      />
      <p className="qr-word-count">{wordCount} word{wordCount === 1 ? '' : 's'}</p>

      <div className="qr-concept-checklist">
        <p className="qr-concept-checklist-label">Ideas a complete answer touches on</p>
        <ul>
          {item.concepts.map(concept => {
            const hit = matched.has(concept.id)
            return (
              <li key={concept.id} className={hit ? 'is-hit' : ''}>
                {hit ? <Check size={13} aria-hidden="true" /> : <Circle size={11} aria-hidden="true" />}
                <AssessmentText value={concept.label} />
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
