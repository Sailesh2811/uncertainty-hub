import { AlertTriangle, XCircle, Info, CheckCircle2 } from 'lucide-react'
import { validateCircuit } from '../../lib/quantum/analysis.js'

// Severity escalates through the pink end of the palette; info stays cyan,
// which is the interface's ordinary "here is something live" colour.
const STYLES = {
  error: { icon: XCircle, cls: 'text-pink-300 border-pink-400/40 bg-pink-500/10' },
  warning: { icon: AlertTriangle, cls: 'text-pink-200 border-pink-300/30 bg-pink-400/10' },
  info: { icon: Info, cls: 'text-cyan-300 border-cyan-400/30 bg-cyan-500/10' },
}

// Live circuit validation — surfaces errors, warnings, and gentle hints.
export default function ValidationPanel({ circuit, sim }) {
  const issues = validateCircuit(circuit, sim)
  const onlyInfo = issues.every(i => i.level === 'info')

  if (issues.length === 0 || onlyInfo) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-teal-400/30 bg-teal-500/10 px-3.5 py-2.5 text-teal-300">
        <CheckCircle2 size={15} className="shrink-0" />
        <span className="text-[13px] font-semibold">
          {issues.length === 0 ? 'Circuit looks good.' : issues[0].message}
        </span>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {issues.map((issue, i) => {
        const { icon: Icon, cls } = STYLES[issue.level] || STYLES.info
        return (
          <div key={i} className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 ${cls}`}>
            <Icon size={15} className="shrink-0 mt-0.5" />
            <span className="text-[13px] font-medium leading-snug">{issue.message}</span>
          </div>
        )
      })}
    </div>
  )
}
