import { Check, Circle, X } from 'lucide-react'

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
 *
 * Every state an icon or a colour shows is also said in words for a screen
 * reader (the icons are aria-hidden): answered, not answered, correct, not
 * correct. Below 760px the list becomes a strip of numbered chips (Runner.css).
 */
export default function QuestionSidebar({ items, grades, index, submitted, onGoto }) {
  const answeredCount = grades.filter(g => g.answered).length
  const correctCount = grades.filter(g => g.correct).length

  return (
    <nav className="cs-panel qr-sidebar" aria-label="Questions">
      <div className="cs-panel-head">
        <div className="cs-panel-heading">
          <h2 className="cs-panel-title">Questions</h2>
          <p className="cs-panel-sub qr-sidebar-count">
            {submitted
              ? `${correctCount} of ${items.length} correct`
              : `${answeredCount} of ${items.length} answered`}
          </p>
        </div>
      </div>
      <ol className="cs-panel-body qr-sidebar-list">
        {items.map((item, i) => {
          const grade = grades[i]
          const status = submitted
            ? (grade.correct ? 'is-correct' : 'is-wrong')
            : (grade.answered ? 'is-answered' : '')
          const stateWord = submitted
            ? (grade.correct ? 'correct' : 'not correct')
            : (grade.answered ? 'answered' : 'not answered')
          return (
            <li key={item.id}>
              <button
                type="button"
                className={`qr-sidebar-item${i === index ? ' is-active' : ''} ${status}`}
                onClick={() => onGoto(i)}
                aria-current={i === index ? 'step' : undefined}
              >
                <span className="qr-sidebar-item-icon" aria-hidden="true">
                  {submitted
                    ? (grade.correct ? <Check size={14} /> : <X size={14} />)
                    : (grade.answered ? <Check size={14} /> : <Circle size={12} />)}
                </span>
                <span className="qr-sidebar-item-body">
                  <span className="qr-sidebar-item-num">
                    <span className="qr-sidebar-item-q" aria-hidden="true">Q</span>
                    <span className="sr-only">Question </span>{i + 1}
                  </span>
                  <span className="sr-only">, </span>
                  <span className="qr-sidebar-item-type">{TYPE_LABEL[item.type]}</span>
                  <span className="sr-only"> ({stateWord})</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
