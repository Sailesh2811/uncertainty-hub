import { useMemo, useState } from 'react'
import { axialModes, chainScaleUm, equilibrium } from './trapMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Why an ion chain stops at a few dozen.
 *
 * Two ions talk through the shared motion of the whole chain: a laser pushes
 * on the qubit state and the push travels through the Coulomb springs. A
 * chain of N ions has N axial modes, all packed between the centre of mass
 * frequency and a ceiling that barely moves. Add ions and the modes crowd
 * together; a gate that addresses one mode must be slower than the gap to
 * its neighbours. The reader adds ions and watches the gap close.
 */
export default function ChainModes() {
  const [n, setN] = useState(6)
  const fz = 1 // MHz axial
  const u = useMemo(() => equilibrium(n), [n])
  const modes = useMemo(() => axialModes(u), [u])
  const scale = chainScaleUm(fz)
  const spanUm = (u[n - 1] - u[0]) * scale
  const gaps = modes.slice(1).map((m, i) => m - modes[i])
  const minGapMHz = Math.min(...gaps) * fz
  const gateFloorUs = 1 / minGapMHz // a gate slower than 1/gap resolves one mode

  const W = 300
  const px = (x) => W / 2 + (x * scale) / (spanUm / 2 + 4) * (W / 2 - 12)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg viewBox={`0 0 ${W} 34`} role="img" aria-label={`${n} ions in a chain`} style={{ width: '100%', display: 'block' }}>
        <line x1="8" x2={W - 8} y1="20" y2="20" stroke="var(--border)" />
        {u.map((x, i) => <circle key={i} cx={px(x)} cy="20" r={n > 20 ? 3.5 : 5.5} fill="var(--bg-card)" stroke="var(--accent-strong)" strokeWidth="1.5" />)}
      </svg>
      <p className="font-mono" style={{ margin: '-4px 0 0', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
        {n} ions over {spanUm.toFixed(0)} µm · spacing at the centre {((u[Math.ceil(n / 2)] - u[Math.floor((n - 1) / 2)]) * scale).toFixed(1)} µm
      </p>
      <div>
        <p style={{ margin: '0 0 4px', fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>Axial mode frequencies, MHz</p>
        <svg viewBox={`0 0 ${W} 34`} role="img" aria-label="Normal mode spectrum" style={{ width: '100%', display: 'block' }}>
          <line x1="8" x2={W - 8} y1="24" y2="24" stroke="var(--border-strong)" />
          {modes.map((m, i) => { const x = 8 + ((m * fz - 0.9) / (4.2 - 0.9)) * (W - 16); return <line key={i} x1={x} x2={x} y1="6" y2="24" stroke={i === 0 ? 'var(--accent-strong)' : 'var(--accent)'} strokeWidth={i === 0 ? 2 : 1.2} /> })}
          {[1, 2, 3, 4].map((f) => <text key={f} x={8 + ((f - 0.9) / 3.3) * (W - 16)} y="32" textAnchor="middle" fontSize="4.5" fontFamily="var(--font-mono)" fill="var(--text-muted)">{f} MHz</text>)}
        </svg>
      </div>
      <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
        <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Ions in the chain</span><span className="font-mono">{n}</span></span>
        <input type="range" min={2} max={40} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} aria-label="Ions in the chain" aria-valuetext={`${n} ions`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div className="value-card"><span className="value-label">Closest mode gap</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: minGapMHz < 0.05 ? 'var(--danger)' : 'var(--text-primary)' }}>{(minGapMHz * 1000).toFixed(0)} kHz</p></div>
        <div className="value-card"><span className="value-label">Slowest gate the gap forces</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: gateFloorUs > 100 ? 'var(--danger)' : 'var(--text-primary)' }}>{gateFloorUs < 1000 ? `${gateFloorUs.toFixed(0)} µs` : `${(gateFloorUs / 1000).toFixed(1)} ms`}</p></div>
      </div>
      <SettledReadout text={`Closest mode gap ${(minGapMHz * 1000).toFixed(0)} kilohertz, slowest gate ${gateFloorUs < 1000 ? `${gateFloorUs.toFixed(0)} microseconds` : `${(gateFloorUs / 1000).toFixed(1)} milliseconds`}`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The lowest mode, the whole chain swaying together, stays at the trap frequency; the rest pile up beneath a ceiling near 4 MHz. Past about 20 ions the gaps are tens of kilohertz and a mode selective gate takes longer than 100 µs. That is why Quantinuum splits its ions into short chains and shuttles them.
      </p>
    </div>
  )
}
