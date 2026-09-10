import { circuitStats, describeState } from '../../lib/quantum/analysis.js'

// The circuit's measured quantities, set as a strip of figures — a table row,
// not five floating cards. Values are mono and tabular so they line up as they
// change; only the state description is prose-width.
export default function StatsPanel({ circuit, sim }) {
  const stats = circuitStats(circuit, sim)
  const desc = describeState(sim, circuit)

  const items = [
    { label: 'Qubits', value: stats.qubits },
    { label: 'Gates', value: stats.gates },
    { label: 'Depth', value: stats.depth },
    { label: 'Measurements', value: stats.measurements },
    { label: 'State', value: desc?.title || 'Empty', text: true, live: desc?.kind === 'entangled' },
  ]

  return (
    <div className="cs-metrics">
      {items.map(item => (
        <div key={item.label} className={`cs-metric${item.live ? ' is-live' : ''}`}>
          <span className="cs-metric-label">{item.label}</span>
          <span
            className={`cs-metric-value${item.text ? ' is-text' : ''}`}
            title={typeof item.value === 'string' ? item.value : undefined}
          >
            {item.value}
          </span>
        </div>
      ))}
    </div>
  )
}
