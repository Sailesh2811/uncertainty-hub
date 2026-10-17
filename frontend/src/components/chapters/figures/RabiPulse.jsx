import { useState } from 'react'
import { leakage, piPulseNs, rabiAngleDeg } from './cryoMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — A gate is a pulse: amplitude times duration is the angle.
 *
 * A resonant microwave drive rotates the qubit at the Rabi frequency Ω,
 * set by the pulse amplitude. Rotation angle is 2πΩt: a π pulse is an X
 * gate, a π/2 pulse is half of a Hadamard. The reader changes amplitude and
 * length and watches the angle; then sees the price of speed, leakage to
 * the third level when the pulse is too short for the anharmonicity, and
 * the pulse shaping (DRAG) that buys most of it back.
 */
export default function RabiPulse() {
  const [rabi, setRabi] = useState(25)
  const [t, setT] = useState(20)
  const [drag, setDrag] = useState(true)
  const alpha = -250
  const angle = rabiAngleDeg(rabi, t)
  const leak = leakage(rabi, alpha, drag)
  const named = Math.abs(angle - 180) < 6 ? 'π: an X gate' : Math.abs(angle - 90) < 4 ? 'π/2: the rotation inside H' : Math.abs(angle - 360) < 8 ? '2π: back where it started' : `${angle.toFixed(0)}°`
  const R = 34, cx = 60, cy = 50
  const a = ((angle - 90) * Math.PI) / 180
  const W = 300

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.4fr)', gap: 12, alignItems: 'center' }}>
      <svg viewBox="0 0 120 100" role="img" aria-label={`Rotation of ${angle.toFixed(0)} degrees on the Bloch sphere`} style={{ width: '100%', display: 'block' }}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="var(--border-strong)" strokeWidth="1" />
        <text x={cx} y={cy - R - 4} textAnchor="middle" fontSize="6" fontFamily="var(--font-mono)" fill="var(--text-muted)">|0⟩</text>
        <text x={cx} y={cy + R + 9} textAnchor="middle" fontSize="6" fontFamily="var(--font-mono)" fill="var(--text-muted)">|1⟩</text>
        <path d={`M ${cx} ${cy - R} A ${R} ${R} 0 ${angle % 360 > 180 ? 1 : 0} 1 ${cx + R * Math.cos(a)} ${cy + R * Math.sin(a)}`} fill="none" stroke="var(--accent)" strokeWidth="2.2" />
        <line x1={cx} y1={cy} x2={cx + R * Math.cos(a)} y2={cy + R * Math.sin(a)} stroke="var(--accent-strong)" strokeWidth="1.5" />
        <circle cx={cx + R * Math.cos(a)} cy={cy + R * Math.sin(a)} r="3" fill="var(--accent-strong)" />
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <svg viewBox={`0 0 ${W} 40`} role="img" aria-label="Pulse envelope" style={{ width: '100%', display: 'block' }}>
          <line x1="0" x2={W} y1="34" y2="34" stroke="var(--border)" />
          {(() => { const w = Math.min(W - 20, t * 4), x0 = (W - w) / 2, amp = 6 + (rabi / 60) * 24; const pts = Array.from({ length: 61 }, (_, i) => { const u = i / 60; const g = Math.exp(-((u - 0.5) ** 2) / (2 * 0.18 ** 2)); return `${(x0 + u * w).toFixed(1)},${(34 - amp * g).toFixed(1)}` }).join(' '); return <polyline points={pts} fill="rgba(var(--accent-rgb),0.15)" stroke="var(--accent)" strokeWidth="1.4" /> })()}
          <text x={W / 2} y="8" textAnchor="middle" fontSize="5" fontFamily="var(--font-mono)" fill="var(--text-muted)">{t} ns at Ω = {rabi} MHz</text>
        </svg>
        <label style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}><span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Amplitude → Rabi frequency Ω</span><span className="font-mono">{rabi} MHz</span></span><input type="range" min={2} max={60} step={1} value={rabi} onChange={(e) => setRabi(Number(e.target.value))} aria-label="Rabi frequency" aria-valuetext={`Omega ${rabi} megahertz`} style={{ width: '100%', accentColor: 'var(--accent)' }} /></label>
        <label style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}><span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Duration</span><span className="font-mono">{t} ns</span></span><input type="range" min={4} max={80} step={1} value={t} onChange={(e) => setT(Number(e.target.value))} aria-label="Pulse duration" aria-valuetext={`${t} nanoseconds`} style={{ width: '100%', accentColor: 'var(--accent)' }} /></label>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 11.5, color: 'var(--text-secondary)' }}><input type="checkbox" checked={drag} onChange={(e) => setDrag(e.target.checked)} /> DRAG pulse shaping</label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
          <div className="value-card" style={{ padding: '8px 10px' }}><span className="value-label">Rotation</span><p className="font-mono" style={{ margin: 0, fontSize: 12.5, fontWeight: 800, color: 'var(--accent-strong)' }}>{named}</p></div>
          <div className="value-card" style={{ padding: '8px 10px' }}><span className="value-label">π pulse at this Ω</span><p className="font-mono" style={{ margin: 0, fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)' }}>{piPulseNs(rabi).toFixed(0)} ns</p></div>
          <div className="value-card" style={{ padding: '8px 10px' }}><span className="value-label">Leakage to |2⟩</span><p className="font-mono" style={{ margin: 0, fontSize: 12.5, fontWeight: 800, color: leak > 1e-3 ? 'var(--danger)' : 'var(--accent-strong)' }}>{leak >= 0.01 ? `${(leak * 100).toFixed(1)}%` : leak.toExponential(1)}</p></div>
        </div>
        <SettledReadout text={`Rotation ${angle.toFixed(0)} degrees. Leakage to level 2 ${leak >= 0.01 ? `${(leak * 100).toFixed(1)} percent` : leak.toExponential(1)}.`} />
      </div>
    </div>
  )
}
