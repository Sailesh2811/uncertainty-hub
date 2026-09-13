import { useState } from 'react'
import { Lightbulb } from 'lucide-react'
import AssessmentText from './AssessmentText.jsx'

/**
 * Progressive hints, shared by the code and numeric question panes. One hint
 * revealed per click, never all at once — the point is to let a stuck student
 * nudge themselves forward without the first click handing over the answer.
 * Revealing costs nothing and is not scored; `gradeItem` never looks at how
 * many hints were shown.
 */
export default function HintList({ hints }) {
  const [shown, setShown] = useState(0)
  if (!hints?.length) return null

  return (
    <div className="qr-hints">
      {hints.slice(0, shown).map((hint, i) => (
        <p key={i} className="qr-hint-line">
          <Lightbulb size={12} aria-hidden="true" /> <AssessmentText value={hint} />
        </p>
      ))}
      {shown < hints.length && (
        <button type="button" className="qr-hint-btn" onClick={() => setShown(s => s + 1)}>
          <Lightbulb size={13} aria-hidden="true" />
          {shown === 0 ? 'Show a hint' : 'Show another hint'} ({shown}/{hints.length})
        </button>
      )}
    </div>
  )
}
