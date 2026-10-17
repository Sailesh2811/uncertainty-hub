import { useId, useState } from 'react'
import RichMathText from '../RichMathText.jsx'
import PredictPrompt from './PredictPrompt.jsx'
import './guided.css'

/**
 * The mission panel that sits above a lesson lab.
 *
 * `guided_experiments` used to exist in exactly one lesson's JSON and render in
 * exactly one lab (QubitLab), because SimulationSection handed the lesson to
 * that component and to nothing else. Every other lab dropped the learner into
 * a set of controls with no stated goal. This is the shared panel the rest of
 * the labs use; QubitLab keeps its own copy because its missions also drive the
 * θ/φ presets.
 *
 * Renders nothing when a lesson has no experiments, so labs can mount it
 * unconditionally.
 */
export default function GuidedExperiments({ experiments = [], footnote }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const titleId = useId()

  if (!Array.isArray(experiments) || experiments.length === 0) return null

  const active = experiments[Math.min(activeIndex, experiments.length - 1)]

  return (
    <section className="guided" aria-labelledby={titleId}>
      <h3 className="guided-title" id={titleId}>Guided experiments</h3>

      {/* A list of experiments, one open at a time. The open one is marked
          with aria-current="step" (and inverted), which a screen reader says
          as "current step"; aria-pressed made each one sound like a toggle
          that could be switched off. */}
      <ol className="guided-list" aria-label="Choose an experiment">
        {experiments.map((experiment, index) => {
          const on = activeIndex === index
          return (
            <li key={experiment.id || experiment.title}>
              <button
                type="button"
                className="guided-pick"
                onClick={() => setActiveIndex(index)}
                aria-current={on ? 'step' : undefined}
              >
                <span className="guided-pick-num" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {experiment.title}
              </button>
            </li>
          )
        })}
      </ol>

      {active?.goal && (
        <RichMathText as="p" className="guided-goal" value={active.goal} />
      )}

      <PredictPrompt key={active?.id || activeIndex} predict={active?.predict} />

      {active?.steps?.length > 0 && (
        <ol className="guided-steps" aria-label="Steps">
          {active.steps.map((step, index) => (
            <RichMathText as="li" key={index} value={step} />
          ))}
        </ol>
      )}

      <p className="guided-foot">
        {footnote || 'Predict the outcome before you touch a control, then check it against the lab.'}
      </p>
    </section>
  )
}
