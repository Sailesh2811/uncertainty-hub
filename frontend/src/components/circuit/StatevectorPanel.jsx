import { useState } from 'react'
import { statevectorEntries, fmtComplex, describeState } from '../../lib/quantum/analysis.js'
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
    return { math: false, text: entry.prob.toFixed(3), sub: `${(entry.prob * 100).toFixed(1)}%` }
  }
  if (view === 'phase') {
    return { math: false, text: `${entry.phaseDeg.toFixed(0)}°`, sub: `|amp| ${entry.magnitude.toFixed(3)}` }
  }
  // Amplitude → render the complex number as real math (italic i, proper minus).
  const c = fmtComplex(entry.real, entry.imag)
  return { math: true, text: c, sub: `|amp| ${entry.magnitude.toFixed(3)}` }
}

// Full statevector readout: the state written out as a Dirac-notation equation,
// then every populated basis state as a row of a ruled table.
export default function StatevectorPanel({ amplitudes = {}, sim, circuit }) {
  const [view, setView] = useState('amplitude')
  const entries = statevectorEntries(amplitudes)
  const desc = sim && circuit ? describeState(sim, circuit) : null

  return (
    <div>
      {desc && (
        <div className="cs-equation">
          <MathText
            block
            value={`|\\psi\\rangle = ${desc.ket}`}
            fallbackClassName="font-mono text-lg text-text-primary"
          />
        </div>
      )}

      <div className="cs-tabs" style={{ marginBottom: 12 }}>
        {VIEWS.map(v => (
          <button
            key={v.key}
            className={`cs-tab${view === v.key ? ' is-active' : ''}`}
            onClick={() => setView(v.key)}
          >
            {v.label}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <div className="cs-empty">Add gates to populate the statevector.</div>
      ) : (
        <div className="cs-rows">
          {entries.map(entry => {
            const { math, text, sub } = valueFor(entry, view)
            return (
              <div key={entry.label} className="cs-row">
                <span className="cs-row-bar" style={{ width: `${Math.min(100, entry.prob * 100)}%` }} />

                <span className="cs-row-ket">
                  {view === 'phase' && (
                    <span className="cs-phase-swatch" style={{ background: phaseColor(entry.phaseDeg) }} />
                  )}
                  <MathText value={`|${entry.label}\\rangle`} />
                </span>

                <span className="cs-row-value">
                  {math ? <MathText value={text} /> : text}
                  <span className="cs-row-sub">{sub}</span>
                </span>
              </div>
            )
          })}
        </div>
      )}

      <p className="cs-caption">
        {entries.length} populated basis state{entries.length === 1 ? '' : 's'}, little-endian
        (q0 is the rightmost bit). The bar behind each row is its probability mass.
      </p>
    </div>
  )
}
