import { useEffect, useState } from 'react'
import { CheckCircle, Circle } from 'lucide-react'
import AssessmentText from '../AssessmentText.jsx'

const LETTER = (i) => String.fromCharCode(65 + i)

/**
 * Multiple choice. An option carrying `state` (explicit amplitudes, same
 * shape as a circuit challenge target) drives the right panel's live preview
 * while it is hovered or selected — so "which of these is |−⟩" can be
 * checked against what each option actually looks like, not just read.
 */
export default function McqQuestion({ item, answer, onAnswer, onPreview }) {
  const [hoveredId, setHoveredId] = useState(null)

  useEffect(() => {
    const hovered = item.options.find(o => o.id === hoveredId)
    const selected = item.options.find(o => o.id === answer)
    onPreview((hovered || selected)?.state || null)
    // Re-run whenever the question itself changes, so a preview from the
    // previous question cannot linger onto this one.
  }, [hoveredId, answer, item, onPreview])

  return (
    <div className="qr-mcq-options">
      {item.options.map((option, i) => {
        const selected = answer === option.id
        return (
          <button
            key={option.id}
            type="button"
            className={`qr-mcq-option${selected ? ' is-selected' : ''}`}
            onClick={() => onAnswer(option.id)}
            onMouseEnter={() => setHoveredId(option.id)}
            onMouseLeave={() => setHoveredId(null)}
            onFocus={() => setHoveredId(option.id)}
            onBlur={() => setHoveredId(null)}
          >
            <span className="qr-mcq-badge">{LETTER(i)}</span>
            <AssessmentText as="span" className="qr-mcq-label" value={option.label} />
            {selected
              ? <CheckCircle size={14} color="var(--accent)" />
              : <Circle size={14} color="var(--text-muted)" />}
          </button>
        )
      })}
    </div>
  )
}
