import { useEffect, useState } from 'react'
import AssessmentText from '../AssessmentText.jsx'

const LETTER = (i) => String.fromCharCode(65 + i)

/**
 * Multiple choice, as a real radio group: native radio inputs inside their
 * labels, so the chosen option is announced, Arrow keys move between options
 * and Tab leaves the group, with no custom key handling to get wrong.
 *
 * An option carrying `state` (explicit amplitudes, same shape as a circuit
 * challenge target) drives the right panel's live preview while it is hovered,
 * focused or selected, so "which of these is |−⟩" can be checked against what
 * each option actually looks like, not just read.
 *
 * After submit the group is disabled. In practice, where the key is known,
 * the correct option says "Correct answer" and a wrong pick says "Your
 * answer"; a contest has no key in the browser and marks nothing.
 */
export default function McqQuestion({ item, answer, onAnswer, onPreview, submitted = false, labelledBy, name }) {
  const [hoveredId, setHoveredId] = useState(null)
  const groupName = name || `mcq-${item.id}`
  const knowsKey = item.correctOptionId !== undefined

  useEffect(() => {
    const hovered = item.options.find(o => o.id === hoveredId)
    const selected = item.options.find(o => o.id === answer)
    onPreview?.((hovered || selected)?.state || null)
    // Re-run whenever the question itself changes, so a preview from the
    // previous question cannot linger onto this one.
  }, [hoveredId, answer, item, onPreview])

  return (
    <div className="qr-mcq-options" role="radiogroup" aria-labelledby={labelledBy}>
      {item.options.map((option, i) => {
        const selected = answer === option.id
        const isKey = submitted && knowsKey && option.id === item.correctOptionId
        const isWrongPick = submitted && knowsKey && selected && !isKey
        return (
          <label
            key={option.id}
            className={`qr-mcq-option${selected ? ' is-selected' : ''}${isKey ? ' is-key' : ''}${isWrongPick ? ' is-wrong' : ''}${submitted ? ' is-locked' : ''}`}
            onMouseEnter={() => setHoveredId(option.id)}
            onMouseLeave={() => setHoveredId(null)}
          >
            <input
              type="radio"
              className="qr-mcq-input"
              name={groupName}
              value={option.id}
              checked={selected}
              disabled={submitted}
              onChange={() => onAnswer(option.id)}
              onFocus={() => setHoveredId(option.id)}
              onBlur={() => setHoveredId(null)}
            />
            <span className="qr-mcq-badge" aria-hidden="true">{LETTER(i)}</span>
            <AssessmentText as="span" className="qr-mcq-label" value={option.label} />
            {isKey && <span className="qr-mcq-mark is-key">Correct answer</span>}
            {isWrongPick && <span className="qr-mcq-mark is-wrong">Your answer</span>}
          </label>
        )
      })}
    </div>
  )
}
