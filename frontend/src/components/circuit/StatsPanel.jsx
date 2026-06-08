import { Cpu, Layers, Boxes, Gauge, Link2 } from 'lucide-react'
import { circuitStats } from '../../lib/quantum/analysis.js'

const ITEMS = [
  { key: 'qubits', label: 'Qubits', icon: Cpu },
  { key: 'gates', label: 'Gates', icon: Boxes },
  { key: 'depth', label: 'Depth', icon: Layers },
  { key: 'measurements', label: 'Measurements', icon: Gauge },
  { key: 'entangled', label: 'Entangled', icon: Link2 },
]

// Compact real-time metrics strip for the circuit.
export default function StatsPanel({ circuit, sim }) {
  const stats = circuitStats(circuit, sim)
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {ITEMS.map(({ key, label, icon: Icon }) => (
        <div
          key={key}
          className="flex items-center gap-3 rounded-xl border border-border bg-surface-soft/60 px-3.5 py-3"
        >
          <span className="shrink-0 w-9 h-9 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
            <Icon size={16} />
          </span>
          <div className="min-w-0">
            <div className="text-lg font-extrabold leading-none text-text-primary tabular-nums">
              {stats[key]}
            </div>
            <div className="text-[11px] font-semibold text-text-muted uppercase tracking-wide mt-1 truncate">
              {label}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
