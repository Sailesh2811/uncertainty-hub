import { useState } from 'react'
import { dispersiveShift, purcellT1Us } from './scMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Reading a qubit without touching it: the dispersive shift.
 *
 * The qubit is coupled to a resonator a couple of gigahertz away. It never
 * exchanges energy with it; instead the resonator's frequency moves by 2χ
 * depending on the qubit's state, and a weak probe tone reads which. The
 * two knobs are coupling g and detuning Δ. Stronger g or smaller Δ gives a
 * bigger χ (faster, cleaner readout) and a shorter Purcell T1 (the qubit
 * leaks out through the very resonator that reads it). Same knobs, opposite
 * pull: that is the design tension.
 */
export default function ReadoutCoupling() {
  const [g, setG] = useState(70)
  const [delta, setDelta] = useState(1500)
  const alpha = -250
  const kappa = 1 // MHz
  const chi = dispersiveShift(g, delta, alpha)
  const t1 = purcellT1Us(g, delta, kappa)
  const t1f = purcellT1Us(g, delta, kappa, 50)

  // Two Lorentzians, one per qubit state, on a ±6 MHz window.
  const W = 300, H = 90
  const x = (f) => ((f + 6) / 12) * W
  const lor = (f0) => Array.from({ length: 121 }, (_, i) => {
    const f = -6 + i * 0.1
    const y = 1 / (1 + ((f - f0) / (kappa / 2)) ** 2)
    return `${x(f).toFixed(1)},${(H - 8 - y * (H - 18)).toFixed(1)}`
  }).join(' ')
  const sep = Math.abs(2 * chi)
  const verdict = sep > 2 * kappa ? 'The two peaks are well separated: one shot tells you the state.' : sep > kappa ? 'Peaks overlap: readout needs a longer probe, and errors creep in.' : 'Peaks nearly coincide: the resonator barely knows the qubit is there.'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Resonator response for qubit in 0 and in 1" style={{ width: '100%', display: 'block' }}>
        <line x1="0" x2={W} y1={H - 8} y2={H - 8} stroke="var(--border)" />
        <polyline points={lor(-chi)} fill="none" stroke="var(--accent)" strokeWidth="1.8" />
        <polyline points={lor(chi)} fill="none" stroke="var(--gate-measure-stroke)" strokeWidth="1.8" />
        <text x={x(-chi)} y="10" textAnchor="middle" fontSize="6" fontWeight="700" fill="var(--accent-strong)">|0⟩</text>
        <text x={x(chi)} y="10" textAnchor="middle" fontSize="6" fontWeight="700" fill="var(--gate-measure-stroke)">|1⟩</text>
      </svg>
      <p className="font-mono" style={{ margin: '-4px 0 0', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
        probe frequency, MHz from the bare resonator · peaks 2χ = {sep.toFixed(2)} MHz apart · linewidth κ = {kappa} MHz
      </p>

      <div className="lab-grid" data-min="narrow">
        <div>
          <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}><span>Coupling g</span><span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{g} MHz</span></label>
          <input type="range" min={20} max={150} step={5} value={g} onChange={(e) => setG(Number(e.target.value))} aria-label="Coupling g" aria-valuetext={`g ${g} megahertz`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </div>
        <div>
          <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}><span>Detuning Δ = fr − fq</span><span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{delta} MHz</span></label>
          <input type="range" min={500} max={3000} step={50} value={delta} onChange={(e) => setDelta(Number(e.target.value))} aria-label="Detuning" aria-valuetext={`Delta ${delta} megahertz`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
        {[['Dispersive shift χ', `${chi.toFixed(2)} MHz`], ['Purcell T1, no filter', `${t1 < 1000 ? t1.toFixed(0) + ' µs' : (t1 / 1000).toFixed(1) + ' ms'}`], ['With a Purcell filter', `${t1f < 1000 ? t1f.toFixed(0) + ' µs' : (t1f / 1000).toFixed(1) + ' ms'}`]].map(([k, v]) => (
          <div key={k} className="value-card"><span className="value-label">{k}</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{v}</p></div>
        ))}
      </div>
      <SettledReadout text={`Dispersive shift chi ${chi.toFixed(2)} megahertz. ${verdict}`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>{verdict} Push g up or Δ down and both χ and the Purcell loss grow together; the filter is how designers take the readout without paying the lifetime.</p>
    </div>
  )
}
