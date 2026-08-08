import { AlertTriangle, XCircle, Info, CheckCircle2 } from 'lucide-react'
import { validateCircuit } from '../../lib/quantum/analysis.js'

// Severity is carried by the marginal rule beside each note, not by a filled
// card: errors are pink, hints stay cyan, a clean circuit reads teal.
const ICONS = { error: XCircle, warning: AlertTriangle, info: Info }

// Live circuit validation, set as marginal remarks under the composer.
export default function ValidationPanel({ circuit, sim }) {
  const issues = validateCircuit(circuit, sim)
  const onlyInfo = issues.every(i => i.level === 'info')

  // Nothing wrong with the circuit: lead with the all-clear, then any notes.
  // (Previously only the first info note survived, so a circuit with two
  // remarks silently dropped one.)
  if (issues.length === 0 || onlyInfo) {
    // An empty circuit isn't "well formed", it's just empty — claiming both at
    // once reads as the panel not knowing what it's looking at.
    const empty = circuit.gates.length === 0
    return (
      <div className="cs-notes">
        {!empty && (
          <div className="cs-note is-ok">
            <CheckCircle2 size={14} />
            <span>Circuit is well formed.</span>
          </div>
        )}
        {issues.map((issue, i) => (
          <div key={i} className="cs-note is-info">
            <Info size={14} />
            <span>{issue.message}</span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="cs-notes">
      {issues.map((issue, i) => {
        const Icon = ICONS[issue.level] || Info
        return (
          <div key={i} className={`cs-note is-${issue.level}`}>
            <Icon size={14} />
            <span>{issue.message}</span>
          </div>
        )
      })}
    </div>
  )
}
