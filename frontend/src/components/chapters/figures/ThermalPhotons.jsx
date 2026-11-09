import { useState } from 'react'
import { excitedPopulation, nbar } from './cryoMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Why 15 millikelvin and not 4 kelvin.
 *
 * A 5 GHz photon carries the energy of 0.24 K of temperature. Anything warmer
 * than that fills the qubit's environment with thermal photons at its own
 * frequency, and each one can excite it. The curve is the Bose-Einstein
 * occupation against temperature on a log axis, with the temperatures a
 * fridge actually offers marked. Liquid helium is 16 photons; 15 mK is one
 * in ten million. There is no cheaper way to make an empty environment.
 */
const MARKS = [{ t: 4, l: 'liquid helium' }, { t: 1, l: 'still' }, { t: 0.1, l: 'cold plate' }, { t: 0.015, l: 'mixing chamber' }]

export default function ThermalPhotons() {
  const [f, setF] = useState(5)
  const W = 300, H = 120, L = 30, B = 18
  const tMin = 0.01, tMax = 10
  const x = (t) => L + ((Math.log10(t) - Math.log10(tMin)) / (Math.log10(tMax) - Math.log10(tMin))) * (W - L - 6)
  const y = (n) => { const v = Math.max(n, 1e-9); return 6 + (1 - (Math.log10(v) + 9) / 10.5) * (H - B - 6) }
  const pts = Array.from({ length: 121 }, (_, i) => { const t = tMin * (tMax / tMin) ** (i / 120); return `${x(t).toFixed(1)},${y(nbar(f, t)).toFixed(1)}` }).join(' ')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Thermal photon number against temperature" style={{ width: '100%', display: 'block' }}>
        {[1, 1e-2, 1e-4, 1e-6, 1e-8].map((n) => (
          <g key={n}><line x1={L} x2={W - 6} y1={y(n)} y2={y(n)} stroke="var(--border)" strokeWidth="0.5" /><text x={L - 3} y={y(n) + 2} textAnchor="end" fontSize="5" fontFamily="var(--font-mono)" fill="var(--text-muted)">{n === 1 ? '1' : `10${String(Math.round(Math.log10(n))).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])}`}</text></g>
        ))}
        <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="1.6" />
        {MARKS.map((m) => (
          <g key={m.t}>
            <line x1={x(m.t)} x2={x(m.t)} y1="6" y2={H - B} stroke="var(--border-strong)" strokeWidth="0.5" strokeDasharray="2 2" />
            <circle cx={x(m.t)} cy={y(nbar(f, m.t))} r="2.5" fill="var(--accent-strong)" />
            <text x={x(m.t)} y={H - B + 7} textAnchor="middle" fontSize="4.5" fill="var(--text-secondary)">{m.t >= 1 ? `${m.t} K` : `${m.t * 1000} mK`}</text>
            <text x={x(m.t)} y={H - B + 13} textAnchor="middle" fontSize="4" fill="var(--text-muted)">{m.l}</text>
          </g>
        ))}
        <text x={L - 3} y="5" textAnchor="end" fontSize="4.5" fill="var(--text-muted)">photons</text>
      </svg>
      <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
        <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Qubit frequency</span><span className="font-mono">{f.toFixed(1)} GHz · hf/k = {(0.048 * f).toFixed(2)} K</span></span>
        <input type="range" min={1} max={10} step={0.1} value={f} onChange={(e) => setF(Number(e.target.value))} aria-label="Qubit frequency" aria-valuetext={`${f.toFixed(1)} gigahertz, h f over k ${(0.048 * f).toFixed(2)} kelvin`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
        {MARKS.map((m) => { const n = nbar(f, m.t); const p = excitedPopulation(f, m.t); return (
          <div key={m.t} className="value-card" style={{ padding: '8px 10px' }}><span className="value-label">{m.t >= 1 ? `${m.t} K` : `${m.t * 1000} mK`}</span><p className="font-mono" style={{ margin: 0, fontSize: 12, fontWeight: 700, color: p > 0.01 ? 'var(--danger)' : 'var(--accent-strong)' }}>{n >= 0.01 ? n.toFixed(2) : n.toExponential(0)}</p><p style={{ margin: '2px 0 0', fontSize: 10, color: 'var(--text-muted)' }}>{p > 1e-3 ? `${(p * 100).toFixed(p > 0.1 ? 0 : 1)}% excited` : 'ground state'}</p></div>
        ) })}
      </div>
      <SettledReadout
        text={`Thermal photons at ${f.toFixed(1)} gigahertz: ${MARKS.map((m) => { const n = nbar(f, m.t); return `${m.l} ${n >= 0.01 ? n.toFixed(2) : n.toExponential(0)}` }).join(', ')}.`}
      />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        At 4 K the environment holds sixteen photons at the qubit's frequency and the qubit is nearly as likely to be excited as not. At 100 mK it is one photon in eleven and the qubit starts 8 percent wrong. At 15 mK the chance is one in ten million. Nothing about the qubit changed; only what surrounds it.
      </p>
    </div>
  )
}
