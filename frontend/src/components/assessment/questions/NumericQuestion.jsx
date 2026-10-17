import { useId } from 'react'
import HintList from '../HintList.jsx'

/**
 * Problem statement: type a computed value rather than pick one from a list.
 * Graded to within `item.tolerance` (see grading.js) so a correctly-worked
 * answer isn't marked wrong over a rounding choice the prompt didn't specify.
 *
 * The field is labelled "Your answer" and described by the prompt and the
 * unit, so a screen reader reads the question with the field.
 */
export default function NumericQuestion({ item, answer, onAnswer, submitted, labelledBy }) {
  const id = useId()
  const unitId = `${id}-unit`
  const describedBy = [labelledBy, item.unit ? unitId : null].filter(Boolean).join(' ') || undefined
  return (
    <div className="qr-numeric-question">
      <p className="qr-instruction">Work it out and type the number below. Stuck? Hints are underneath.</p>
      <label className="qr-field-label" htmlFor={id}>Your answer</label>
      <div className="qr-numeric-input-row">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className="qr-numeric-input"
          value={answer ?? ''}
          onChange={e => onAnswer(e.target.value)}
          placeholder="0.00"
          disabled={submitted}
          aria-describedby={describedBy}
        />
        {item.unit && <span id={unitId} className="qr-numeric-unit">{item.unit}</span>}
      </div>
      <HintList hints={item.hints} />
    </div>
  )
}
