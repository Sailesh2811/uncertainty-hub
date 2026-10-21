// One review drill: the interactive form of a quiz question (services/review.py).
//
// Loaded lazily by DailyFive the first time a drill comes up, so a day of
// multiple choice never downloads the circuit editor. The widgets are the
// assessment runner's own question components, given only what the server
// sends before an answer (no target, no solution, no correct order); after
// grading the reveal from the server is passed back in, which is what lets
// the order puzzle mark each step.
//
// `answer` is held by DailyFive, because DailyFive posts it.
import CircuitQuestion from './assessment/questions/CircuitQuestion.jsx'
import NumericQuestion from './assessment/questions/NumericQuestion.jsx'
import OrderQuestion from './assessment/questions/OrderQuestion.jsx'
import './assessment/Runner.css'
import './circuit/circuit.css'

export default function ReviewDrill({ q, answer, onAnswer, result, labelledBy }) {
  const submitted = Boolean(result)

  if (q.kind === 'circuit') {
    return (
      <div className="review-drill is-circuit">
        <CircuitQuestion
          item={{ numQubits: q.numQubits, gates: q.gates, lockInits: true }}
          answer={answer}
          onAnswer={onAnswer}
          readOnly={submitted}
        />
      </div>
    )
  }

  if (q.kind === 'numeric') {
    return (
      <div className="review-drill">
        <NumericQuestion
          item={{ unit: q.unit }}
          answer={answer}
          onAnswer={onAnswer}
          submitted={submitted}
          labelledBy={labelledBy}
        />
      </div>
    )
  }

  if (q.kind === 'order') {
    return (
      <div className="review-drill">
        <OrderQuestion
          item={{ steps: q.steps, correctOrder: result?.solution }}
          answer={answer}
          onAnswer={onAnswer}
          submitted={submitted}
        />
      </div>
    )
  }

  return null
}
