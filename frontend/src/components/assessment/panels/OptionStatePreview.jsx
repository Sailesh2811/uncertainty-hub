import BlochSphere from '../../BlochSphere.jsx'
import ProbabilityGraph from '../../circuit/ProbabilityGraph.jsx'
import { extractSingleQubitStateFromAmplitudes } from '../../../lib/blochSphere.js'

/**
 * Right panel for an mcq question. `state` is `{ numQubits, target }`, the
 * same explicit-amplitude shape a circuit challenge's target uses (see
 * McqQuestion.jsx) — converted here into what BlochSphere/ProbabilityGraph
 * already expect, rather than teaching either of them a second input shape.
 */
function toAmplitudesAndProbs(target) {
  const amplitudes = {}
  const probs = {}
  for (const [label, [re, im]] of Object.entries(target)) {
    amplitudes[label] = { real: re, imag: im }
    probs[label] = re * re + im * im
  }
  return { amplitudes, probs }
}

export default function OptionStatePreview({ state }) {
  if (!state) {
    return (
      <div className="cs-empty">
        Hover or pick an option to see what it actually looks like.
      </div>
    )
  }

  const { amplitudes, probs } = toAmplitudesAndProbs(state.target)

  if (state.numQubits === 1) {
    const single = extractSingleQubitStateFromAmplitudes(amplitudes)
    return (
      <div className="cs-figure" style={{ maxWidth: 320, margin: '0 auto' }}>
        <BlochSphere state={single} sourceLabel="Option state" showDetails={false} />
      </div>
    )
  }

  return (
    <ProbabilityGraph probs={probs} amplitudes={amplitudes} numQubits={state.numQubits} />
  )
}
