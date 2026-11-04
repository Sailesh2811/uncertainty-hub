import { useState } from 'react'
import { fmtTesla, odmrDips, odmrSignal, sensitivityTesla } from './nvMath.js'
import SettledReadout from './SettledReadout'

// Unicode superscripts for the photon-rate label, so it reads "10⁵·⁰" rather
// than a literal caret: a raw "^" in rendered text trips the chapter raw-math check.
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '.': '·' }
const sup = (s) => [...s].map((ch) => SUP[ch] ?? ch).join('')

/**
 * Fig. — Optically detected magnetic resonance, the NV's readout and its
 * sensor in one measurement.
 *
 * Shine green, collect red, sweep a microwave. Where the microwave hits a
 * spin transition the defect spends time in ms = ±1, which fluoresces about
 * 30 % less, and the red light dips. Two dips, 2γB apart: the readout of the
 * spin and the measurement of the field are the same curve. The sliders are
 * the three numbers in the shot noise sensitivity, and the reader sees why
 * a narrow, deep dip with lots of photons is a good magnetometer.
 */
export default function OdmrSpectrum() {
  const [b, setB] = useState(2)
  const [lw, setLw] = useState(1)      // MHz
  const [c, setC] = useState(0.3)
  const [logR, setLogR] = useState(5)  // photons per second, 10^logR
  const R = 10 ** logR
  const eta = sensitivityTesla(lw, c, R)
  const [lo, hi] = odmrDips(b)
  const W = 300, H = 90
  const f0 = 2.7, f1 = 3.04
  const pts = Array.from({ length: 241 }, (_, i) => {
    const f = f0 + (i / 240) * (f1 - f0)
    const s = odmrSignal(f, b, Math.max(lw, 0.3), c)
    return `${((f - f0) / (f1 - f0) * W).toFixed(1)},${(8 + (1 - s) * (H - 20) / 0.6).toFixed(1)}`
  }).join(' ')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="ODMR spectrum with two dips" style={{ width: '100%', display: 'block' }}>
        <line x1="0" x2={W} y1="8" y2="8" stroke="var(--border)" strokeDasharray="3 3" />
        <polyline points={pts} fill="none" stroke="var(--danger)" strokeWidth="1.6" />
        {[lo, hi].map((f, i) => <text key={i} x={((f - f0) / (f1 - f0)) * W} y={H - 3} textAnchor="middle" fontSize="4.5" fontFamily="var(--font-mono)" fill="var(--text-secondary)">{f.toFixed(3)}</text>)}
        <text x="3" y="6" fontSize="4.5" fill="var(--text-muted)">red fluorescence</text>
        <text x={W - 3} y={H - 3} textAnchor="end" fontSize="4.5" fill="var(--text-muted)">GHz →</text>
      </svg>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
        {[['Field', b, setB, 0, 6, 0.1, 'mT', (v) => v.toFixed(1), (v) => `B ${v.toFixed(1)} millitesla`], ['Linewidth Δν', lw, setLw, 0.3, 10, 0.1, 'MHz', (v) => v.toFixed(1), (v) => `delta nu ${v.toFixed(1)} megahertz`], ['Contrast C', c, setC, 0.05, 0.4, 0.01, '', (v) => `${(v * 100).toFixed(0)}%`, (v) => `C ${(v * 100).toFixed(0)} percent`], ['Photon rate R', logR, setLogR, 3, 8, 0.1, '/s', (v) => `10${sup(v.toFixed(1))}`, (v) => `R 10 to the ${v.toFixed(1)} photons per second`]].map(([label, val, set, min, max, step, unit, fmt, say]) => (
          <label key={label} style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>{label}</span><span className="font-mono">{fmt(val)} {unit}</span></span>
            <input type="range" min={min} max={max} step={step} value={val} onChange={(e) => set(Number(e.target.value))} aria-label={label} aria-valuetext={say(val)} style={{ width: '100%', accentColor: 'var(--accent)' }} />
          </label>
        ))}
      </div>
      <div className="value-card">
        <span className="value-label">Shot noise sensitivity η = Δν / (γ C √R)</span>
        <p className="font-mono" style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--accent-strong)' }}>{fmtTesla(eta)} / √Hz</p>
        <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>Average for one second and you resolve a field of {fmtTesla(eta)}. A single NV with a good lens lands near a few hundred nT/√Hz; an ensemble of millions in a bulk diamond reaches pT/√Hz.</p>
        <SettledReadout text={`Shot noise sensitivity ${fmtTesla(eta)} per root hertz.`} />
      </div>
    </div>
  )
}
