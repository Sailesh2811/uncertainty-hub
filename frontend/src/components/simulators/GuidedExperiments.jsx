import { useState } from 'react'
import RichMathText from '../RichMathText.jsx'
import PredictPrompt from './PredictPrompt.jsx'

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

  if (!Array.isArray(experiments) || experiments.length === 0) return null

  const active = experiments[Math.min(activeIndex, experiments.length - 1)]

  return (
    <div className="soft-panel p-4 md:p-5">
      <p className="section-eyebrow" style={{ marginBottom: 8 }}>Guided experiments</p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: 8,
        marginBottom: 14,
      }}>
        {experiments.map((experiment, index) => {
          const on = activeIndex === index
          return (
            <button
              key={experiment.id || experiment.title}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-pressed={on}
              style={{
                padding: '9px 12px', borderRadius: 10, cursor: 'pointer',
                fontWeight: 600, fontSize: 13, textAlign: 'left', lineHeight: 1.35,
                border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
                background: on ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                color: on ? 'var(--accent-strong)' : 'var(--text-secondary)',
                transition: 'border-color .15s ease, color .15s ease, background .15s ease',
              }}
            >
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.7, marginRight: 6 }}>
                {String(index + 1).padStart(2, '0')}
              </span>
              {experiment.title}
            </button>
          )
        })}
      </div>

      {active?.goal && (
        <RichMathText
          as="h3"
          value={active.goal}
          style={{ margin: 0, fontSize: 17, color: 'var(--text-primary)', fontWeight: 700 }}
        />
      )}

      <PredictPrompt key={active?.id || activeIndex} predict={active?.predict} />

      {active?.steps?.length > 0 && (
        <ol style={{ margin: '10px 0 0', paddingLeft: 20, color: 'var(--text-secondary)', lineHeight: 1.75, fontSize: 13 }}>
          {active.steps.map((step, index) => (
            <RichMathText as="li" key={index} value={step} />
          ))}
        </ol>
      )}

      <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
        {footnote || 'Predict the outcome before you touch a control, then check it against the lab.'}
      </p>
    </div>
  )
}
