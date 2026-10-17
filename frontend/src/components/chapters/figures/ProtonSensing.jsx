import { useState } from 'react'
import { fmtTesla, fmtTime, protonFieldTesla, timeToDetect } from './nvMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Can one defect see one proton?
 *
 * A proton is a small magnet: 1.4 × 10⁻²⁶ joules per tesla. Its field falls
 * as 1/d³, so at 5 nm it is about ten nanotesla and at 50 nm ten picotesla.
 * An NV a few nanometres under the diamond surface, with a sensitivity of a
 * few hundred nT/√Hz, needs minutes to see it; that is nanoscale NMR, and it
 * has been done. The slider is the depth; the reader watches the averaging
 * time climb as the sixth power of it.
 */
export default function ProtonSensing() {
  const [d, setD] = useState(5)
  const [etaNt, setEtaNt] = useState(300)
  const B = protonFieldTesla(d)
  const t = timeToDetect(etaNt * 1e-9, B)
  const W = 300, H = 70
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="An NV centre below the diamond surface and a proton above it" style={{ width: '100%', display: 'block' }}>
        <rect x="0" y="40" width={W} height="30" fill="var(--surface-muted)" stroke="var(--border-strong)" strokeWidth="0.6" />
        <text x="4" y="66" fontSize="4.5" fill="var(--text-muted)">diamond</text>
        <circle cx={W / 2} cy={40 + Math.min(d, 25) * 1.1} r="3" fill="var(--accent-strong)" />
        <text x={W / 2 + 6} y={40 + Math.min(d, 25) * 1.1 + 2} fontSize="4.5" fontFamily="var(--font-mono)" fill="var(--accent-strong)">NV, {d} nm deep</text>
        <circle cx={W / 2} cy="34" r="2.2" fill="var(--danger)" />
        <text x={W / 2 + 6} y="35" fontSize="4.5" fontFamily="var(--font-mono)" fill="var(--danger)">proton on the surface</text>
        <line x1={W / 2 - 12} x2={W / 2 - 12} y1="34" y2={40 + Math.min(d, 25) * 1.1} stroke="var(--border-strong)" strokeWidth="0.6" />
      </svg>
      <div className="lab-grid" data-min="narrow">
        <label style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Depth of the NV</span><span className="font-mono">{d} nm</span></span>
          <input type="range" min={2} max={50} step={1} value={d} onChange={(e) => setD(Number(e.target.value))} aria-label="Depth of the NV" aria-valuetext={`${d} nanometres`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
        <label style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Sensor sensitivity</span><span className="font-mono">{etaNt} nT/√Hz</span></span>
          <input type="range" min={10} max={2000} step={10} value={etaNt} onChange={(e) => setEtaNt(Number(e.target.value))} aria-label="Sensor sensitivity" aria-valuetext={`${etaNt} nanotesla per root hertz`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div className="value-card"><span className="value-label">Field from one proton at {d} nm</span><p className="font-mono" style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>{fmtTesla(B)}</p><p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>μ0 μp / 4π d³, falling as the cube</p></div>
        <div className="value-card"><span className="value-label">Averaging to see it at 3σ</span><p className="font-mono" style={{ margin: 0, fontSize: 15, fontWeight: 800, color: t < 3600 ? 'var(--accent-strong)' : 'var(--danger)' }}>{fmtTime(t * 1e6)}</p><p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>(3η / B)², so the sixth power of the depth</p></div>
      </div>
      <SettledReadout text={`Field from one proton at ${d} nm: ${fmtTesla(B)}. Averaging to see it at 3 sigma: ${fmtTime(t * 1e6)}.`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        At 5 nm and a few hundred nT/√Hz a single proton is an hour or two of averaging, and a few minutes with a better lens or a shallower defect: this is how nuclear magnetic resonance of single molecules was first attempted. At 50 nm the same proton is a million times harder, which is why shallow defects, made by implanting nitrogen at low energy, are the whole game in NV sensing.
      </p>
    </div>
  )
}
