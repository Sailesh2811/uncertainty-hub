import { normalizeQuantumText } from '../../lib/quantumText.js'
import { MathContent } from '../RichMathText.jsx'

/**
 * Every question prompt, option label, hint and explanation in this whole
 * runner is prose that routinely embeds quantum notation mid-sentence
 * ("the state |0⟩", "amplitude √2", "probability = |α|²"). Rendering those as
 * plain strings leaves kets, Greek letters and exponents as raw Unicode,
 * inconsistent with how the same notation looks in a lesson. `MathContent`
 * is the renderer QuizSection.jsx already uses for lesson quizzes; this is
 * the same pairing (normalize, then segment prose/math and typeset the math
 * runs with KaTeX) applied to assessment content instead of duplicating it.
 */
export default function AssessmentText({ value, as: Component = 'span', ...props }) {
  if (value === null || value === undefined || value === '') return null
  return (
    <Component {...props}>
      <MathContent>{normalizeQuantumText(value)}</MathContent>
    </Component>
  )
}
