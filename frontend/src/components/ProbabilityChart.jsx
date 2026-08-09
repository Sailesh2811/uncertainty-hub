/**
 * ProbabilityChart - animated horizontal bar chart for measurement outcomes.
 */
import MathText from './MathText.jsx'

const STATE_COLORS = ['#06B6D4', '#06B6D4', '#EC4899', '#0891B2', '#0891B2', '#DB2777']

export default function ProbabilityChart({ probabilities = {}, counts = {}, shots = 100 }) {
  const entries = Object.entries(probabilities).sort((a, b) => b[1] - a[1])

  if (entries.length === 0) {
    return (
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        No probability data yet. Run the simulation first.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {entries.map(([state, prob], i) => {
        const pct = (prob * 100).toFixed(1)
        const color = STATE_COLORS[i % STATE_COLORS.length]
        const count = counts[state] ?? (shots > 0 ? Math.round(prob * shots) : null)

        return (
          <div key={state}>
            <div className="flex items-center justify-between mb-1.5">
              <span
                className="font-mono text-sm font-bold px-2 py-0.5 rounded"
                style={{ background: 'var(--surface-soft)', color, border: '1px solid var(--border)' }}
              >
                <MathText value={`|${state}⟩`} />
              </span>
              <div className="flex items-center gap-3">
                {count !== null && (
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {count} shots
                  </span>
                )}
                <span className="text-sm font-bold" style={{ color }}>
                  {pct}%
                </span>
              </div>
            </div>

            <div
              className="h-2.5 rounded-full overflow-hidden"
              style={{ background: 'var(--surface-muted)' }}
            >
              <div
                key={`${state}-${pct}`}
                className="h-full rounded-full"
                style={{
                  width: `${pct}%`,
                  background: color,
                  transformOrigin: 'left',
                  animation: 'probability-grow 0.7s cubic-bezier(0.16,1,0.3,1)',
                }}
              />
            </div>
          </div>
        )
      })}

      <p className="text-xs pt-1" style={{ color: 'var(--text-muted)' }}>
        {shots > 0 ? `Sampled over ${shots} shots` : 'Exact state probabilities — add a measurement to sample them'}
      </p>
    </div>
  )
}
