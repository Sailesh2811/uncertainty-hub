import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react'
import { BEFORE_FIRST, stepPosition } from '../../lib/quantum/stepThrough.js'

// The step-through bar under the composer toolbar. `step` is null for the
// whole circuit, BEFORE_FIRST for the initial state, else the last column
// that has run. Every State Analysis tab reads the state at the cursor.
export default function StepControls({ circuit, step, onStep, onShift }) {
  const { index, total } = stepPosition(circuit, step)
  const stepping = step != null
  const atStart = step === BEFORE_FIRST

  const label = !stepping
    ? `All ${total} step${total === 1 ? '' : 's'}`
    : atStart
      ? `Initial state, step 0 of ${total}`
      : `After step ${index} of ${total}`

  return (
    <div className={`cs-stepbar${stepping ? ' is-stepping' : ''}`} role="group" aria-label="Step through the circuit">
      <span className="cs-stepper-label" aria-hidden="true">Step through</span>
      <div className="cs-group">
        <button
          type="button"
          className="cs-btn is-icon"
          onClick={() => onStep(BEFORE_FIRST)}
          disabled={atStart}
          aria-label="Go to the initial state"
          title="Initial state, before any gate"
        >
          <ChevronsLeft size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="cs-btn is-icon"
          onClick={() => onShift(-1)}
          disabled={atStart}
          aria-label="Previous step"
          aria-keyshortcuts="["
          title="Previous step ([)"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
      </div>

      <span className="cs-step-readout" aria-live="polite">{label}</span>

      <div className="cs-group">
        <button
          type="button"
          className="cs-btn is-icon"
          onClick={() => onShift(1)}
          disabled={!stepping}
          aria-label="Next step"
          aria-keyshortcuts="]"
          title="Next step (])"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="cs-btn is-icon"
          onClick={() => onStep(null)}
          disabled={!stepping}
          aria-label="Show the whole circuit"
          title="Whole circuit"
        >
          <ChevronsRight size={16} aria-hidden="true" />
        </button>
      </div>

      {stepping && (
        <span className="cs-step-hint">
          Gates after the cursor are faded and have not run. Any edit returns to the whole circuit.
        </span>
      )}
    </div>
  )
}
