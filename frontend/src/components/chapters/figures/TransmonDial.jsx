import { useState } from 'react'
import { design, fmtFreq } from './transmonMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — The one ratio that turns a charge qubit into a transmon.
 *
 * The slider is E_J/E_C, with E_C held at 250 MHz. Two things move: the
 * transition frequency, slowly, and the charge dispersion, exponentially.
 * The reader should notice that the second one crosses from megahertz to
 * hertz while the first barely changes. That trade is the whole design.
 */
export default function TransmonDial() {
  const [ratio, setRatio] = useState(50)
  const ec = 0.25
  const ej = ratio * ec
  // Reuse the lab's math via a synthetic (I_c, C) pair: cleaner than a second formula set.
  const d = design(ej / 0.4967, 19.365 / ec)

  // Log axis for dispersion: 1 Hz to 1 GHz.
  const logDisp = Math.log10(Math.max(d.dispersion, 1e-9))
  const bar = Math.min(100, Math.max(0, ((logDisp + 9) / 9) * 100))
  const tone = d.regime.key === 'transmon' ? 'var(--accent-strong)' : d.regime.key === 'edge' ? 'var(--gate-z-stroke)' : 'var(--danger)'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
        <span>E<sub>J</sub> / E<sub>C</sub></span>
        <span className="font-mono" style={{ color: tone }}>{ratio} · {d.regime.label}</span>
      </label>
      <input type="range" min={1} max={120} step={1} value={ratio} onChange={(e) => setRatio(Number(e.target.value))} aria-label="EJ over EC" aria-valuetext={`EJ over EC ${ratio}, ${d.regime.label}`} style={{ width: '100%', accentColor: 'var(--accent)' }} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
        {[
          { k: 'EJ', v: `${ej.toFixed(1)} GHz` },
          { k: 'f01', v: `${d.f01.toFixed(2)} GHz` },
          { k: 'anharmonicity', v: `${(d.alpha * 1000).toFixed(0)} MHz` },
        ].map((c) => (
          <div key={c.k} className="value-card">
            <span className="value-label">{c.k}</span>
            <p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{c.v}</p>
          </div>
        ))}
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
          <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>Charge dispersion of f01</span>
          <span className="font-mono" style={{ color: tone, fontWeight: 700 }}>{fmtFreq(d.dispersion)}</span>
        </div>
        <div style={{ position: 'relative', height: 14, borderRadius: 999, background: 'var(--surface-muted)', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${bar}%`, background: tone, opacity: 0.7, transition: 'width 0.25s ease' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: 3 }}>
          <span>1 Hz</span><span>1 kHz</span><span>1 MHz</span><span>1 GHz</span>
        </div>
        <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>{d.regime.note}</p>
      </div>
      <SettledReadout text={`f01 ${d.f01.toFixed(2)} gigahertz, anharmonicity ${(d.alpha * 1000).toFixed(0)} megahertz, charge dispersion ${fmtFreq(d.dispersion)}.`} />
    </div>
  )
}
