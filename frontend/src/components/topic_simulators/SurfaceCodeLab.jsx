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
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>Interactive Lab</p>
        <h3 className="section-title">Surface-Code Syndrome Detector</h3>
        <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          Click data qubits to inject X errors. Each plaquette stabilizer measures the parity of its four
          neighbours and lights up when that parity is odd. Notice how a single error always lights the
          plaquettes around it — that pattern is the <em>syndrome</em> a decoder uses to locate errors,
          all without ever measuring the protected data.
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <svg viewBox="0 0 280 280" style={{ width: '100%', maxWidth: 360 }}>
            {/* plaquettes */}
            {syndromes.map(p => (
              <g key={p.id}>
                <rect
                  x={OX + p.c * GAP - 30} y={OY + p.r * GAP - 30} width="60" height="60" rx="8"
                  fill={p.lit ? 'rgba(236, 72, 153,0.22)' : 'rgba(148,163,184,0.08)'}
                  stroke={p.lit ? '#DB2777' : 'var(--border)'} strokeWidth={p.lit ? '2.5' : '1.2'}
                />
                {p.lit && (
                  <text x={OX + p.c * GAP} y={OY + p.r * GAP + 5} textAnchor="middle"
                    fill="#DB2777" fontFamily="var(--font-mono)" fontSize="14" fontWeight="700">!</text>
                )}
              </g>
            ))}
            {/* data qubits */}
            {DATA.map(d => {
              const isErr = !!errors[d.id]
              return (
                <g key={d.id} style={{ cursor: 'pointer' }} onClick={() => toggle(d.id)}>
                  <circle
                    cx={OX + d.c * GAP} cy={OY + d.r * GAP} r="16"
                    fill={isErr ? 'rgba(239,68,68,0.18)' : 'var(--surface-soft)'}
                    stroke={isErr ? '#EC4899' : 'var(--accent)'} strokeWidth="2.5"
                  />
                  <text x={OX + d.c * GAP} y={OY + d.r * GAP + 5} textAnchor="middle"
                    fill={isErr ? '#9D174D' : 'var(--text-secondary)'} fontFamily="var(--font-mono)" fontSize="13" fontWeight="700">
                    {isErr ? 'X' : '·'}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
          <button type="button" onClick={reset}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 14px', borderRadius: 10, cursor: 'pointer',
              border: '1px solid var(--border)', background: 'var(--surface-soft)',
              color: 'var(--text-primary)', fontSize: 13, fontWeight: 600,
            }}>
            <RotateCcw size={14} /> Clear errors
          </button>
        </div>
      </div>

      <div className="section-grid" data-columns="2">
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Injected errors</span>
          <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: errorCount ? '#9D174D' : 'var(--text-primary)' }}>{errorCount}</p>
        </div>
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Triggered stabilizers</span>
          <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: litCount ? '#DB2777' : 'var(--accent-strong)' }}>{litCount}</p>
        </div>
      </div>
    </div>
  )
}
