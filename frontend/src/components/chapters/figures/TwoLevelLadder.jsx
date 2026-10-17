import { useState } from 'react'
import { anharmonicity, f01, plasma } from './transmonMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Why a harmonic oscillator cannot be a qubit, and what fixes it.
 *
 * An LC circuit has evenly spaced levels: a pulse that lifts 0→1 lifts 1→2
 * just as well, so you can never address two levels alone. Add a Josephson
 * junction and the spacing shrinks going up by E_C. The slider is E_C; the
 * reader watches the rungs bunch together and the 0→1 pulse stop matching
 * 1→2. That mismatch is the qubit.
 */
export default function TwoLevelLadder() {
  const [ec, setEc] = useState(0.25)
  const ej = 12.4
  const base = f01(ej, ec)
  const alpha = anharmonicity(ec)
  const harmonic = plasma(ej, ec)

  // Level n energy, GHz, to first order in E_C: n·f01 + α·n(n−1)/2.
  const level = (n) => n * base + (alpha * n * (n - 1)) / 2
  const levels = [0, 1, 2, 3]

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 14, alignItems: 'start' }}>
      {[{ title: 'LC circuit (harmonic)', spacing: (n) => n * harmonic, tone: 'var(--text-muted)' },
        { title: 'With a Josephson junction', spacing: level, tone: 'var(--accent-strong)' }].map((col) => (
        <div key={col.title}>
          <p style={{ margin: '0 0 6px', fontSize: 12, fontWeight: 700, color: col.tone }}>{col.title}</p>
          <svg viewBox="0 0 160 160" role="img" aria-label={col.title} style={{ width: '100%', display: 'block' }}>
            {levels.map((n) => {
              const e = col.spacing(n)
              const yy = 150 - (e / (col.spacing(3) * 1.08)) * 130
              return (
                <g key={n}>
                  <line x1="30" x2="130" y1={yy} y2={yy} stroke={n <= 1 ? col.tone : 'var(--border-strong)'} strokeWidth={n <= 1 ? 2.5 : 1.5} />
                  <text x="22" y={yy + 4} textAnchor="end" fontSize="10" fontFamily="var(--font-mono)" fill="var(--text-secondary)">|{n}⟩</text>
                </g>
              )
            })}
            {[0, 1].map((n) => {
              const a = col.spacing(n), b = col.spacing(n + 1)
              const s = col.spacing(3) * 1.08
              const y1 = 150 - (a / s) * 130, y2 = 150 - (b / s) * 130
              return (
                <g key={`arrow-${n}`}>
                  <line x1={70 + n * 30} x2={70 + n * 30} y1={y1 - 2} y2={y2 + 2} stroke="var(--accent)" strokeWidth="1.5" markerEnd="url(#lad-arrow)" />
                  <text x={76 + n * 30} y={(y1 + y2) / 2 + 3} fontSize="8.5" fontFamily="var(--font-mono)" fill="var(--text-secondary)">{(b - a).toFixed(2)}</text>
                </g>
              )
            })}
            <defs><marker id="lad-arrow" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill="var(--accent)" /></marker></defs>
          </svg>
        </div>
      ))}

      <div style={{ gridColumn: '1 / -1' }}>
        <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
          <span>Charging energy E<sub>C</sub></span>
          <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{(ec * 1000).toFixed(0)} MHz</span>
        </label>
        <input type="range" min={0.05} max={0.6} step={0.01} value={ec} onChange={(e) => setEc(Number(e.target.value))} aria-label="Charging energy" aria-valuetext={`EC ${(ec * 1000).toFixed(0)} megahertz`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
          Left: every rung {harmonic.toFixed(2)} GHz apart, so a 0→1 pulse also drives 1→2. Right: 0→1 is {base.toFixed(2)} GHz but 1→2 is {(base + alpha).toFixed(2)} GHz, a gap of {(alpha * 1000).toFixed(0)} MHz. A pulse can now pick one rung.
        </p>
        <SettledReadout text={`0 to 1 is ${base.toFixed(2)} gigahertz, 1 to 2 is ${(base + alpha).toFixed(2)} gigahertz, a gap of ${(alpha * 1000).toFixed(0)} megahertz.`} />
      </div>
    </div>
  )
}
