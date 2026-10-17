/**
 * ProbabilityChart - animated horizontal bar chart for measurement outcomes.
 */
import MathText from './MathText.jsx'

// One colour for every bar. The old palette cycled six literal hexes by rank,
// so the colour meant nothing (the first bar was always slate whichever state
// it was), several labels sat under 3:1 on a white card, and none of them
// changed in dark mode. Rank is already carried by order and length.
const BAR = 'var(--viz-1)'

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
      {entries.map(([state, prob]) => {
        const pct = (prob * 100).toFixed(1)
        const count = counts[state] ?? (shots > 0 ? Math.round(prob * shots) : null)

        return (
          <div key={state}>
            <div className="flex items-center justify-between mb-1.5">
              <span
                className="font-mono text-sm font-bold px-2 py-0.5"
                style={{ background: 'var(--surface-soft)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: 4 }}
              >
                <MathText value={`|${state}⟩`} />
              </span>
              <div className="flex items-center gap-3" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {count !== null && (
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {count} shots
                  </span>
                )}
                <span className="text-sm font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
                  {pct}%
                </span>
              </div>
            </div>

            <div
              className="h-2.5 overflow-hidden"
              style={{ background: 'var(--meter-track)', borderRadius: 2 }}
              aria-hidden="true"
            >
              <div
                key={`${state}-${pct}`}
                className="h-full"
                style={{
                  width: `${pct}%`,
                  borderRadius: 2,
                  background: BAR,
                  transformOrigin: 'left',
                  animation: 'probability-grow 0.7s cubic-bezier(0.16,1,0.3,1)',
                }}
              />
            </div>
          </div>
        )
      })}

      <p className="text-xs pt-1" style={{ color: 'var(--text-muted)' }}>
        {shots > 0 ? `Sampled over ${shots} shots` : 'Exact state probabilities, add a measurement to sample them'}
      </p>
    </div>
  )
}
