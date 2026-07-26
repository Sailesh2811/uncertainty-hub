import { AlertTriangle, XCircle, Info, CheckCircle2 } from 'lucide-react'
import { validateCircuit } from '../../lib/quantum/analysis.js'

// Severity is carried by the marginal rule beside each note, not by a filled
// card: errors are pink, hints stay cyan, a clean circuit reads teal.
const ICONS = { error: XCircle, warning: AlertTriangle, info: Info }

// Live circuit validation, set as marginal remarks under the composer.
export default function ValidationPanel({ circuit, sim }) {
  const issues = validateCircuit(circuit, sim)
  const onlyInfo = issues.every(i => i.level === 'info')

  if (issues.length === 0 || onlyInfo) {
    return (
      <div className="cs-notes">
        <div className="cs-note is-ok">
          <CheckCircle2 size={14} />
          <span>{issues.length === 0 ? 'Circuit is well formed.' : issues[0].message}</span>
        </div>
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
