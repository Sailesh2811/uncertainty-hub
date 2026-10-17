import { useState } from 'react'
import { RotateCcw } from 'lucide-react'

// Simplified surface-code syndrome demo. A 3×3 grid of data qubits with four
// plaquette stabilizers (each checks the 4 data qubits at its corners).
// Click a data qubit to toggle an X error; plaquettes with odd parity light up
// as a syndrome — showing how errors are localized without measuring the data.
const DATA = []
for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) DATA.push({ r, c, id: `${r}${c}` })

// Each plaquette sits between a 2×2 block; lists the 4 data qubit ids it checks.
const PLAQUETTES = [
  { id: 'p00', r: 0.5, c: 0.5, checks: ['00', '01', '10', '11'] },
  { id: 'p01', r: 0.5, c: 1.5, checks: ['01', '02', '11', '12'] },
  { id: 'p10', r: 1.5, c: 0.5, checks: ['10', '11', '20', '21'] },
  { id: 'p11', r: 1.5, c: 1.5, checks: ['11', '12', '21', '22'] },
]

const GAP = 90
const OX = 55
const OY = 45

export default function SurfaceCodeLab() {
  const [errors, setErrors] = useState({}) // id -> true

  const toggle = (id) => setErrors(prev => ({ ...prev, [id]: !prev[id] }))
  const reset = () => setErrors({})

  const syndromes = PLAQUETTES.map(p => ({
    ...p,
    lit: p.checks.reduce((acc, id) => acc ^ (errors[id] ? 1 : 0), 0) === 1,
  }))

  const errorCount = Object.values(errors).filter(Boolean).length
  const litCount = syndromes.filter(s => s.lit).length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="soft-panel p-4 md:p-5">
        <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          Click data qubits to inject X errors. Each plaquette stabilizer measures the parity of its four
          neighbours and lights up when that parity is odd. Notice how a single error always lights the
          plaquettes around it, that pattern is the <em>syndrome</em> a decoder uses to locate errors,
          all without ever measuring the protected data.
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          {/* The data qubits are buttons inside the drawing: Tab reaches each
              one, Enter or Space flips it, and its name says where it is and
              whether it carries an error. A lit stabilizer is a measured
              syndrome, so it takes --signal (measured state); an injected
              error is a fault, so it takes --danger. */}
          <svg viewBox="0 0 280 280" style={{ width: '100%', maxWidth: 360 }} role="group" aria-label="Distance 3 surface code patch">
            {/* plaquettes */}
            {syndromes.map(p => (
              <g key={p.id} aria-hidden="true">
                <rect
                  x={OX + p.c * GAP - 30} y={OY + p.r * GAP - 30} width="60" height="60" rx="8"
                  fill={p.lit ? 'var(--signal-soft)' : 'color-mix(in srgb, var(--text-muted) 8%, transparent)'}
                  stroke={p.lit ? 'var(--signal)' : 'var(--border)'} strokeWidth={p.lit ? '2.5' : '1.2'}
                />
                {p.lit && (
                  <text x={OX + p.c * GAP} y={OY + p.r * GAP + 5} textAnchor="middle"
                    fill="var(--signal)" fontFamily="var(--font-mono)" fontSize="14" fontWeight="700">!</text>
                )}
              </g>
            ))}
            {/* data qubits */}
            {DATA.map(d => {
              const isErr = !!errors[d.id]
              return (
                <g
                  key={d.id}
                  className="surface-lab-qubit"
                  style={{ cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isErr}
                  aria-label={`Data qubit, row ${d.r + 1}, column ${d.c + 1}: ${isErr ? 'X error' : 'no error'}`}
                  onClick={() => toggle(d.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      toggle(d.id)
                    }
                  }}
                >
                  <circle
                    cx={OX + d.c * GAP} cy={OY + d.r * GAP} r="16"
                    fill={isErr ? 'var(--danger-soft)' : 'var(--surface-soft)'}
                    stroke={isErr ? 'var(--danger)' : 'var(--accent)'} strokeWidth="2.5"
                  />
                  <text x={OX + d.c * GAP} y={OY + d.r * GAP + 5} textAnchor="middle"
                    fill={isErr ? 'var(--danger)' : 'var(--text-secondary)'} fontFamily="var(--font-mono)" fontSize="13" fontWeight="700">
                    {isErr ? 'X' : '·'}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
          <button type="button" onClick={reset} className="btn-secondary btn-sm">
            <RotateCcw size={14} aria-hidden="true" /> Clear errors
          </button>
        </div>
      </div>

      <div className="section-grid" data-columns="2" role="status">
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Injected errors</span>
          <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: errorCount ? 'var(--danger)' : 'var(--text-primary)' }}>{errorCount}</p>
        </div>
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Triggered stabilizers</span>
          <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: litCount ? 'var(--signal)' : 'var(--accent-strong)' }}>{litCount}</p>
        </div>
      </div>
    </div>
  )
}
