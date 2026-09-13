import HintList from '../HintList.jsx'

/**
 * Problem statement: type a computed value rather than pick one from a list.
 * Graded to within `item.tolerance` (see grading.js) so a correctly-worked
 * answer isn't marked wrong over a rounding choice the prompt didn't specify.
 */
export default function NumericQuestion({ item, answer, onAnswer, submitted }) {
  return (
    <div className="qr-numeric-question">
      <p className="qr-instruction">Work it out and type the number below. Stuck? Hints are underneath.</p>
      <div className="qr-numeric-input-row">
        <input
          type="text"
          inputMode="decimal"
          className="qr-numeric-input"
          value={answer ?? ''}
          onChange={e => onAnswer(e.target.value)}
          placeholder="0.00"
          disabled={submitted}
        />
        {item.unit && <span className="qr-numeric-unit">{item.unit}</span>}
      </div>
      <HintList hints={item.hints} />
    </div>
  )
}
