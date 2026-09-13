import { Check, Circle } from 'lucide-react'

const TYPE_LABEL = {
  mcq: 'Multiple choice',
  circuit: 'Circuit',
  code: 'Code',
  hardware: 'Hardware',
  explain: 'Explain',
  order: 'Puzzle',
  match: 'Match',
  numeric: 'Problem',
}

/**
 * Left pane: question index and progress. Test mode only — a challenge is one
 * question, and a sidebar listing "1 of 1" says nothing a header line does
 * not already say. See QuestionRunner's `mode` prop.
 */
export default function QuestionSidebar({ items, grades, index, submitted, onGoto }) {
  const answeredCount = grades.filter(g => g.answered).length

  return (
    <aside className="cs-panel qr-sidebar">
      <div className="cs-panel-head">
        <div className="cs-panel-heading">
          <h2 className="cs-panel-title">Questions</h2>
          <p className="cs-panel-sub">{answeredCount} of {items.length} answered</p>
        </div>
      </div>
      <div className="cs-panel-body qr-sidebar-list">
        {items.map((item, i) => {
          const grade = grades[i]
          const status = submitted
            ? (grade.correct ? 'is-correct' : 'is-wrong')
            : (grade.answered ? 'is-answered' : '')
          return (
            <button
              key={item.id}
              type="button"
              className={`qr-sidebar-item${i === index ? ' is-active' : ''} ${status}`}
              onClick={() => onGoto(i)}
            >
              <span className="qr-sidebar-item-icon">
                {submitted
                  ? (grade.correct ? <Check size={13} /> : <span className="qr-sidebar-item-x">✕</span>)
                  : (grade.answered ? <Check size={13} /> : <Circle size={13} />)}
              </span>
              <span className="qr-sidebar-item-body">
                <span className="qr-sidebar-item-num">Q{i + 1}</span>
                <span className="qr-sidebar-item-type">{TYPE_LABEL[item.type]}</span>
              </span>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
