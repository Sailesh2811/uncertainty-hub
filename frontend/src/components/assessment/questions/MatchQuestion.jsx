import { useState } from 'react'
import { GripVertical, X } from 'lucide-react'
import AssessmentText from '../AssessmentText.jsx'

/**
 * Puzzle: drag each card on the left onto the target on the right it
 * matches. `item.left` are the draggable cards, `item.right` are the drop
 * slots, `item.correctMap` is { leftId: rightId } for every correct pair
 * (checked in grading.js). `answer` is the student's current { leftId:
 * rightId } placement. Native HTML5 drag-and-drop is the primary path;
 * tap-to-select-then-tap-to-place on the cards and slots does the same
 * thing for touch and keyboard, since neither can perform a pointer drag.
 */
export default function MatchQuestion({ item, answer, onAnswer, submitted }) {
  const [selected, setSelected] = useState(null)
  const [dragOverId, setDragOverId] = useState(null)
  const placement = answer && typeof answer === 'object' ? answer : {}

  const rightOf = (leftId) => placement[leftId]
  const leftAt = (rightId) => item.left.find(l => placement[l.id] === rightId) || null

  function place(leftId, rightId) {
    if (submitted) return
    const next = { ...placement }
    for (const id of Object.keys(next)) {
      if (next[id] === rightId) delete next[id]
    }
    next[leftId] = rightId
    onAnswer(next)
    setSelected(null)
  }

  function clear(leftId) {
    if (submitted) return
    const next = { ...placement }
    delete next[leftId]
    onAnswer(next)
  }

  function handleCardClick(leftId) {
    if (submitted) return
    setSelected(current => (current === leftId ? null : leftId))
  }

  function handleSlotClick(rightId) {
    if (submitted || !selected) return
    place(selected, rightId)
  }

  function handleDrop(e, rightId) {
    e.preventDefault()
    setDragOverId(null)
    const leftId = e.dataTransfer.getData('text/plain')
    if (leftId) place(leftId, rightId)
  }

  return (
    <div className="qr-match-question">
      <p className="qr-instruction">
        Drag each card on the left onto the outcome it matches on the right — or tap a card, then tap its match.
      </p>
      <div className="qr-match-board">
        <ul className="qr-match-column" role="list">
          {item.left.map(l => {
            const placedTo = rightOf(l.id)
            const correct = submitted && placedTo && item.correctMap[l.id] === placedTo
            const wrong = submitted && placedTo && item.correctMap[l.id] !== placedTo
            return (
              <li
                key={l.id}
                className={`qr-match-card${selected === l.id ? ' is-selected' : ''}${placedTo ? ' is-placed' : ''}${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}
                draggable={!submitted}
                onDragStart={e => e.dataTransfer.setData('text/plain', l.id)}
                onClick={() => handleCardClick(l.id)}
                tabIndex={submitted ? -1 : 0}
                role="button"
                aria-pressed={selected === l.id}
              >
                <GripVertical size={14} className="qr-match-grip" aria-hidden="true" />
                <AssessmentText as="span" className="qr-match-card-text" value={l.label} />
                {placedTo && !submitted && (
                  <button
                    type="button"
                    className="qr-match-clear"
                    onClick={e => { e.stopPropagation(); clear(l.id) }}
                    aria-label="Remove match"
                  >
                    <X size={12} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>

        <ul className="qr-match-column" role="list">
          {item.right.map(r => {
            const leftItem = leftAt(r.id)
            const correct = submitted && leftItem && item.correctMap[leftItem.id] === r.id
            const wrong = submitted && leftItem && item.correctMap[leftItem.id] !== r.id
            return (
              <li
                key={r.id}
                className={`qr-match-slot${dragOverId === r.id ? ' is-dragover' : ''}${leftItem ? ' is-filled' : ''}${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}
                onDragOver={e => { e.preventDefault(); setDragOverId(r.id) }}
                onDragLeave={() => setDragOverId(current => (current === r.id ? null : current))}
                onDrop={e => handleDrop(e, r.id)}
                onClick={() => handleSlotClick(r.id)}
              >
                <AssessmentText as="span" className="qr-match-slot-target" value={r.label} />
                <span className="qr-match-slot-fill">
                  {leftItem
                    ? <AssessmentText as="span" value={leftItem.label} />
                    : <span className="qr-match-slot-placeholder">Drop here</span>}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
