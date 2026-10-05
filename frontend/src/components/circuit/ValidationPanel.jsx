import { AlertTriangle, XCircle, Info } from 'lucide-react'
import { validateCircuit } from '../../lib/quantum/analysis.js'

// Severity is carried by the marginal rule beside each note, not by a filled
// card: errors are pink, hints stay cyan.
const ICONS = { error: XCircle, warning: AlertTriangle, info: Info }

// Live circuit validation, set as marginal remarks under the composer.
// The "Circuit is well formed" all-clear was dropped: it stacked beneath
// info hints (like "no measurement, showing the full state") to give the
// reader two banners for one state, and reassurance banners under a live
// canvas read as chrome once the reader has spent thirty seconds here.
// Absence of an error banner is now the affirmative signal.
export default function ValidationPanel({ circuit, sim }) {
  const issues = validateCircuit(circuit, sim)
  if (issues.length === 0) return null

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
