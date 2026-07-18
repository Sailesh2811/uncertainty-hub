import { useState } from 'react'
import { statevectorEntries, fmtComplex, describeState } from '../../lib/quantum/analysis.js'
import MathText from '../MathText.jsx'
import { SECTION } from './sectionStyle.js'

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
    return { math: false, text: entry.prob.toFixed(3), sub: `${(entry.prob * 100).toFixed(1)}%` }
  }
  if (view === 'phase') {
    return { math: false, text: `${entry.phaseDeg.toFixed(0)}°`, sub: `|amp| ${entry.magnitude.toFixed(3)}` }
  }
  // Amplitude → render the complex number as real math (italic i, proper minus).
  const c = fmtComplex(entry.real, entry.imag)
  return { math: true, text: c, sub: `|amp| ${entry.magnitude.toFixed(3)}` }
}

// Full statevector readout: a proper Dirac-notation equation for the whole state,
// then every populated basis state with amplitude, probability, or phase.
export default function StatevectorPanel({ amplitudes = {}, sim, circuit }) {
  const [view, setView] = useState('amplitude')
  const entries = statevectorEntries(amplitudes)
  const desc = sim && circuit ? describeState(sim, circuit) : null
  const accent = SECTION.viz.accent

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* ── Hero: the full state vector as real math ── */}
      {desc && (
        <div
          className="shrink-0 mb-4 rounded-2xl px-5 py-4 overflow-x-auto"
          style={{
            background: 'linear-gradient(135deg, rgba(148, 163, 184,0.10), rgba(148, 163, 184,0.02))',
            boxShadow: `inset 0 0 0 1px ${SECTION.viz.ring}`,
          }}
        >
          <MathText
            block
            value={`|\\psi\\rangle = ${desc.ket}`}
            className="text-text-primary"
            fallbackClassName="font-mono text-lg text-text-primary"
          />
        </div>
      )}

      <div className="inline-flex self-start items-center gap-2 mb-3">
        {VIEWS.map(v => {
          const active = view === v.key
          return (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              className="text-sm font-bold px-4 py-2 rounded-xl transition-all hover:brightness-110"
              style={active
                ? { background: SECTION.viz.soft, color: accent, boxShadow: `inset 0 0 0 1px ${SECTION.viz.ring}` }
                : { color: 'var(--text-secondary)' }}
            >
              {v.label}
            </button>
          )
        })}
      </div>

      {entries.length === 0 ? (
        <div className="text-sm text-text-muted py-12 text-center border border-dashed border-border rounded-xl">
          Add gates to populate the statevector.
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 -mr-1 space-y-1.5">
          {entries.map(entry => {
            const { math, text, sub } = valueFor(entry, view)
            return (
              <div
                key={entry.label}
                className="relative flex items-center justify-between rounded-xl border border-border/70 bg-surface-muted px-3.5 py-2.5 overflow-hidden"
              >
                {/* probability mass bar */}
                <div
                  className="absolute inset-y-0 left-0 transition-all duration-300"
                  style={{
                    width: `${Math.min(100, entry.prob * 100)}%`,
                    background: `linear-gradient(90deg, ${accent}22, ${accent}08)`,
                  }}
                />
                <div className="relative flex items-center gap-2.5">
                  {view === 'phase' && (
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ background: phaseColor(entry.phaseDeg) }}
                    />
                  )}
                  <span className="text-[17px] font-semibold text-text-primary">
                    <MathText value={`|${entry.label}\\rangle`} />
                  </span>
                </div>
                <div className="relative text-right flex flex-col items-end">
                  <span className="text-[15px] font-bold text-text-primary tabular-nums">
                    {math ? <MathText value={text} /> : text}
                  </span>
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
