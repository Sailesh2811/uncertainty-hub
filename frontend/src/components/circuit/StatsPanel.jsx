import { Atom, Boxes, Layers, Gauge, Link2 } from 'lucide-react'
import { circuitStats, describeState } from '../../lib/quantum/analysis.js'
import { SECTION } from './sectionStyle.js'
import { StatCard } from '../ui'

// Headline metrics for the circuit, shown as a row of roomy stat cards.
export default function StatsPanel({ circuit, sim }) {
  const stats = circuitStats(circuit, sim)
  const desc = describeState(sim, circuit)

  const items = [
    { icon: Atom, value: stats.qubits, label: stats.qubits === 1 ? 'Qubit' : 'Qubits', accent: '#22d3ee' },
    { icon: Boxes, value: stats.gates, label: stats.gates === 1 ? 'Gate' : 'Gates', accent: '#94A3B8' },
    { icon: Layers, value: stats.depth, label: 'Circuit Depth', accent: '#94A3B8' },
    {
      icon: Gauge,
      value: stats.measurements,
      label: stats.measurements === 1 ? 'Measurement' : 'Measurements',
      accent: '#F472B6',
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
      {items.map(item => (
        <StatCard
          key={item.label}
          {...item}
          highlightColor={SECTION.state.accent}
          highlightSoft={SECTION.state.soft}
          highlightRing={SECTION.state.ring}
        />
      ))}
    </div>
  )
}
