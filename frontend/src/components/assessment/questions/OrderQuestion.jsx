import { useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import AssessmentText from '../AssessmentText.jsx'
import { normalizeQuantumText } from '../../../lib/quantumText.js'

/**
 * Puzzle: put shuffled steps into the correct sequence.
 *
 * Every step carries visible Move up / Move down buttons: they are the path
 * for touch (mobile browsers do not fire HTML5 drag from a finger) and for the
 * keyboard, and each move is announced. Dragging a step stays as a mouse
 * shortcut for the same thing.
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
  const [announcement, setAnnouncement] = useState('')

  function commit(next, movedId) {
    onAnswer(next)
    const to = next.indexOf(movedId)
    setAnnouncement(`${normalizeQuantumText(byId[movedId]?.text || 'Step')} moved to position ${to + 1} of ${next.length}.`)
  }

  function move(i, dir) {
    if (submitted) return
    const j = i + dir
    if (j < 0 || j >= order.length) return
    const next = [...order]
    ;[next[i], next[j]] = [next[j], next[i]]
    commit(next, order[i])
  }

  function reorder(from, to) {
    if (submitted || from === to || from === null) return
    const next = [...order]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    commit(next, moved)
  }

  return (
    <div className="qr-order-question">
      <p className="qr-instruction">
        Put these steps in the correct order with the Move up and Move down buttons. You can also drag a step.
      </p>
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
      <ol className="qr-order-list">
        {order.map((id, i) => {
          const correct = submitted && item.correctOrder?.[i] === id
          const wrong = submitted && item.correctOrder && item.correctOrder[i] !== id
          const shouldBe = wrong ? item.correctOrder.indexOf(id) + 1 : null
          return (
            <li
              key={id}
              className={`qr-order-item${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}${dragIndex === i ? ' is-dragging' : ''}${overIndex === i ? ' is-dragover' : ''}`}
              draggable={!submitted}
              onDragStart={() => setDragIndex(i)}
              onDragOver={e => { if (!submitted) { e.preventDefault(); setOverIndex(i) } }}
              onDragLeave={() => setOverIndex(current => (current === i ? null : current))}
              onDrop={e => { e.preventDefault(); reorder(dragIndex, i); setDragIndex(null); setOverIndex(null) }}
              onDragEnd={() => { setDragIndex(null); setOverIndex(null) }}
            >
              {!submitted && <GripVertical size={14} className="qr-order-grip" aria-hidden="true" />}
              <span className="qr-order-num" aria-hidden="true">{i + 1}</span>
              <span className="sr-only">Step {i + 1}: </span>
              <AssessmentText as="span" className="qr-order-text" value={byId[id].text} />
              {submitted && (
                <span className={`qr-order-verdict${correct ? ' is-correct' : ' is-wrong'}`}>
                  {correct ? 'In place' : `Should be step ${shouldBe}`}
                </span>
              )}
              {!submitted && (
                <span className="qr-order-moves">
                  <button
                    type="button"
                    className="qr-order-move"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    aria-label={`Move step ${i + 1} up`}
                  >
                    <ArrowUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="qr-order-move"
                    onClick={() => move(i, 1)}
                    disabled={i === order.length - 1}
                    aria-label={`Move step ${i + 1} down`}
                  >
                    <ArrowDown size={16} aria-hidden="true" />
                  </button>
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
