import { useState } from 'react'
import { statevectorEntries, fmtComplex } from '../../lib/quantum/analysis.js'
import MathText from '../MathText.jsx'

const VIEWS = [
  { key: 'amplitude', label: 'Amplitude' },
  { key: 'probability', label: 'Probability' },
  { key: 'phase', label: 'Phase' },
]

// Maps a phase in degrees to a hue on the color wheel (matches Q-sphere idea).
function phaseColor(deg) {
  const hue = ((deg % 360) + 360) % 360
  return `hsl(${hue} 70% 60%)`
}

function valueFor(entry, view) {
  if (view === 'probability') {
    return { text: entry.prob.toFixed(3), sub: `${(entry.prob * 100).toFixed(1)}%` }
  }
  if (view === 'phase') {
    return { text: `${entry.phaseDeg.toFixed(0)}°`, sub: `|amp| ${entry.magnitude.toFixed(3)}` }
  }
  return { text: fmtComplex(entry.real, entry.imag), sub: `|amp| ${entry.magnitude.toFixed(3)}` }
}

// Full statevector readout: every populated basis state with amplitude,
// probability, or phase. The bar reflects probability mass either way.
export default function StatevectorPanel({ amplitudes = {} }) {
  const [view, setView] = useState('amplitude')
  const entries = statevectorEntries(amplitudes)

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="inline-flex self-start items-center gap-1 bg-surface-soft p-1 rounded-xl border border-border mb-3">
        {VIEWS.map(v => (
          <button
            key={v.key}
            onClick={() => setView(v.key)}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
              view === v.key ? 'bg-accent text-text-inverse shadow-sm' : 'text-text-secondary hover:bg-surface-muted'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <div className="text-sm text-text-muted py-12 text-center border border-dashed border-border rounded-xl">
          Add gates to populate the statevector.
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 -mr-1 space-y-1.5">
          {entries.map(entry => {
            const { text, sub } = valueFor(entry, view)
            return (
              <div
                key={entry.label}
                className="relative flex items-center justify-between rounded-lg border border-border/70 bg-[#141210] px-3 py-2 overflow-hidden"
              >
                {/* probability mass bar */}
                <div
                  className="absolute inset-y-0 left-0 bg-accent/10"
                  style={{ width: `${Math.min(100, entry.prob * 100)}%` }}
                />
                <div className="relative flex items-center gap-2.5 font-mono">
                  {view === 'phase' && (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ background: phaseColor(entry.phaseDeg) }}
                    />
                  )}
                  <span className="text-sm font-bold text-text-primary"><MathText value={`|${entry.label}⟩`} /></span>
                </div>
                <div className="relative text-right">
                  <span className="text-sm font-bold text-text-primary tabular-nums">{text}</span>
                  <span className="block text-[10px] text-text-muted font-mono">{sub}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <p className="text-[11px] text-text-muted mt-2 shrink-0">
        Showing {entries.length} populated basis state{entries.length === 1 ? '' : 's'} · little-endian (q0 = rightmost bit).
      </p>
    </div>
  )
}
