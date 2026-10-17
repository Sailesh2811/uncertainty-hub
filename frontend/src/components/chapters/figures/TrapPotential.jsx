import { useEffect, useState } from 'react'
import { secularMHz, stabilityQ } from './trapMath.js'
import SettledReadout from './SettledReadout'
import { useReducedMotion } from '../useChapterMotion.js'

/**
 * Fig. — You cannot hold a charge still with static fields, so shake it.
 *
 * Earnshaw: any static electric potential is a saddle, uphill one way and
 * downhill the other. A Paul trap flips the saddle at radio frequency. The
 * ion is pushed outward half the time and inward the other half, but it is
 * always pushed harder when it is further out, so on average it is pushed
 * in. The animation shows the flipping saddle; the sliders show the two
 * numbers that decide whether the average is a well (q below 0.9) and how
 * stiff it is (the secular frequency).
 */
export default function TrapPotential() {
  const [v0, setV0] = useState(200)
  const [rf, setRf] = useState(20)
  const [r0, setR0] = useState(200)
  const [t, setT] = useState(0)
  // The loop runs until paused, and never under reduced motion; there the
  // button flips the saddle half a period at a time instead (WCAG 2.2.2).
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const running = !reduced && !paused
  useEffect(() => {
    if (!running) return undefined
    const id = setInterval(() => setT((x) => x + 1), 60)
    return () => clearInterval(id)
  }, [running])
  const q = stabilityQ(v0, rf, r0)
  const stable = q < 0.908
  const fsec = secularMHz(q, rf)
  const phase = Math.cos((t * Math.PI) / 12)

  // Saddle z = k(x² − y²) drawn as a 1D cut along x and along y, flipping.
  const W = 240, H = 110
  const curve = (sign) => Array.from({ length: 41 }, (_, i) => {
    const x = -1 + i / 20
    const y = sign * phase * x * x * 34
    return `${(W / 2 + x * 100).toFixed(1)},${(H / 2 - y).toFixed(1)}`
  }).join(' ')

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 14, alignItems: 'start' }}>
      <div>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Saddle potential flipping at radio frequency" style={{ width: '100%', display: 'block' }}>
          <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--border)" />
          <polyline points={curve(1)} fill="none" stroke="var(--accent)" strokeWidth="1.8" />
          <polyline points={curve(-1)} fill="none" stroke="var(--gate-z-stroke)" strokeWidth="1.8" strokeDasharray="4 3" />
          <circle cx={W / 2} cy={H / 2} r="4" fill="var(--text-primary)" />
          <text x="6" y="12" fontSize="6" fill="var(--accent-strong)">along x</text>
          <text x={W - 6} y="12" textAnchor="end" fontSize="6" fill="var(--gate-z-stroke)">along y</text>
        </svg>
        <p style={{ margin: '4px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>
          One direction is a hill while the other is a valley, then they swap {rf} million times a second. The ion never sits in a static well; it sits in the average of a saddle that flips faster than it can fall.
        </p>
        {reduced ? (
          <button type="button" className="btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => setT((x) => (Math.round(x / 12) + 1) * 12)}>
            Flip the saddle
          </button>
        ) : (
          <button type="button" className="btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => setPaused((p) => !p)}>
            {paused ? 'Play' : 'Pause'}
          </button>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[['RF amplitude V0', v0, setV0, 50, 400, 10, 'V', 'volts'], ['RF frequency', rf, setRf, 10, 40, 1, 'MHz', 'megahertz'], ['Electrode distance r0', r0, setR0, 100, 500, 10, 'µm', 'micrometres']].map(([label, val, set, min, max, step, unit, spokenUnit]) => (
          <label key={label} style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>{label}</span><span className="font-mono">{val} {unit}</span></span>
            <input type="range" min={min} max={max} step={step} value={val} onChange={(e) => set(Number(e.target.value))} aria-label={label} aria-valuetext={`${val} ${spokenUnit}`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
          </label>
        ))}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div className="value-card"><span className="value-label">Stability q</span><p className="font-mono" style={{ margin: 0, fontSize: 15, fontWeight: 800, color: stable ? 'var(--accent-strong)' : 'var(--danger)' }}>{q.toFixed(2)}</p><p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>{stable ? 'below 0.91: trapped' : 'above 0.91: the ion is flung out'}</p></div>
          <div className="value-card"><span className="value-label">Secular frequency</span><p className="font-mono" style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>{fsec.toFixed(2)} MHz</p><p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>how stiffly the average well holds a Yb ion</p></div>
        </div>
        <SettledReadout text={`Stability q ${q.toFixed(2)}, ${stable ? 'below 0.91: trapped' : 'above 0.91: the ion is flung out'}. Secular frequency ${fsec.toFixed(2)} megahertz.`} />
      </div>
    </div>
  )
}
