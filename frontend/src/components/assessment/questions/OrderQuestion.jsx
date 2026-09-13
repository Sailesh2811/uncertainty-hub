import { useState } from 'react'
import { GripVertical } from 'lucide-react'
import AssessmentText from '../AssessmentText.jsx'

/**
 * Puzzle: drag shuffled steps into the correct sequence. Dragging is the
 * primary interaction; every item is also focusable and responds to
 * ArrowUp/ArrowDown to move itself one place, so a keyboard user (or anyone
 * on a touchscreen too small for a comfortable drag) can reorder without a
 * pointer drag at all.
 *
 * `item.steps` is authored already shuffled (the puzzle's starting point);
 * `item.correctOrder` is the list of step ids in the right sequence, checked
 * by grading.js. `answer` is the student's current arrangement, as an array
 * of step ids.
 */
export default function OrderQuestion({ item, answer, onAnswer, submitted }) {
  const order = Array.isArray(answer) && answer.length === item.steps.length
    ? answer
    : item.steps.map(s => s.id)
  const byId = Object.fromEntries(item.steps.map(s => [s.id, s]))
  const [dragIndex, setDragIndex] = useState(null)
  const [overIndex, setOverIndex] = useState(null)

  function move(i, dir) {
    const j = i + dir
    if (j < 0 || j >= order.length) return
    const next = [...order]
    ;[next[i], next[j]] = [next[j], next[i]]
    onAnswer(next)
  }

  function reorder(from, to) {
    if (from === to || from === null) return
    const next = [...order]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onAnswer(next)
  }

  function handleKeyDown(e, i) {
    if (submitted) return
    if (e.key === 'ArrowUp') { e.preventDefault(); move(i, -1) }
    else if (e.key === 'ArrowDown') { e.preventDefault(); move(i, 1) }
  }

  return (
    <div className="qr-order-question">
      <p className="qr-instruction">
        Drag these steps into the correct order — or focus one and press the arrow keys.
      </p>
      <ol className="qr-order-list">
        {order.map((id, i) => {
          const correct = submitted && item.correctOrder[i] === id
          const wrong = submitted && item.correctOrder[i] !== id
          return (
            <li
              key={id}
              className={`qr-order-item${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}${dragIndex === i ? ' is-dragging' : ''}${overIndex === i ? ' is-dragover' : ''}`}
              draggable={!submitted}
              onDragStart={() => setDragIndex(i)}
              onDragOver={e => { e.preventDefault(); setOverIndex(i) }}
              onDragLeave={() => setOverIndex(current => (current === i ? null : current))}
              onDrop={e => { e.preventDefault(); reorder(dragIndex, i); setDragIndex(null); setOverIndex(null) }}
              onDragEnd={() => { setDragIndex(null); setOverIndex(null) }}
              tabIndex={submitted ? -1 : 0}
              onKeyDown={e => handleKeyDown(e, i)}
              role="option"
              aria-roledescription="Reorderable step, use arrow keys to move"
            >
              <GripVertical size={14} className="qr-order-grip" aria-hidden="true" />
              <span className="qr-order-num">{i + 1}</span>
              <AssessmentText as="span" className="qr-order-text" value={byId[id].text} />
            </li>
          )
        })}
      </ol>
    </div>
  )
}
