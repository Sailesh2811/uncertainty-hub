import { useState } from 'react'
import { GripVertical, X } from 'lucide-react'
import AssessmentText from '../AssessmentText.jsx'
import { normalizeQuantumText } from '../../../lib/quantumText.js'

/**
 * Puzzle: pair each card on the left with the target on the right it
 * matches. `item.left` are the cards, `item.right` the targets,
 * `item.correctMap` is { leftId: rightId } for every correct pair (checked in
 * grading.js). `answer` is the student's current { leftId: rightId }.
 *
 * Select, then place, is the main path and it is all real buttons: a card is
 * a toggle button (aria-pressed), each target is a button named "Place
 * {card} on {target}" once a card is chosen, and a placed pair has its own
 * Remove button. Every placement is announced. HTML5 drag-and-drop stays as a
 * mouse shortcut for the same action.
 */
export default function MatchQuestion({ item, answer, onAnswer, submitted }) {
  const [selected, setSelected] = useState(null)
  const [dragOverId, setDragOverId] = useState(null)
  const [announcement, setAnnouncement] = useState('')
  const placement = answer && typeof answer === 'object' ? answer : {}

  const plain = (label) => normalizeQuantumText(String(label ?? ''))
  const leftById = Object.fromEntries(item.left.map(l => [l.id, l]))
  const rightById = Object.fromEntries(item.right.map(r => [r.id, r]))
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
    setAnnouncement(`Matched ${plain(leftById[leftId]?.label)} to ${plain(rightById[rightId]?.label)}.`)
  }

  function clear(leftId) {
    if (submitted) return
    const rightId = placement[leftId]
    const next = { ...placement }
    delete next[leftId]
    onAnswer(next)
    setAnnouncement(`Removed ${plain(leftById[leftId]?.label)} from ${plain(rightById[rightId]?.label)}.`)
  }

  function handleCardClick(leftId) {
    if (submitted) return
    const next = selected === leftId ? null : leftId
    setSelected(next)
    setAnnouncement(next ? `${plain(leftById[next]?.label)} selected. Choose the target it matches.` : 'Selection cleared.')
  }

  function handleDrop(e, rightId) {
    e.preventDefault()
    setDragOverId(null)
    const leftId = e.dataTransfer.getData('text/plain')
    if (leftId) place(leftId, rightId)
  }

  const selectedLabel = selected ? plain(leftById[selected]?.label) : null

  return (
    <div className="qr-match-question">
      <p className="qr-instruction">
        Choose a card on the left, then choose the outcome it matches on the right. You can also drag a card onto its match.
      </p>
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
      <div className="qr-match-board">
        <ul className="qr-match-column" aria-label="Cards">
          {item.left.map(l => {
            const placedTo = rightOf(l.id)
            return (
              <li
                key={l.id}
                className="qr-match-card-row"
                draggable={!submitted}
                onDragStart={e => e.dataTransfer.setData('text/plain', l.id)}
              >
                <button
                  type="button"
                  className={`qr-match-card${selected === l.id ? ' is-selected' : ''}${placedTo ? ' is-placed' : ''}`}
                  onClick={() => handleCardClick(l.id)}
                  aria-pressed={selected === l.id}
                  disabled={submitted}
                >
                  <GripVertical size={14} className="qr-match-grip" aria-hidden="true" />
                  <AssessmentText as="span" className="qr-match-card-text" value={l.label} />
                  {placedTo && <span className="qr-match-card-state">Placed</span>}
                </button>
              </li>
            )
          })}
        </ul>

        <ul className="qr-match-column" aria-label="Targets">
          {item.right.map(r => {
            const leftItem = leftAt(r.id)
            const correct = submitted && leftItem && item.correctMap?.[leftItem.id] === r.id
            const wrong = submitted && leftItem && item.correctMap?.[leftItem.id] !== r.id
            const canPlace = !submitted && Boolean(selected)
            return (
              <li
                key={r.id}
                className={`qr-match-slot${dragOverId === r.id ? ' is-dragover' : ''}${leftItem ? ' is-filled' : ''}${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}`}
                onDragOver={e => { if (!submitted) { e.preventDefault(); setDragOverId(r.id) } }}
                onDragLeave={() => setDragOverId(current => (current === r.id ? null : current))}
                onDrop={e => handleDrop(e, r.id)}
              >
                <button
                  type="button"
                  className="qr-match-slot-button"
                  onClick={() => canPlace && place(selected, r.id)}
                  disabled={!canPlace}
                  aria-label={canPlace ? `Place ${selectedLabel} on ${plain(r.label)}` : undefined}
                >
                  <AssessmentText as="span" className="qr-match-slot-target" value={r.label} />
                  <span className="qr-match-slot-fill">
                    {leftItem
                      ? <AssessmentText as="span" value={leftItem.label} />
                      : <span className="qr-match-slot-placeholder">{canPlace ? 'Place here' : 'Empty'}</span>}
                  </span>
                </button>
                {submitted && leftItem && (
                  <span className={`qr-match-verdict${correct ? ' is-correct' : ' is-wrong'}`}>
                    {correct ? 'Correct' : 'Not correct'}
                  </span>
                )}
                {leftItem && !submitted && (
                  <button
                    type="button"
                    className="qr-match-clear"
                    onClick={() => clear(leftItem.id)}
                    aria-label={`Remove ${plain(leftItem.label)} from ${plain(r.label)}`}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
