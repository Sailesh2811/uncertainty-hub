import { Atom, Boxes, Layers, Gauge, Link2 } from 'lucide-react'
import { circuitStats, describeState } from '../../lib/quantum/analysis.js'
import { SECTION } from './sectionStyle.js'

// Headline metrics for the circuit, shown as a row of roomy stat cards. Each card
// pairs an icon tile with a large value and a plain-language label.
export default function StatsPanel({ circuit, sim }) {
  const stats = circuitStats(circuit, sim)
  const desc = describeState(sim, circuit)

  const items = [
    { icon: Atom, value: stats.qubits, label: stats.qubits === 1 ? 'Qubit' : 'Qubits', accent: '#22d3ee' },
    { icon: Boxes, value: stats.gates, label: stats.gates === 1 ? 'Gate' : 'Gates', accent: '#60a5fa' },
    { icon: Layers, value: stats.depth, label: 'Circuit Depth', accent: '#a78bfa' },
    {
      icon: Gauge,
      value: stats.measurements,
      label: stats.measurements === 1 ? 'Measurement' : 'Measurements',
      accent: '#fbbf24',
    },
    {
      icon: Link2,
      value: desc?.title || 'Empty',
      label: 'State',
      accent: SECTION.state.accent,
      highlight: desc?.kind === 'entangled',
      wide: true,
    },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {items.map(({ icon: Icon, value, label, accent, highlight, wide }) => (
        <div
          key={label}
          className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-surface-soft px-4 py-4 transition-colors hover:border-border"
          style={highlight ? { background: SECTION.state.soft, boxShadow: `inset 0 0 0 1px ${SECTION.state.ring}` } : undefined}
        >
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ background: `${accent}1f`, boxShadow: `inset 0 0 0 1px ${accent}40` }}
          >
            <Icon size={20} style={{ color: accent }} />
          </span>

          <div className="min-w-0">
            <div
              className={`font-extrabold text-text-primary leading-none truncate ${wide ? 'text-lg' : 'text-2xl'}`}
              title={typeof value === 'string' ? value : undefined}
              style={highlight ? { color: SECTION.state.accent } : undefined}
            >
              {value}
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mt-1.5">
              {label}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
